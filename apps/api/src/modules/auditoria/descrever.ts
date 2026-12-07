/**
 * Transforma "POST /ativos/ABC123/restaurar" em algo que o usuário entende ("Restaurou ativo ABC123
 * da Lixeira"). Função pura; rotas que não estão aqui caem em um texto genérico com método e caminho.
 */
export type Descricao = {
  entidade: string | null;
  codigo: string | null;
  /** Modelo da rota, ex.: `/ativos/:codigo`. */
  rota: string;
  resumo: string;
};

const NOME_DA_ENTIDADE: Record<string, string> = {
  ativos: 'ativo',
  'sub-ativos': 'sub-ativo',
  pneus: 'pneu',
  eventos: 'evento',
};

const AUSENTE: Record<string, string> = {
  manter: 'Manteve',
  reabrir: 'Reabriu para decisão',
  lixeira: 'Enviou para a Lixeira',
};

const IMPORTA: Record<string, string> = {
  tudo: 'todas as abas',
  ativos: 'ativos',
  'sub-ativos': 'sub-ativos',
  pneus: 'pneus',
  eventos: 'eventos',
};

const dec = (s: string | undefined) => {
  try {
    return decodeURIComponent(s ?? '');
  } catch {
    return s ?? '';
  }
};

export function descrever(metodo: string, caminho: string): Descricao {
  const m = metodo.toUpperCase();
  const seg = caminho.split('/').filter(Boolean).map(dec);
  const [a, b, c, d] = seg;

  // Cadastros: /ativos, /sub-ativos, /pneus, /eventos
  if (a && NOME_DA_ENTIDADE[a]) {
    const nome = NOME_DA_ENTIDADE[a];
    if (seg.length === 1 && m === 'POST') return { entidade: nome, codigo: null, rota: `/${a}`, resumo: `Criou ${nome}` };
    if (seg.length === 2 && b) {
      if (m === 'PATCH') return { entidade: nome, codigo: b, rota: `/${a}/:codigo`, resumo: `Editou ${nome} ${b}` };
      if (m === 'DELETE') return { entidade: nome, codigo: b, rota: `/${a}/:codigo`, resumo: `Enviou ${nome} ${b} para a Lixeira` };
    }
    if (seg.length === 3 && b && c === 'restaurar' && m === 'POST') {
      return { entidade: nome, codigo: b, rota: `/${a}/:codigo/restaurar`, resumo: `Restaurou ${nome} ${b} da Lixeira` };
    }
  }

  if (a === 'contratos') {
    if (seg.length === 1 && m === 'POST') return { entidade: 'contrato', codigo: null, rota: '/contratos', resumo: 'Criou contrato' };
    if (seg.length === 2 && b && m === 'PATCH') return { entidade: 'contrato', codigo: b, rota: '/contratos/:id', resumo: `Editou contrato ${b}` };
    if (seg.length === 2 && b && m === 'DELETE') return { entidade: 'contrato', codigo: b, rota: '/contratos/:id', resumo: `Excluiu contrato ${b}` };
  }

  if (a === 'imports' && m === 'POST') {
    if (b === 'google' && c === 'sincronizar') return { entidade: 'planilha', codigo: null, rota: '/imports/google/sincronizar', resumo: 'Sincronizou com a planilha do Google' };
    if (b && IMPORTA[b]) return { entidade: 'planilha', codigo: null, rota: `/imports/${b}`, resumo: `Importou planilha (${IMPORTA[b]})` };
  }

  if (a === 'sincronizacao') {
    if (b === 'ausentes' && c === 'lote' && m === 'POST') return { entidade: 'ausente', codigo: null, rota: '/sincronizacao/ausentes/lote', resumo: 'Decidiu vários itens que sumiram da planilha' };
    if (b === 'ausentes' && c && d && AUSENTE[d] && m === 'POST') return { entidade: 'ausente', codigo: c, rota: `/sincronizacao/ausentes/:id/${d}`, resumo: `${AUSENTE[d]} item ausente #${c}` };
    if (b === 'mudancas' && c && (c === 'aceitar-todas' || c === 'rejeitar-todas') && m === 'POST') {
      return { entidade: 'mudanca', codigo: null, rota: `/sincronizacao/mudancas/${c}`, resumo: c === 'aceitar-todas' ? 'Aceitou todas as mudanças da planilha' : 'Rejeitou todas as mudanças da planilha' };
    }
    if (b === 'mudancas' && c && (d === 'aceitar' || d === 'rejeitar') && m === 'POST') {
      return { entidade: 'mudanca', codigo: c, rota: `/sincronizacao/mudancas/:id/${d}`, resumo: `${d === 'aceitar' ? 'Aceitou' : 'Rejeitou'} mudança #${c}` };
    }
    if (b === 'campos-rigidos' && m === 'PUT') return { entidade: 'configuracao', codigo: null, rota: '/sincronizacao/campos-rigidos', resumo: 'Alterou os campos protegidos da sincronização' };
  }

  if (a === 'configuracoes') {
    if (m === 'PUT') return { entidade: 'configuracao', codigo: null, rota: '/configuracoes', resumo: 'Alterou configurações' };
    if (m === 'DELETE') return { entidade: 'configuracao', codigo: null, rota: '/configuracoes', resumo: 'Restaurou as configurações padrão' };
  }

  if (a === 'backup' && m === 'POST' && seg.length === 1) return { entidade: 'backup', codigo: null, rota: '/backup', resumo: 'Criou backup manual' };

  if (a === 'usuarios') {
    if (seg.length === 1 && m === 'POST') return { entidade: 'usuario', codigo: null, rota: '/usuarios', resumo: 'Criou usuário' };
    if (seg.length === 2 && b && m === 'PATCH') return { entidade: 'usuario', codigo: b, rota: '/usuarios/:id', resumo: `Alterou usuário #${b}` };
    if (seg.length === 3 && b && c === 'encerrar-sessoes' && m === 'POST') return { entidade: 'usuario', codigo: b, rota: '/usuarios/:id/encerrar-sessoes', resumo: `Encerrou as sessões do usuário #${b}` };
    if (seg.length === 3 && b && c === 'senha' && m === 'POST') return { entidade: 'usuario', codigo: b, rota: '/usuarios/:id/senha', resumo: `Redefiniu a senha do usuário #${b}` };
  }

  if (a === 'alertas') {
    if (b && c === 'baixas') {
      return { entidade: 'alerta', codigo: b, rota: '/alertas/:id/baixas', resumo: m === 'DELETE' ? `Desfez baixa de alerta #${b}` : `Deu baixa em item do alerta #${b}` };
    }
    if (seg.length === 1 && m === 'POST') return { entidade: 'alerta', codigo: null, rota: '/alertas', resumo: 'Criou alerta' };
    if (seg.length === 2 && b && m === 'PATCH') return { entidade: 'alerta', codigo: b, rota: '/alertas/:id', resumo: `Editou alerta #${b}` };
    if (seg.length === 2 && b && m === 'DELETE') return { entidade: 'alerta', codigo: b, rota: '/alertas/:id', resumo: `Excluiu alerta #${b}` };
  }

  return { entidade: a ?? null, codigo: null, rota: caminho, resumo: `${m} ${caminho}` };
}
