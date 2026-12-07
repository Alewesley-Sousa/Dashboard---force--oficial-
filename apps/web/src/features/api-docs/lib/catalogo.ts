/**
 * Catálogo das rotas da API, usado pela documentação em Configurações → API.
 * Mantenha em sincronia com os arquivos *.routes.ts de cada módulo da API.
 */

export type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type Param = {
  nome: string;
  tipo: string;
  obrigatorio?: boolean;
  desc?: string;
  /** Valor sugerido ao testar/copiar. */
  exemplo?: string;
};

export type Endpoint = {
  metodo: Metodo;
  /** Rota com parâmetros no formato `/ativos/:codigo`. */
  rota: string;
  resumo: string;
  desc?: string;
  modulo: string;
  path?: Param[];
  query?: Param[];
  body?: Param[];
  corpoExemplo?: unknown;
  /** Envio de arquivo (multipart/form-data, campo `file`). */
  multipart?: boolean;
  /** Resposta binária ou sem corpo: não dá para testar aqui. */
  semTeste?: boolean;
  nota?: string;
};

export const idDe = (e: Endpoint) => `${e.metodo} ${e.rota}`;

const paginacao: Param[] = [
  { nome: 'page', tipo: 'número', desc: 'Página (começa em 1)', exemplo: '1' },
  { nome: 'pageSize', tipo: 'número', desc: 'Itens por página (padrão 20)', exemplo: '20' },
];
const lixeira: Param[] = [
  { nome: 'incluirExcluidos', tipo: 'true | false', desc: 'Inclui itens da lixeira junto com os ativos' },
  { nome: 'somenteExcluidos', tipo: 'true | false', desc: 'Só itens da lixeira' },
];
const codigo = (o: string): Param[] => [{ nome: 'codigo', tipo: 'texto', obrigatorio: true, desc: `Código do ${o}`, exemplo: '' }];
const incluirExcluido: Param[] = [{ nome: 'incluirExcluido', tipo: 'true | false', desc: 'Permite buscar um item que está na lixeira' }];
const filtrosDashboard: Param[] = [
  { nome: 'contrato', tipo: 'texto', desc: 'Sigla do contrato' },
  { nome: 'classe', tipo: 'A | B | C | D | ND', desc: 'Filtra por classe' },
  { nome: 'foco', tipo: 'texto', desc: 'Foco do painel' },
];

export const MODULOS = [
  'Sistema', 'Ativos', 'Sub-ativos', 'Pneus', 'Eventos', 'Contratos',
  'Dashboard', 'Configurações', 'Alertas', 'Backup', 'Importação',
] as const;

