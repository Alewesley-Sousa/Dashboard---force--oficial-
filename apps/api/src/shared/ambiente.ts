/**
 * Confere as variáveis de ambiente na partida: se alguma estiver errada, a API não sobe
 * e diz o que corrigir (em vez de falhar de um jeito estranho horas depois).
 */
export function validarAmbiente(env: NodeJS.ProcessEnv = process.env): string[] {
  const erros: string[] = [];

  const inteiro = (nome: string, min: number, max: number) => {
    const v = env[nome];
    if (v === undefined || v === '') return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) erros.push(`${nome} deve ser um número inteiro entre ${min} e ${max} (valor: "${v}")`);
  };
  inteiro('PORT', 1, 65535);
  inteiro('GOOGLE_SYNC_INTERVALO_MINUTOS', 0, 10080);
  inteiro('SESSAO_HORAS', 1, 72);

  const origens = env.CORS_ORIGINS;
  if (origens) {
    for (const o of origens.split(',').map((x) => x.trim()).filter(Boolean)) {
      try {
        const u = new URL(o);
        if (u.origin !== o) erros.push(`CORS_ORIGINS: use só a origem, sem barra final nem caminho ("${o}" → "${u.origin}")`);
      } catch {
        erros.push(`CORS_ORIGINS: "${o}" não é uma URL válida (ex.: http://servidor:5173)`);
      }
    }
  }

  const caminho = env.CAMINHO_PUBLICO?.trim();
  if (caminho && !/^\/?[A-Za-z0-9._~-]+(\/[A-Za-z0-9._~-]+)*\/?$/.test(caminho)) {
    erros.push(`CAMINHO_PUBLICO deve ser um caminho simples, como /gestao-ativos (valor: "${caminho}")`);
  }

  const proxy = env.CONFIAR_PROXY;
  if (proxy && !['true', 'false'].includes(proxy)) erros.push('CONFIAR_PROXY deve ser "true" ou "false"');

  return erros;
}
