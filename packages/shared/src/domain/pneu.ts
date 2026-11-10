/**
 * @module @force/shared/domain/pneu
 *
 * Parsing e junção de posição de pneu.
 *
 * A planilha original traz a posição como string única
 * (`"EIXO 1 - esquerdo"`, `"Estepe"`, `"Lado motorista (dianteiro)"`).
 * O schema separa em `eixo` + `lado` via `parsearPosicao`, e o backend
 * remonta via `juntarPosicao` pra manter compatibilidade.
 */



/**
 * Converte a string de posição do import ("EIXO 1 - esquerdo", "Estepe", etc.)
 * em { eixo, lado } separados.
 *
 * Regra:
 *  - "EIXO N - LADO" → { eixo: "EIXO N", lado: "LADO" }
 *  - "Estepe" / "Estoque" / "Reserva" → { eixo: "Estepe", lado: null }
 *  - "Lado X (Y)" → { eixo: "Y", lado: "X" }
 *  - Qualquer outra coisa → { eixo: texto original, lado: null }
 */
export type PosicaoParseada = {
  eixo: string | null;
  lado: string | null;
};

const LADOS_CURTOS: Record<string, string> = {
  'esq': 'esquerdo',
  'esquerdo': 'esquerdo',
  'dir': 'direito',
  'direito': 'direito',
  'esq. interno': 'esquerdo interno',
  'esq. externo': 'esquerdo externo',
  'dir. interno': 'direito interno',
  'dir. externo': 'direito externo',
  'interno': 'interno',
  'externo': 'externo',
};

export function parsearPosicao(posicao: string | null | undefined): PosicaoParseada {
  if (!posicao) return { eixo: null, lado: null };
  const texto = posicao.trim();
  if (!texto) return { eixo: null, lado: null };

  // 1) "EIXO N - LADO"
  const match = texto.match(/^EIXO\s+(\d+)\s*[-–—]\s*(.+)$/i);
  if (match) {
    const eixo = `EIXO ${match[1]}`;
    const ladoRaw = match[2].trim().toLowerCase();
    const lado = LADOS_CURTOS[ladoRaw] ?? ladoRaw;
    return { eixo, lado };
  }

  // 2) "Lado motorista (dianteiro)" / "Lado passageiro (traseiro)"
  const matchLado = texto.match(/^Lado\s+(.+?)\s*\((.+)\)$/i);
  if (matchLado) {
    return {
      eixo: matchLado[2].trim(),
      lado: matchLado[1].trim(),
    };
  }

  // 3) Estepe / Estoque / Reserva
  const simples = texto.toLowerCase();
  if (simples === 'estepe' || simples === 'estoque' || simples === 'reserva') {
    return { eixo: texto, lado: null };
  }

  // 4) Fallback: tudo no eixo, lado null
  return { eixo: texto, lado: null };
}

/**
 * Junta eixo + lado em texto único ("EIXO 2 - esquerdo externo").
 * Se só um dos dois estiver preenchido, retorna só ele.
 */
export function juntarPosicao(
  eixo: string | null | undefined,
  lado: string | null | undefined,
): string | null {
  const e = (eixo ?? '').trim();
  const l = (lado ?? '').trim();
  if (!e && !l) return null;
  if (!e) return l;
  if (!l) return e;
  return `${e} - ${l}`;
}