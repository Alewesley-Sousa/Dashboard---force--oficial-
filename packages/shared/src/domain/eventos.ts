/**
 * @module @force/shared/domain/eventos
 *
 * O status do evento é texto livre ("Aberto", "Em andamento", "Resolvido"…).
 * Um evento está **encerrado** se o status indica resolução ou cancelamento.
 * Status vazio conta como aberto.
 */
const ENCERRADO_RE = /(fechad|resolvid|conclu|cancelad|encerrad|finalizad)/i;

export function eventoEncerrado(status: string | null | undefined): boolean {
  return !!status && ENCERRADO_RE.test(status);
}
