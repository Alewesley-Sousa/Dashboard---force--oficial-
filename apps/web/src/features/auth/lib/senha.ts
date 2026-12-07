/** Mesma regra da API (apps/api/src/modules/auth/senha.ts), para mostrar o que falta enquanto a pessoa digita. */
export const REQUISITOS_SENHA: Array<{ id: string; texto: string; ok: (s: string) => boolean }> = [
  { id: 'tam', texto: 'Pelo menos 8 caracteres', ok: (s) => s.length >= 8 },
  { id: 'min', texto: 'Uma letra minúscula', ok: (s) => /[a-z]/.test(s) },
  { id: 'mai', texto: 'Uma letra maiúscula', ok: (s) => /[A-Z]/.test(s) },
  { id: 'num', texto: 'Um número', ok: (s) => /[0-9]/.test(s) },
  { id: 'sim', texto: 'Um símbolo (! @ # - …)', ok: (s) => /[^A-Za-z0-9]/.test(s) },
];

export function senhaValida(s: string): boolean {
  return REQUISITOS_SENHA.every((r) => r.ok(s));
}
