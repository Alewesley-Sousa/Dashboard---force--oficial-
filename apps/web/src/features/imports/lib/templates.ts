/**
 * Definição dos templates de importação.
 * Cada template tem colunas, exemplos de linhas e descrição.
 */

export type ColunaTemplate = {
  chave: string;
  label: string;
  exemplo: string;
  tipo: 'texto' | 'data' | 'numero' | 'booleano' | 'enum';
  obrigatorio?: boolean;
  largura?: number;
  opcoes?: string[];
  ajuda?: string;
};

export type TemplateImportacao = {
  id: string;
  nome: string;
  nomeArquivo: string;
  aba: string;
  descricao: string;
  colunas: ColunaTemplate[];
  linhas: Array<Record<string, string>>;
  observacoes: string[];
};

/* ============================================================
   TEMPLATE: ATIVOS
   ============================================================ */

export const TEMPLATE_ATIVOS: TemplateImportacao = {
  id: 'ativos',
  nome: 'Ativos',
  nomeArquivo: 'ativos.xlsx',
  aba: 'Ativos',
  descricao:
    'Cadastro de veículos: caminhões, carretas, vans, pickups, etc. Cada linha representa um ativo único.',
  colunas: [
    { chave: 'codigo', label: 'Asset ID', exemplo: 'VP0001', tipo: 'texto', obrigatorio: true, largura: 80, ajuda: 'Código único (VP ou VT + 4 dígitos)' },
    { chave: 'placa', label: 'Placa', exemplo: 'SAT-1D26', tipo: 'texto', largura: 100 },
    { chave: 'contrato', label: 'Contrato', exemplo: 'SPS', tipo: 'texto', obrigatorio: true, largura: 100, ajuda: 'Sigla do contrato (SPS, BNB, SEDUC...)' },
    { chave: 'chassi', label: 'Chassi', exemplo: '9536R8272PR037710', tipo: 'texto', largura: 130 },
    { chave: 'tipo', label: 'Tipo de Ativo', exemplo: 'Cavalo Mecânico', tipo: 'texto', largura: 130 },
    { chave: 'marca', label: 'Marca', exemplo: 'WOLKSWAGEN', tipo: 'texto', largura: 100 },
    { chave: 'modelo', label: 'Modelo', exemplo: '19.360 CTC 4X2', tipo: 'texto', largura: 120 },
    { chave: 'ano', label: 'Ano', exemplo: '2022', tipo: 'numero', largura: 60 },
    { chave: 'titular', label: 'Titular', exemplo: 'Staff', tipo: 'texto', largura: 100 },
    { chave: 'status', label: 'Status', exemplo: 'Alienado', tipo: 'texto', largura: 90 },
    { chave: 'classe', label: 'Classe', exemplo: 'B', tipo: 'enum', largura: 60, opcoes: ['A', 'B', 'C', 'D', 'ND'] },
    { chave: 'pendencias_abertas', label: 'Pendências Abertas', exemplo: 'Botão do vidro sem funcionar', tipo: 'texto', largura: 180 },
    { chave: 'link_checklist', label: 'Link Checklist', exemplo: 'Checklist CAV1', tipo: 'texto', largura: 130 },
    { chave: 'disponivel', label: 'Disponível', exemplo: 'Sim', tipo: 'booleano', largura: 90, opcoes: ['Sim', 'Não'] },
  ],
  linhas: [
    {
      codigo: 'VP0001',
      placa: 'SAT-1D26',
      contrato: 'SPS',
      chassi: '9536R8272PR037710',
      tipo: 'Cavalo Mecânico',
      marca: 'WOLKSWAGEN',
      modelo: '19.360 CTC 4X2',
      ano: '2022',
      titular: 'Staff',
      status: 'Alienado',
      classe: 'B',
      pendencias_abertas: 'Botão do vidro motorista',
      link_checklist: 'Checklist CAV1',
      disponivel: 'Sim',
    },
    {
      codigo: 'VP0002',
      placa: 'FQK-4A07',
      contrato: 'SPS',
      chassi: '9A9CC2553NLDJ5048',
      tipo: 'Carreta Adaptada',
      marca: 'SR',
      modelo: 'LIBRELATO SRCC 3E',
      ano: '2022',
      titular: 'S C Bordin',
      status: 'Locado',
      classe: 'B',
      pendencias_abertas: '-',
      link_checklist: '-',
      disponivel: 'Sim',
    },
    {
      codigo: 'VP0003',
      placa: 'SAT-3A86',
      contrato: 'SPS',
      chassi: '9536R8273PR035058',
      tipo: 'Cavalo Mecânico',
      marca: 'WOLKSWAGEN',
      modelo: '19.360 CTC 4X2',
      ano: '-',
      titular: 'Staff',
      status: 'Alienado',
      classe: '-',
      pendencias_abertas: '-',
      link_checklist: 'Checklist CAV2',
      disponivel: 'Sim',
    },
  ],
  observacoes: [
    'Código é obrigatório e único. Use VP para próprios, VT para terceirizados.',
    'Contrato é obrigatório. Se o contrato não existir, ele é criado automaticamente.',
    'Campos vazios podem ficar em branco ou com "-".',
    'Classe aceita: A, B, C, D, ND (vazio = ND).',
    'Disponível aceita: Sim/Não, true/false, 1/0 (vazio = Sim).',
  ],
};

