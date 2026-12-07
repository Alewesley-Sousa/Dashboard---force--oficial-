/** Log simples com horário e nível. Não registre senhas, tokens nem conteúdo de planilhas. */
type Nivel = 'INFO' | 'AVISO' | 'ERRO';

function escrever(nivel: Nivel, mensagem: string, extra?: unknown) {
  const linha = `${new Date().toISOString()} [${nivel}] ${mensagem}`;
  const saida = nivel === 'ERRO' ? console.error : nivel === 'AVISO' ? console.warn : console.log;
  if (extra === undefined) saida(linha);
  else saida(linha, extra);
}

export const log = {
  info: (mensagem: string, extra?: unknown) => escrever('INFO', mensagem, extra),
  aviso: (mensagem: string, extra?: unknown) => escrever('AVISO', mensagem, extra),
  erro: (mensagem: string, extra?: unknown) => escrever('ERRO', mensagem, extra),
};
