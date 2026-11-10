/**
 * @module @force/shared/domain/codigos
 *
 * Geração de códigos sequenciais (`VP0001`, `SAP0012`, `P0100`, ...).
 *
 * O próximo número é o **maior número numérico existente + 1**. Comparar
 * os códigos como texto não serve: `'VP9999' > 'VP10000'` na ordem
 * alfabética, e o gerador repetiria códigos depois do 9999.
 */

/** Escapa caracteres especiais de regex num prefixo. */
function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Número de um código com o prefixo dado (`'VP0042'`, `'VP'` → `42`).
 * Devolve `null` se o código não segue o padrão `<prefixo><dígitos>`.
 */
export function extrairNumeroCodigo(codigo: string, prefixo: string): number | null {
  const m = codigo.trim().match(new RegExp(`^${escaparRegex(prefixo)}(\\d+)$`, 'i'));
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isSafeInteger(n) ? n : null;
}

/** Monta o código: `formatarCodigo('VP', 7)` → `'VP0007'`. */
export function formatarCodigo(prefixo: string, numero: number): string {
  return `${prefixo}${String(numero).padStart(4, '0')}`;
}

/**
 * Próximo código livre para o prefixo, dado o conjunto de códigos já usados
 * (incluindo os da lixeira, que podem voltar). Códigos fora do padrão são
 * ignorados.
 */
export function proximoCodigoDe(
  codigosExistentes: Iterable<string | null | undefined>,
  prefixo: string,
): string {
  let maior = 0;
  for (const codigo of codigosExistentes) {
    if (!codigo) continue;
    const n = extrairNumeroCodigo(codigo, prefixo);
    if (n !== null && n > maior) maior = n;
  }
  return formatarCodigo(prefixo, maior + 1);
}