/* ============================================================
   TEMPLATE: SUB-ATIVOS
   ============================================================ */

export const TEMPLATE_SUB_ATIVOS: TemplateImportacao = {
  id: 'sub-ativos',
  nome: 'Sub-ativos',
  nomeArquivo: 'sub-ativos.xlsx',
  aba: 'Sub-ativos',
  descricao:
    'Componentes vinculados a um ativo pai: rádios, cadeiras, equipamentos eletrônicos, etc.',
  colunas: [
    { chave: 'codigo', label: 'Sub-ativo ID', exemplo: 'SAP0001', tipo: 'texto', obrigatorio: true, largura: 90, ajuda: 'Código único (SAP + 4 dígitos)' },
    { chave: 'ativo_pai', label: 'Ativo Pai', exemplo: 'VP0037', tipo: 'texto', obrigatorio: true, largura: 90, ajuda: 'Código do ativo ao qual está vinculado' },
    { chave: 'tipo', label: 'Tipo de Sub-ativo', exemplo: 'Rádio', tipo: 'texto', obrigatorio: true, largura: 140 },
    { chave: 'numero_serie', label: 'Número de Série', exemplo: '123', tipo: 'texto', largura: 130 },
    { chave: 'marca', label: 'Marca', exemplo: 'Hytera', tipo: 'texto', largura: 100 },
    { chave: 'modelo', label: 'Modelo', exemplo: 'Rádio comunicador', tipo: 'texto', largura: 140 },
    { chave: 'status', label: 'Status Físico', exemplo: 'Conservado', tipo: 'texto', largura: 110, opcoes: ['Desgastado', 'Conservado', 'Bom estado', 'Ótimo estado', 'Novo', 'Usado'] },
    { chave: 'observacoes', label: 'Observações / Localização', exemplo: 'Lado passageiro (inferior)', tipo: 'texto', largura: 200 },
    { chave: 'classe', label: 'Classe', exemplo: 'B', tipo: 'enum', largura: 60, opcoes: ['A', 'B', 'C', 'D', 'ND'] },
    { chave: 'disponivel', label: 'Disponível', exemplo: 'Sim', tipo: 'booleano', largura: 90, opcoes: ['Sim', 'Não'] },
  ],
  linhas: [
    {
      codigo: 'SAP0001',
      ativo_pai: 'VP0037',
      tipo: 'Rádio',
      numero_serie: 'TEI:001302F1A',
      marca: 'Hytera',
      modelo: 'Rádio comunicador',
      status: 'Conservado',
      observacoes: 'Lado passageiro',
      classe: 'B',
      disponivel: 'Sim',
    },
    {
      codigo: 'SAP0002',
      ativo_pai: 'VP0037',
      tipo: 'Cadeira móvel',
      numero_serie: '-',
      marca: 'Tramontina',
      modelo: 'Cadeira sem braço',
      status: 'Conservado',
      observacoes: 'Atrás do banco do motorista',
      classe: 'A',
      disponivel: 'Sim',
    },
    {
      codigo: 'SAP0003',
      ativo_pai: 'VP0010',
      tipo: 'Cafeteira',
      numero_serie: '-',
      marca: 'Walita',
      modelo: '-',
      status: '-',
      observacoes: 'Cozinha',
      classe: '-',
      disponivel: 'Não',
    },
  ],
  observacoes: [
    'Ativo Pai é obrigatório — o sub-ativo precisa estar vinculado a um ativo existente.',
    'Se o ativo pai não existir, a linha é rejeitada com erro.',
    'Status aceita: Desgastado, Conservado, Bom estado, Ótimo estado, Novo, Usado.',
    'Número de série vazio pode ficar em branco ou "-".',
  ],
};

