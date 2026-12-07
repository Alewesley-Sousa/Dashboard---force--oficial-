/**
 * O servidor é quem decide (tamanho mínimo vindo de Configurações, lista de senhas comuns, login/nome).
 * Aqui só conferimos o tamanho para o botão só liberar quando faz sentido.
 */
export function senhaValida(s: string, minimo: number): boolean {
  return s.length >= minimo;
}