export const ENDPOINTS: Endpoint[] = [
  /* ---------------- Sistema ---------------- */
  { modulo: 'Sistema', metodo: 'GET', rota: '/health', resumo: 'Verifica se a API está no ar', desc: 'Usado pelo status da aba API e para monitoramento.' },

  /* ---------------- Ativos ---------------- */
  { modulo: 'Ativos', metodo: 'GET', rota: '/ativos', resumo: 'Listar ativos', query: [
    ...paginacao,
    { nome: 'contrato', tipo: 'texto', desc: 'Sigla do contrato' },
    { nome: 'classe', tipo: 'A | B | C | D | ND' },
    { nome: 'tipo_posse', tipo: 'proprio | terceirizado' },
    { nome: 'busca', tipo: 'texto', desc: 'Código, placa, tipo ou titular' },
    ...lixeira,
  ] },
  { modulo: 'Ativos', metodo: 'GET', rota: '/ativos/opcoes', resumo: 'Valores distintos para filtros', desc: 'Devolve contratos, tipos, marcas e status já usados nos ativos.' },
  { modulo: 'Ativos', metodo: 'GET', rota: '/ativos/por-contrato-classe', resumo: 'Contagem por contrato e classe' },
  { modulo: 'Ativos', metodo: 'GET', rota: '/ativos/proximo-codigo', resumo: 'Próximo código disponível', desc: 'VP#### para próprio, VT#### para terceirizado.', query: [
    { nome: 'tipo_posse', tipo: 'proprio | terceirizado', obrigatorio: true, exemplo: 'proprio' },
  ] },
  { modulo: 'Ativos', metodo: 'GET', rota: '/ativos/:codigo', resumo: 'Buscar um ativo', path: codigo('ativo'), query: incluirExcluido },
  { modulo: 'Ativos', metodo: 'POST', rota: '/ativos', resumo: 'Criar ativo', desc: 'O código é gerado pelo sistema a partir do tipo de posse.', body: [
    { nome: 'tipo_posse', tipo: 'proprio | terceirizado', obrigatorio: true },
    { nome: 'contrato', tipo: 'texto', obrigatorio: true, desc: 'Sigla do contrato' },
    { nome: 'tipo', tipo: 'texto', obrigatorio: true },
    { nome: 'placa', tipo: 'texto' }, { nome: 'chassi', tipo: 'texto' },
    { nome: 'marca', tipo: 'texto' }, { nome: 'modelo', tipo: 'texto' },
    { nome: 'ano', tipo: 'número', desc: '1900 a 2100' },
    { nome: 'titular', tipo: 'texto' }, { nome: 'status', tipo: 'texto' },
    { nome: 'classe', tipo: 'A | B | C | D | ND', desc: 'Padrão ND' },
    { nome: 'pendencias_abertas', tipo: 'texto' }, { nome: 'link_checklist', tipo: 'texto' },
    { nome: 'disponivel', tipo: 'booleano', desc: 'Padrão true' },
  ], corpoExemplo: { tipo_posse: 'proprio', contrato: 'SPS', tipo: 'Cavalo Mecânico', placa: 'ABC-1D23', marca: 'VOLKSWAGEN', ano: 2022 } },
  { modulo: 'Ativos', metodo: 'PATCH', rota: '/ativos/:codigo', resumo: 'Atualizar ativo', desc: 'Envie só os campos que mudam (os mesmos de criar, menos tipo_posse).', path: codigo('ativo'), corpoExemplo: { classe: 'B', disponivel: false } },
  { modulo: 'Ativos', metodo: 'DELETE', rota: '/ativos/:codigo', resumo: 'Excluir (vai para a Lixeira)', desc: 'Exclusão lógica: o registro pode ser restaurado.', path: codigo('ativo') },
  { modulo: 'Ativos', metodo: 'POST', rota: '/ativos/:codigo/restaurar', resumo: 'Restaurar da Lixeira', path: codigo('ativo') },

  /* ---------------- Sub-ativos ---------------- */
  { modulo: 'Sub-ativos', metodo: 'GET', rota: '/sub-ativos', resumo: 'Listar sub-ativos', query: [
    ...paginacao,
    { nome: 'ativo', tipo: 'texto', desc: 'Código do ativo pai' },
    { nome: 'classe', tipo: 'A | B | C | D | ND' },
    ...lixeira,
  ] },
  { modulo: 'Sub-ativos', metodo: 'GET', rota: '/sub-ativos/opcoes', resumo: 'Ativos para seleção e sugestões' },
  { modulo: 'Sub-ativos', metodo: 'GET', rota: '/sub-ativos/proximo-codigo', resumo: 'Próximo código disponível', desc: 'SAP####.' },
  { modulo: 'Sub-ativos', metodo: 'GET', rota: '/sub-ativos/:codigo', resumo: 'Buscar um sub-ativo', path: codigo('sub-ativo'), query: incluirExcluido },
  { modulo: 'Sub-ativos', metodo: 'POST', rota: '/sub-ativos', resumo: 'Criar sub-ativo', body: [
    { nome: 'ativo_pai', tipo: 'texto', obrigatorio: true, desc: 'Código do ativo pai' },
    { nome: 'tipo', tipo: 'texto', obrigatorio: true },
    { nome: 'numero_serie', tipo: 'texto' }, { nome: 'marca', tipo: 'texto' }, { nome: 'modelo', tipo: 'texto' },
    { nome: 'status', tipo: 'texto' }, { nome: 'observacoes', tipo: 'texto' },
    { nome: 'classe', tipo: 'A | B | C | D | ND' }, { nome: 'disponivel', tipo: 'booleano' },
  ], corpoExemplo: { ativo_pai: 'VP0001', tipo: 'Rádio', marca: 'Motorola' } },
  { modulo: 'Sub-ativos', metodo: 'PATCH', rota: '/sub-ativos/:codigo', resumo: 'Atualizar sub-ativo', path: codigo('sub-ativo'), corpoExemplo: { classe: 'C' } },
  { modulo: 'Sub-ativos', metodo: 'DELETE', rota: '/sub-ativos/:codigo', resumo: 'Excluir (vai para a Lixeira)', path: codigo('sub-ativo') },
  { modulo: 'Sub-ativos', metodo: 'POST', rota: '/sub-ativos/:codigo/restaurar', resumo: 'Restaurar da Lixeira', path: codigo('sub-ativo') },

  /* ---------------- Pneus ---------------- */
  { modulo: 'Pneus', metodo: 'GET', rota: '/pneus', resumo: 'Listar pneus', query: [
    ...paginacao,
    { nome: 'ativo', tipo: 'texto', desc: 'Código do veículo' },
    { nome: 'eixo', tipo: 'texto' }, { nome: 'lado', tipo: 'texto' },
    { nome: 'sulcoMin', tipo: 'número', desc: 'Sulco mínimo (mm)' }, { nome: 'sulcoMax', tipo: 'número', desc: 'Sulco máximo (mm)' },
    { nome: 'dotMin', tipo: 'número' }, { nome: 'dotMax', tipo: 'número' },
    { nome: 'situacao', tipo: 'estoque | instalados' },
    ...lixeira,
  ] },
  { modulo: 'Pneus', metodo: 'GET', rota: '/pneus/opcoes', resumo: 'Valores distintos para filtros', desc: 'Eixos, lados, marcas e medidas já usados.' },
  { modulo: 'Pneus', metodo: 'GET', rota: '/pneus/proximo-codigo', resumo: 'Próximo código disponível', desc: 'P####.' },
  { modulo: 'Pneus', metodo: 'GET', rota: '/pneus/:codigo', resumo: 'Buscar um pneu', path: codigo('pneu'), query: incluirExcluido },
  { modulo: 'Pneus', metodo: 'POST', rota: '/pneus', resumo: 'Criar pneu', desc: 'A posição é derivada de eixo + lado.', body: [
    { nome: 'eixo', tipo: 'texto', obrigatorio: true },
    { nome: 'ativo_pai', tipo: 'texto', desc: 'Código do veículo; vazio = em estoque' },
    { nome: 'lado', tipo: 'texto' }, { nome: 'marca', tipo: 'texto' }, { nome: 'medida', tipo: 'texto' },
    { nome: 'dot', tipo: 'texto', desc: 'Formato SSAA (semana + ano)' },
    { nome: 'sulco_atual', tipo: 'texto', desc: 'mm' },
    { nome: 'data_instalacao', tipo: 'texto' }, { nome: 'km_instalacao', tipo: 'número' }, { nome: 'observacoes', tipo: 'texto' },
  ], corpoExemplo: { ativo_pai: 'VP0001', eixo: 'Eixo 1', lado: 'Esquerdo', dot: '2321', sulco_atual: '9.5' } },
  { modulo: 'Pneus', metodo: 'PATCH', rota: '/pneus/:codigo', resumo: 'Atualizar pneu', path: codigo('pneu'), corpoExemplo: { sulco_atual: '6' } },
  { modulo: 'Pneus', metodo: 'DELETE', rota: '/pneus/:codigo', resumo: 'Excluir (vai para a Lixeira)', path: codigo('pneu') },
  { modulo: 'Pneus', metodo: 'POST', rota: '/pneus/:codigo/restaurar', resumo: 'Restaurar da Lixeira', path: codigo('pneu') },

  /* ---------------- Eventos ---------------- */
  { modulo: 'Eventos', metodo: 'GET', rota: '/eventos', resumo: 'Listar eventos', desc: 'Sem paginação. Cada item traz ativo_codigo e sub_ativo_codigo.', query: [
    { nome: 'ativo', tipo: 'texto', desc: 'Código do ativo' },
    { nome: 'sub_ativo', tipo: 'texto', desc: 'Código do sub-ativo' },
    ...lixeira,
  ] },
  { modulo: 'Eventos', metodo: 'GET', rota: '/eventos/:idOuCodigo', resumo: 'Buscar um evento', path: [{ nome: 'idOuCodigo', tipo: 'número ou texto', obrigatorio: true, desc: 'Id ou código do evento' }], query: incluirExcluido },
  { modulo: 'Eventos', metodo: 'POST', rota: '/eventos', resumo: 'Criar evento', desc: 'Informe o ativo ou o sub-ativo alvo.', body: [
    { nome: 'data_evento', tipo: 'data', obrigatorio: true },
    { nome: 'tipo', tipo: 'texto', obrigatorio: true },
    { nome: 'descricao', tipo: 'texto', obrigatorio: true },
    { nome: 'ativo', tipo: 'texto', desc: 'Código do ativo' }, { nome: 'sub_ativo', tipo: 'texto', desc: 'Código do sub-ativo' },
    { nome: 'diagnostico', tipo: 'texto' }, { nome: 'classe_momento', tipo: 'A | B | C | D' },
    { nome: 'recomendacao', tipo: 'texto' }, { nome: 'prazo', tipo: 'data' }, { nome: 'responsavel', tipo: 'texto' },
    { nome: 'status', tipo: 'texto' }, { nome: 'validado_por', tipo: 'texto' },
    { nome: 'evidencia_link', tipo: 'texto' }, { nome: 'observacoes', tipo: 'texto' },
  ], corpoExemplo: { data_evento: '2026-11-10', ativo: 'VP0001', tipo: 'Manutenção', descricao: 'Troca de óleo', prazo: '2026-11-20', status: 'Aberto' } },
  { modulo: 'Eventos', metodo: 'PATCH', rota: '/eventos/:idOuCodigo', resumo: 'Atualizar evento', path: [{ nome: 'idOuCodigo', tipo: 'número ou texto', obrigatorio: true }], corpoExemplo: { status: 'Resolvido' } },
  { modulo: 'Eventos', metodo: 'DELETE', rota: '/eventos/:idOuCodigo', resumo: 'Excluir (vai para a Lixeira)', path: [{ nome: 'idOuCodigo', tipo: 'número ou texto', obrigatorio: true }] },
  { modulo: 'Eventos', metodo: 'POST', rota: '/eventos/:idOuCodigo/restaurar', resumo: 'Restaurar da Lixeira', path: [{ nome: 'idOuCodigo', tipo: 'número ou texto', obrigatorio: true }] },

  /* ---------------- Contratos ---------------- */
  { modulo: 'Contratos', metodo: 'GET', rota: '/contratos', resumo: 'Listar contratos', desc: 'Cada contrato traz a quantidade de ativos que o usam.' },
  { modulo: 'Contratos', metodo: 'POST', rota: '/contratos', resumo: 'Criar contrato', body: [
    { nome: 'sigla', tipo: 'texto', obrigatorio: true, desc: 'Até 20 caracteres; vira maiúscula' },
    { nome: 'nome', tipo: 'texto', obrigatorio: true, desc: 'Até 80 caracteres' },
  ], corpoExemplo: { sigla: 'NOVO', nome: 'Novo Contrato' } },
  { modulo: 'Contratos', metodo: 'PATCH', rota: '/contratos/:id', resumo: 'Editar contrato', desc: 'Mudar a sigla atualiza os ativos que a usam.', path: [{ nome: 'id', tipo: 'número', obrigatorio: true }], body: [
    { nome: 'sigla', tipo: 'texto', obrigatorio: true }, { nome: 'nome', tipo: 'texto', obrigatorio: true },
  ], corpoExemplo: { sigla: 'NOVO', nome: 'Contrato Novo' } },
  { modulo: 'Contratos', metodo: 'DELETE', rota: '/contratos/:id', resumo: 'Excluir contrato', desc: 'Recusado (409) enquanto algum ativo usar a sigla.', path: [{ nome: 'id', tipo: 'número', obrigatorio: true }], semTeste: true },

  /* ---------------- Dashboard ---------------- */
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/kpis', resumo: 'Indicadores do painel', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/classes', resumo: 'Contagem por classe', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/contratos', resumo: 'Matriz contrato × classe', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/heatmap', resumo: 'Mapa de calor', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/disponibilidade', resumo: 'Disponibilidade', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/top-ativos', resumo: 'Ranking de ativos', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/top-subativos', resumo: 'Ranking de sub-ativos', query: filtrosDashboard },
  { modulo: 'Dashboard', metodo: 'GET', rota: '/dashboard/notificacoes', resumo: 'Dados das notificações', desc: 'Contagens de alertas fixos, alertas personalizados ativos, regras em vigor e estado do backup.' },

  /* ---------------- Configurações ---------------- */
  { modulo: 'Configurações', metodo: 'GET', rota: '/configuracoes', resumo: 'Regras em vigor', desc: 'Devolve os valores atuais, os padrões e a frase de confirmação.' },
  { modulo: 'Configurações', metodo: 'PUT', rota: '/configuracoes', resumo: 'Salvar regras', desc: 'Alterar lixeira_antiga_dias exige a frase de confirmação.', body: [
    { nome: 'valores', tipo: 'objeto', obrigatorio: true, desc: 'Chaves: sulco_critico_mm, sulco_atencao_mm, dot_atencao_anos, dot_vencido_anos, evento_vencendo_dias, lixeira_antiga_dias, fuso_horario, backup_intervalo_horas, backup_manter, auditoria_retencao_dias, senha_tamanho_minimo, sessao_inativa_minutos, senha_provisoria_horas' },
    { nome: 'confirmacao', tipo: 'texto', desc: 'Frase de confirmação, quando exigida' },
  ], corpoExemplo: { valores: { sulco_critico_mm: 3, sulco_atencao_mm: 5 } } },
  { modulo: 'Configurações', metodo: 'DELETE', rota: '/configuracoes', resumo: 'Restaurar padrões', body: [
    { nome: 'confirmacao', tipo: 'texto', obrigatorio: true, desc: 'Frase de confirmação' },
  ], corpoExemplo: { confirmacao: 'confirmo e estou ciente das minhas alterações' }, semTeste: true },

  /* ---------------- Alertas ---------------- */
  { modulo: 'Alertas', metodo: 'GET', rota: '/alertas', resumo: 'Listar alertas personalizados' },
  { modulo: 'Alertas', metodo: 'GET', rota: '/alertas/central', resumo: 'Central de alertas', desc: 'Cada alerta ativo com todos os itens que ele pega e o estado de cada um (pendente, adiado, tratado).' },
  { modulo: 'Alertas', metodo: 'POST', rota: '/alertas/:id/baixas', resumo: 'Adiar ou marcar como tratado', desc: 'tipo "adiado" exige dias (1, 7 ou 30). "tratado" some sozinho quando o item deixa de bater na regra.', path: [{ nome: 'id', tipo: 'número', obrigatorio: true }], corpoExemplo: { item: 'AT-001', tipo: 'adiado', dias: 7 } },
  { modulo: 'Alertas', metodo: 'DELETE', rota: '/alertas/:id/baixas', resumo: 'Desfazer adiamento/tratado', path: [{ nome: 'id', tipo: 'número', obrigatorio: true }], query: [{ nome: 'item', tipo: 'texto', obrigatorio: true }], semTeste: true },
  { modulo: 'Alertas', metodo: 'POST', rota: '/alertas/testar', resumo: 'Simular um alerta', desc: 'Avalia a regra com os dados de hoje, sem salvar.', body: [
    { nome: 'nome', tipo: 'texto', obrigatorio: true }, { nome: 'entidade', tipo: 'pneu | ativo | sub_ativo | evento', obrigatorio: true },
    { nome: 'severidade', tipo: 'info | atencao | critico', obrigatorio: true }, { nome: 'combinador', tipo: 'todas | qualquer', obrigatorio: true },
    { nome: 'condicoes', tipo: 'lista', obrigatorio: true, desc: 'Itens { campo, operador, valor }' },
  ], corpoExemplo: { nome: 'Pneu fino', entidade: 'pneu', severidade: 'atencao', combinador: 'todas', condicoes: [{ campo: 'sulco_mm', operador: 'lt', valor: 4 }] } },
  { modulo: 'Alertas', metodo: 'POST', rota: '/alertas', resumo: 'Criar alerta', desc: 'Mesmo corpo do teste, mais "ativa" (opcional).', corpoExemplo: { nome: 'Pneu fino', entidade: 'pneu', severidade: 'atencao', combinador: 'todas', condicoes: [{ campo: 'sulco_mm', operador: 'lt', valor: 4 }] } },
  { modulo: 'Alertas', metodo: 'PATCH', rota: '/alertas/:id', resumo: 'Editar ou ligar/desligar', desc: 'Com só { "ativa": true|false} liga ou desliga.', path: [{ nome: 'id', tipo: 'número', obrigatorio: true }], corpoExemplo: { ativa: false } },
  { modulo: 'Alertas', metodo: 'DELETE', rota: '/alertas/:id', resumo: 'Excluir alerta', path: [{ nome: 'id', tipo: 'número', obrigatorio: true }], semTeste: true },

  /* ---------------- Backup ---------------- */
  { modulo: 'Backup', metodo: 'GET', rota: '/backup', resumo: 'Status e lista de backups' },
  { modulo: 'Backup', metodo: 'POST', rota: '/backup', resumo: 'Fazer backup agora', desc: 'Cria uma cópia manual do banco (não é apagada automaticamente).' },
  { modulo: 'Backup', metodo: 'GET', rota: '/backup/:nome/download', resumo: 'Baixar um backup', path: [{ nome: 'nome', tipo: 'texto', obrigatorio: true, desc: 'Nome do arquivo, como na lista de backups' }], semTeste: true, nota: 'Resposta é um arquivo; abra a URL no navegador.' },

  /* ---------------- Importação ---------------- */
  { modulo: 'Importação', metodo: 'POST', rota: '/imports/tudo', resumo: 'Importar planilha completa', desc: 'Ativos, sub-ativos, pneus e eventos em uma só transação. Aceita .xlsx ou .csv.', multipart: true, body: [
    { nome: 'file', tipo: 'arquivo', obrigatorio: true, desc: 'Campo multipart/form-data' },
  ] },
  { modulo: 'Importação', metodo: 'POST', rota: '/imports/ativos', resumo: 'Importar ativos', multipart: true, body: [{ nome: 'file', tipo: 'arquivo', obrigatorio: true, desc: 'Ou JSON { "csv": "..." }' }] },
  { modulo: 'Importação', metodo: 'POST', rota: '/imports/sub-ativos', resumo: 'Importar sub-ativos', multipart: true, body: [{ nome: 'file', tipo: 'arquivo', obrigatorio: true, desc: 'Ou JSON { "csv": "..." }' }] },
  { modulo: 'Importação', metodo: 'POST', rota: '/imports/pneus', resumo: 'Importar pneus', multipart: true, body: [{ nome: 'file', tipo: 'arquivo', obrigatorio: true, desc: 'Ou JSON { "csv": "..." }' }] },
  { modulo: 'Importação', metodo: 'POST', rota: '/imports/eventos', resumo: 'Importar eventos', multipart: true, body: [{ nome: 'file', tipo: 'arquivo', obrigatorio: true, desc: 'Ou JSON { "csv": "..." }' }] },
  { modulo: 'Importação', metodo: 'GET', rota: '/imports/google/status', resumo: 'Status da integração com o Google', desc: 'Informa se a conta de serviço e a planilha estão configuradas e com qual e-mail compartilhar.' },
  { modulo: 'Importação', metodo: 'POST', rota: '/imports/google/sincronizar', resumo: 'Sincronizar com o Google Sheets', desc: 'Baixa a planilha configurada no Google Drive (como .xlsx) e executa a mesma importação de /imports/tudo, respeitando os campos rígidos e registrando os itens ausentes.' },
  { modulo: 'Sincronização', metodo: 'GET', rota: '/sincronizacao/status', resumo: 'Status da sincronização', desc: 'Google configurado, intervalo automático, última execução e contagens pendentes.' },
  { modulo: 'Sincronização', metodo: 'GET', rota: '/sincronizacao/ausentes', resumo: 'Itens que sumiram da planilha' },
  { modulo: 'Sincronização', metodo: 'GET', rota: '/sincronizacao/mudancas', resumo: 'Mudanças pendentes em campos rígidos' },
  { modulo: 'Sincronização', metodo: 'POST', rota: '/sincronizacao/mudancas/aceitar-todas', resumo: 'Aceitar todas as mudanças pendentes' },
  { modulo: 'Sincronização', metodo: 'POST', rota: '/sincronizacao/mudancas/rejeitar-todas', resumo: 'Rejeitar todas as mudanças pendentes' },
  { modulo: 'Sincronização', metodo: 'GET', rota: '/sincronizacao/campos-rigidos', resumo: 'Campos rígidos configurados e opções' },
  { modulo: 'Sincronização', metodo: 'PUT', rota: '/sincronizacao/campos-rigidos', resumo: 'Salvar campos rígidos', corpoExemplo: { ativo: ['placa', 'chassi', 'contrato'], sub_ativo: ['numero_serie'], pneu: [] } },
  { modulo: 'Acesso', metodo: 'POST', rota: '/auth/login', resumo: 'Entrar', desc: 'Cria a sessão (cookie HttpOnly). Limita tentativas erradas.', corpoExemplo: { login: 'admin', senha: '' } },
  { modulo: 'Acesso', metodo: 'POST', rota: '/auth/logout', resumo: 'Sair' },
  { modulo: 'Acesso', metodo: 'GET', rota: '/auth/eu', resumo: 'Usuário logado' },
  { modulo: 'Acesso', metodo: 'POST', rota: '/auth/senha', resumo: 'Alterar a própria senha', corpoExemplo: { senha_atual: '', senha_nova: '' } },
  { modulo: 'Acesso', metodo: 'GET', rota: '/usuarios', resumo: 'Listar usuários', desc: 'Só administrador.' },
  { modulo: 'Acesso', metodo: 'POST', rota: '/usuarios', resumo: 'Criar usuário', desc: 'Só administrador. O servidor gera a senha provisória e a devolve uma única vez em `senha_provisoria`; a pessoa troca no primeiro acesso.', corpoExemplo: { login: 'maria', nome: 'Maria', perfil: 'editor' } },
  { modulo: 'Acesso', metodo: 'PATCH', rota: '/usuarios/:id', resumo: 'Editar nome, perfil ou situação', corpoExemplo: { nome: 'Maria', perfil: 'editor', ativo: true } },
  { modulo: 'Acesso', metodo: 'POST', rota: '/usuarios/:id/senha', resumo: 'Gerar nova senha provisória', desc: 'Para quem esqueceu a senha. Devolve `senha_provisoria` uma única vez e encerra as sessões do usuário.' },
  { modulo: 'Acesso', metodo: 'POST', rota: '/usuarios/:id/encerrar-sessoes', resumo: 'Encerrar todas as sessões do usuário', desc: 'Força a saída em todos os aparelhos.' },
  { modulo: 'Acesso', metodo: 'GET', rota: '/auth/politica-senha', resumo: 'Tamanho mínimo de senha vigente' },
  { modulo: 'Acesso', metodo: 'GET', rota: '/auditoria', resumo: 'Trilha de auditoria', desc: 'Só administrador. Filtros: usuario, evento, busca, de, ate, pagina, porPagina.' },
  { modulo: 'Acesso', metodo: 'GET', rota: '/auditoria/integridade', resumo: 'Verificar a integridade da trilha', desc: 'Confere a corrente de hashes e aponta o primeiro registro alterado ou removido.' },
  { modulo: 'Acesso', metodo: 'GET', rota: '/auditoria/exportar.csv', resumo: 'Exportar a trilha em CSV', desc: 'Mesmos filtros da listagem (até 50 mil linhas). A exportação fica registrada.', semTeste: true, nota: 'Resposta é um arquivo; abra a URL no navegador.' },
];