/* ============================================================
   TEMPLATE: PNEUS
   ============================================================ */

export const TEMPLATE_PNEUS: TemplateImportacao = {
  id: 'pneus',
  nome: 'Pneus',
  nomeArquivo: 'pneus.xlsx',
  aba: 'Pneu',
  descricao:
    'Pneus instalados em cada ativo. Cada pneu tem posição física (eixo + lado) e dados técnicos.',
  colunas: [
    { chave: 'codigo', label: 'Pneu ID', exemplo: 'P0001', tipo: 'texto', obrigatorio: true, largura: 80, ajuda: 'Código único (P + 4 dígitos)' },
    { chave: 'ativo_pai', label: 'Ativo Pai', exemplo: 'VP0001', tipo: 'texto', largura: 90, ajuda: 'Opcional — pneu pode estar em estoque' },
    { chave: 'eixo', label: 'Eixo', exemplo: 'EIXO 1', tipo: 'texto', obrigatorio: true, largura: 80 },
    { chave: 'lado', label: 'Lado', exemplo: 'esquerdo', tipo: 'texto', largura: 100, opcoes: ['esquerdo', 'direito', 'esquerdo interno', 'esquerdo externo', 'direito interno', 'direito externo', 'Estepe', 'Estoque'] },
    { chave: 'marca', label: 'Marca', exemplo: 'Goodyear', tipo: 'texto', largura: 100 },
    { chave: 'medida', label: 'Medida', exemplo: '295/80 R22.5', tipo: 'texto', largura: 110 },
    { chave: 'dot', label: 'DOT', exemplo: '1226', tipo: 'texto', largura: 60, ajuda: 'Semana e ano de fabricação' },
    { chave: 'sulco_atual', label: 'Sulco Atual (mm)', exemplo: '6.0', tipo: 'numero', largura: 100 },
    { chave: 'data_instalacao', label: 'Data Instalação', exemplo: '2024-01-15', tipo: 'data', largura: 110 },
    { chave: 'km_instalacao', label: 'Km Instalação', exemplo: '45000', tipo: 'numero', largura: 100 },
    { chave: 'observacoes', label: 'Observações', exemplo: '-', tipo: 'texto', largura: 140 },
  ],
  linhas: [
    {
      codigo: 'P0001',
      ativo_pai: 'VP0001',
      eixo: 'EIXO 1',
      lado: 'esquerdo',
      marca: 'Goodyear',
      medida: '295/80 R22.5',
      dot: '1226',
      sulco_atual: '6.0',
      data_instalacao: '2024-01-15',
      km_instalacao: '45000',
      observacoes: '-',
    },
    {
      codigo: 'P0002',
      ativo_pai: 'VP0001',
      eixo: 'EIXO 1',
      lado: 'direito',
      marca: 'Goodyear',
      medida: '295/80 R22.5',
      dot: '1226',
      sulco_atual: '5.5',
      data_instalacao: '2024-01-15',
      km_instalacao: '45000',
      observacoes: '-',
    },
    {
      codigo: 'P0003',
      ativo_pai: '-',
      eixo: 'Estoque',
      lado: '-',
      marca: 'Pirelli',
      medida: '295/80 R22.5',
      dot: '2324',
      sulco_atual: '8.0',
      data_instalacao: '-',
      km_instalacao: '-',
      observacoes: 'Pneu reserva',
    },
  ],
  observacoes: [
    'Ativo Pai é opcional — pneus em estoque podem ficar sem vínculo.',
    'Eixo é obrigatório. Use "Estoque" para pneus não instalados.',
    'Lado pode ser vazio se o eixo for Estepe/Estoque.',
    'Sulco abaixo de 3mm é considerado crítico pelo dashboard.',
  ],
};

/* ============================================================
   TEMPLATE: EVENTOS
   ============================================================ */

