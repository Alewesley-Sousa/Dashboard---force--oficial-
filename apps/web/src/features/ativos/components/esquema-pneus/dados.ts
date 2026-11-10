import { classificarSulco, type LimitesSulco } from '@force/shared';
import { type EixoParseado, PALETA_SUAVE, type Pneu, type SaudePneu, type VeiculoInfo } from './tipos';

/* ============================================================
   2) HELPERS DE PARSING
   ============================================================ */

export function extrairNumeroEixo(texto: string | null | undefined): number | null {
  if (!texto) return null;
  const match = texto.match(/(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) ? n : null;
}

export function normalizarRotuloEixo(eixo: string | null): string {
  const texto = (eixo ?? '').trim();
  if (!texto) return 'Sem eixo';
  const lower = texto.toLowerCase();
  if (lower === 'estepe' || lower === 'estoque' || lower === 'reserva') {
    return 'Reserva';
  }
  const numero = extrairNumeroEixo(texto);
  if (numero !== null) return `EIXO ${numero}`;
  return texto;
}

export function classificarLado(lado: string | null): 'esq' | 'dir' | 'reserva' {
  if (!lado) return 'reserva';
  const l = lado.toLowerCase().trim();
  if (!l) return 'reserva';
  if (l.includes('esq') || l.includes('motorista')) return 'esq';
  if (l.includes('dir') || l.includes('passageiro')) return 'dir';
  return 'reserva';
}

export function posicaoRodagem(p: Pneu): 'interno' | 'externo' | null {
  const lado = (p.lado ?? '').toLowerCase();
  if (lado.includes('interno')) return 'interno';
  if (lado.includes('externo')) return 'externo';
  return null;
}

export function classificarTipoEixo(
  numeroEixo: number,
  totalEixos: number,
): EixoParseado['tipo'] {
  if (numeroEixo === 1) return 'direcao';
  if (numeroEixo === totalEixos) return 'implemento';
  return 'tracao';
}

/* ============================================================
   3) MÉTRICAS POR PNEU
   ============================================================ */

export function calcularSaude(sulcoStr: string | null, limites?: LimitesSulco): SaudePneu {
  if (!sulcoStr) return 'sem-dado';
  const sulco = Number.parseFloat(sulcoStr);
  if (!Number.isFinite(sulco)) return 'sem-dado';
  return classificarSulco(sulco, limites);
}

export function paletaSaude(s: SaudePneu) {
  return PALETA_SUAVE[s];
}

export function codigoCurto(codigo: string): string {
  const semPrefixo = codigo.replace(/^P0*/i, '');
  return semPrefixo ? `P${semPrefixo}` : codigo;
}

export function tooltipPneu(p: Pneu): string {
  const partes: string[] = [p.codigo];
  if (p.marca) partes.push(`Marca: ${p.marca}`);
  if (p.medida) partes.push(`Medida: ${p.medida}`);
  if (p.dot) partes.push(`DOT: ${p.dot}`);
  if (p.sulco_atual) partes.push(`Sulco: ${p.sulco_atual}mm`);
  if (p.posicao) partes.push(`Posição: ${p.posicao}`);
  if (p.data_instalacao) partes.push(`Instalado em: ${p.data_instalacao}`);
  if (p.km_instalacao != null) partes.push(`Km: ${p.km_instalacao}`);
  if (p.observacoes) partes.push(`Obs: ${p.observacoes}`);
  return partes.join('\n');
}

/* ============================================================
   4) AGRUPAMENTO
   ============================================================ */

export type Agrupamento = {
  eixos: EixoParseado[];
  reservas: Pneu[];
  eixosComAlerta: number;
  eixosComPneuCritico: number;
  totalPneus: number;
  mediaSulco: number | null;
};

export function agruparPneus(pneus: Pneu[]): Agrupamento {
  const mapaEixos = new Map<
    string,
    { numero: number; esq: Pneu[]; dir: Pneu[]; reservas: Pneu[] }
  >();

  const reservasGlobais: Pneu[] = [];
  let somaSulcos = 0;
  let totalComSulco = 0;

  for (const p of pneus) {
    const rotulo = normalizarRotuloEixo(p.eixo);
    const lado = classificarLado(p.lado);
    const num = extrairNumeroEixo(p.eixo);

    if (rotulo === 'Reserva' || num === null) {
      reservasGlobais.push(p);
      continue;
    }

    const chave = `EIXO ${num}`;
    if (!mapaEixos.has(chave)) {
      mapaEixos.set(chave, { numero: num, esq: [], dir: [], reservas: [] });
    }
    const grupo = mapaEixos.get(chave)!;

    if (lado === 'esq') grupo.esq.push(p);
    else if (lado === 'dir') grupo.dir.push(p);
    else grupo.reservas.push(p);

    const sulco = Number.parseFloat(p.sulco_atual ?? '');
    if (Number.isFinite(sulco)) {
      somaSulcos += sulco;
      totalComSulco++;
    }
  }

  const totalEixos = mapaEixos.size;
  const eixos: EixoParseado[] = [];
  let eixosComAlerta = 0;
  let eixosComPneuCritico = 0;

  Array.from(mapaEixos.values())
    .sort((a, b) => a.numero - b.numero)
    .forEach((g) => {
      const todos = [...g.esq, ...g.dir, ...g.reservas];
      const rodagem: 'simples' | 'dupla' =
        g.esq.length > 1 || g.dir.length > 1 ? 'dupla' : 'simples';

      const saudePneus = todos.map((p) => calcularSaude(p.sulco_atual));
      const temCritico = saudePneus.some((s) => s === 'critico');
      const temAtencao = saudePneus.some((s) => s === 'atencao');
      if (temCritico) eixosComPneuCritico++;
      if (temAtencao || temCritico) eixosComAlerta++;

      eixos.push({
        ordem: g.numero,
        rotulo: `EIXO ${g.numero}`,
        tipo: classificarTipoEixo(g.numero, totalEixos),
        pneusEsq: g.esq,
        pneusDir: g.dir,
        rodagem,
      });
    });

  return {
    eixos,
    reservas: reservasGlobais,
    eixosComAlerta,
    eixosComPneuCritico,
    totalPneus: pneus.length,
    mediaSulco:
      totalComSulco > 0
        ? Math.round((somaSulcos / totalComSulco) * 10) / 10
        : null,
  };
}

/* ============================================================
   5) DETECÇÃO DE VEÍCULO
   ============================================================ */

export function detectarVeiculo(totalEixos: number): VeiculoInfo {
  if (totalEixos === 0)
    return { tipo: 'Sem eixos', eixos: 0, descricao: 'Nenhum eixo identificado' };
  if (totalEixos === 2)
    return { tipo: 'Cavalo mecânico', eixos: 2, descricao: '2 eixos — direção + tração' };
  if (totalEixos === 3)
    return { tipo: 'Truck', eixos: 3, descricao: '3 eixos — direção + 2 de tração' };
  if (totalEixos === 4)
    return { tipo: 'Carreta / Bitrem', eixos: 4, descricao: '4 eixos — configuração pesada' };
  if (totalEixos === 5)
    return { tipo: 'Bitrem / Rodotrem', eixos: 5, descricao: '5 eixos — configuração especial' };
  return {
    tipo: `${totalEixos} eixos`,
    eixos: totalEixos,
    descricao: 'Configuração personalizada',
  };
}
