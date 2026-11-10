import { db } from '@force/db/client';
import { configuracoes } from '@force/db/schema';
import {
  CHAVES_COM_CONFIRMACAO,
  CHAVES_CONFIG,
  CONFIG_PADRAO,
  fraseConfere,
  fusoValido,
  validarConfig,
  type ChaveConfig,
  type ConfigRegras,
} from '@force/shared';
import { badRequest } from '../../shared/errors.js';

/**
 * Regras ajustáveis. Precedência: valor salvo na tela > variável de ambiente
 * (só backup e fuso, que já existiam) > padrão de `@force/shared`.
 */
function padroesEfetivos(): ConfigRegras {
  const base: ConfigRegras = { ...CONFIG_PADRAO };
  const horas = process.env.BACKUP_INTERVALO_HORAS;
  if (horas !== undefined && horas.trim() !== '' && Number.isFinite(Number(horas)) && Number(horas) >= 0) {
    base.backup_intervalo_horas = Math.floor(Number(horas));
  }
  const manter = process.env.BACKUP_MANTER;
  if (manter !== undefined && manter.trim() !== '' && Number(manter) >= 1) {
    base.backup_manter = Math.floor(Number(manter));
  }
  if (fusoValido(process.env.APP_TIMEZONE)) base.fuso_horario = process.env.APP_TIMEZONE as string;
  return base;
}

function lerSalvos(): Partial<ConfigRegras> {
  const salvos: Record<string, unknown> = {};
  for (const linha of db.select().from(configuracoes).all()) {
    if (!(CHAVES_CONFIG as string[]).includes(linha.chave)) continue;
    try {
      salvos[linha.chave] = JSON.parse(linha.valor);
    } catch {
      /* valor corrompido: ignora e usa o padrão */
    }
  }
  // Só aceita o que passa na validação; o resto cai no padrão.
  const validos: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(salvos)) {
    if (Object.keys(validarConfig({ [k]: v } as Partial<ConfigRegras>)).length === 0) validos[k] = v;
  }
  return validos as Partial<ConfigRegras>;
}

export function obterConfig(): ConfigRegras {
  const config = { ...padroesEfetivos(), ...lerSalvos() };
  // Se limites salvos individualmente ficaram incoerentes entre si, volta ao padrão do par.
  const erros = validarConfig(config);
  if (erros.sulco_atencao_mm) {
    config.sulco_critico_mm = CONFIG_PADRAO.sulco_critico_mm;
    config.sulco_atencao_mm = CONFIG_PADRAO.sulco_atencao_mm;
  }
  if (erros.dot_vencido_anos) {
    config.dot_atencao_anos = CONFIG_PADRAO.dot_atencao_anos;
    config.dot_vencido_anos = CONFIG_PADRAO.dot_vencido_anos;
  }
  return config;
}

function exigirConfirmacao(confirmacao: string | undefined) {
  if (!fraseConfere(confirmacao)) {
    throw badRequest('Esta alteração exige digitar a frase de confirmação', {
      code: 'CONFIRMACAO_NECESSARIA',
    });
  }
}

export function salvarConfig(
  entrada: Partial<Record<ChaveConfig, unknown>>,
  confirmacao?: string,
): ConfigRegras {
  const chaves = Object.keys(entrada).filter((k): k is ChaveConfig =>
    (CHAVES_CONFIG as string[]).includes(k),
  );
  if (chaves.length === 0) throw badRequest('Nenhuma regra informada');

  const atual = obterConfig();
  const novo = { ...atual, ...Object.fromEntries(chaves.map((k) => [k, entrada[k]])) } as ConfigRegras;

  const erros = validarConfig(novo);
  if (Object.keys(erros).length > 0) {
    throw badRequest('Valores inválidos', {
      campos: Object.entries(erros).map(([campo, mensagem]) => ({ campo, mensagem })),
    });
  }

  const mudou = chaves.filter((k) => novo[k] !== atual[k]);
  if (mudou.some((k) => CHAVES_COM_CONFIRMACAO.includes(k))) exigirConfirmacao(confirmacao);

  db.transaction((tx) => {
    for (const k of mudou) {
      tx.insert(configuracoes)
        .values({ chave: k, valor: JSON.stringify(novo[k]) })
        .onConflictDoUpdate({
          target: configuracoes.chave,
          set: { valor: JSON.stringify(novo[k]), atualizado_em: new Date().toISOString() },
        })
        .run();
    }
  });
  return obterConfig();
}

/** Apaga tudo que foi salvo: voltam os padrões. */
export function restaurarPadroes(confirmacao?: string): ConfigRegras {
  exigirConfirmacao(confirmacao);
  db.delete(configuracoes).run();
  return obterConfig();
}