export const TEMPLATE_EVENTOS: TemplateImportacao = {
  id: 'eventos',
  nome: 'Eventos',
  nomeArquivo: 'eventos.xlsx',
  aba: 'Eventos',
  descricao:
    'Manutenções, vistorias, avarias e movimentações registradas em ativos ou sub-ativos.',
  colunas: [
    { chave: 'codigo', label: 'Evento ID', exemplo: 'EV-0001', tipo: 'texto', largura: 90, ajuda: 'Opcional' },
    { chave: 'data_evento', label: 'Data', exemplo: '2026-10-15', tipo: 'data', obrigatorio: true, largura: 90 },
    { chave: 'ativo', label: 'Ativo', exemplo: 'VP0001', tipo: 'texto', largura: 90, ajuda: 'Informe ativo OU sub-ativo' },
    { chave: 'sub_ativo', label: 'Sub-ativo', exemplo: '-', tipo: 'texto', largura: 90 },
    { chave: 'tipo', label: 'Tipo de Evento', exemplo: 'Vistoria', tipo: 'texto', obrigatorio: true, largura: 130 },
    { chave: 'descricao', label: 'Descrição', exemplo: 'Vistoria de rotina', tipo: 'texto', obrigatorio: true, largura: 200 },
    { chave: 'diagnostico', label: 'Diagnóstico', exemplo: '-', tipo: 'texto', largura: 160 },
    { chave: 'classe_momento', label: 'Classe no Momento', exemplo: 'B', tipo: 'enum', largura: 100, opcoes: ['A', 'B', 'C', 'D'] },
    { chave: 'recomendacao', label: 'Recomendação', exemplo: '-', tipo: 'texto', largura: 160 },
    { chave: 'prazo', label: 'Prazo', exemplo: '2026-11-01', tipo: 'data', largura: 90 },
    { chave: 'responsavel', label: 'Responsável', exemplo: 'Staff', tipo: 'texto', largura: 110 },
    { chave: 'status', label: 'Status', exemplo: 'Aberto', tipo: 'texto', largura: 100, opcoes: ['Aberto', 'Em andamento', 'Resolvido', 'Cancelado'] },
    { chave: 'validado_por', label: 'Validado por', exemplo: '-', tipo: 'texto', largura: 110 },
    { chave: 'evidencia_link', label: 'Evidência (link)', exemplo: '-', tipo: 'texto', largura: 140 },
    { chave: 'observacoes', label: 'Observações', exemplo: '-', tipo: 'texto', largura: 140 },
  ],
  linhas: [
    {
      codigo: 'EV-0001',
      data_evento: '2026-10-15',
      ativo: 'VP0001',
      sub_ativo: '-',
      tipo: 'Vistoria',
      descricao: 'Vistoria de rotina',
      diagnostico: '-',
      classe_momento: 'B',
      recomendacao: '-',
      prazo: '-',
      responsavel: 'Staff',
      status: 'Aberto',
      validado_por: '-',
      evidencia_link: '-',
      observacoes: '-',
    },
    {
      codigo: 'EV-0002',
      data_evento: '2026-10-12',
      ativo: '-',
      sub_ativo: 'SAP0001',
      tipo: 'Avaria',
      descricao: 'Rádio com chiado',
      diagnostico: 'Antena com mau contato',
      classe_momento: 'C',
      recomendacao: 'Trocar antena',
      prazo: '2026-10-20',
      responsavel: 'Manutenção',
      status: 'Em andamento',
      validado_por: '-',
      evidencia_link: '-',
      observacoes: '-',
    },
    {
      codigo: '-',
      data_evento: '2026-10-08',
      ativo: 'VP0002',
      sub_ativo: '-',
      tipo: 'Manutenção preventiva',
      descricao: 'Troca de óleo',
      diagnostico: '-',
      classe_momento: '-',
      recomendacao: '-',
      prazo: '-',
      responsavel: 'Staff',
      status: 'Resolvido',
      validado_por: 'Gestor',
      evidencia_link: 'https://...',
      observacoes: '-',
    },
  ],
  observacoes: [
    'Informe ativo OU sub-ativo (pelo menos um).',
    'Data é obrigatória (formato YYYY-MM-DD).',
    'Tipo e descrição são obrigatórios.',
    'Se fornecer código, ele deve ser único entre eventos.',
    'Classe no momento aceita: A, B, C, D (vazio = não aplicável).',
  ],
};

/* ============================================================
   LISTA COMPLETA
   ============================================================ */

export const TEMPLATES: TemplateImportacao[] = [
  TEMPLATE_ATIVOS,
  TEMPLATE_SUB_ATIVOS,
  TEMPLATE_PNEUS,
  TEMPLATE_EVENTOS,
];