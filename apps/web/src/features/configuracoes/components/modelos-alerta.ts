import type { EstadoEditor } from './alerta-estado';

/** Pontos de partida para quem nunca montou um alerta. */
export const MODELOS_ALERTA: Array<{ titulo: string; descricao: string; estado: EstadoEditor }> = [
  {
    titulo: 'Pneu fino sem veículo',
    descricao: 'Pneus em estoque com sulco baixo',
    estado: {
      nome: 'Pneu em estoque com sulco baixo',
      entidade: 'pneu',
      severidade: 'atencao',
      combinador: 'todas',
      condicoes: [
        { campo: 'sulco_mm', operador: 'lt', valor: '4' },
        { campo: 'sem_ativo', operador: 'eq', valor: true },
      ],
    },
  },
  {
    titulo: 'Evento sem responsável',
    descricao: 'Eventos em aberto que ninguém assumiu',
    estado: {
      nome: 'Evento em aberto sem responsável',
      entidade: 'evento',
      severidade: 'atencao',
      combinador: 'todas',
      condicoes: [
        { campo: 'sem_responsavel', operador: 'eq', valor: true },
        { campo: 'encerrado', operador: 'eq', valor: false },
      ],
    },
  },
  {
    titulo: 'Ativo parado e sem atualização',
    descricao: 'Indisponível e sem mexer há 30 dias',
    estado: {
      nome: 'Ativo indisponível sem atualização',
      entidade: 'ativo',
      severidade: 'critico',
      combinador: 'todas',
      condicoes: [
        { campo: 'disponivel', operador: 'eq', valor: false },
        { campo: 'dias_sem_atualizacao', operador: 'gt', valor: '30' },
      ],
    },
  },
  {
    titulo: 'Veículo com pneu crítico',
    descricao: 'Ativo disponível com pneus no limite (cruza com pneus)',
    estado: {
      nome: 'Veículo rodando com pneu crítico',
      entidade: 'ativo',
      severidade: 'critico',
      combinador: 'todas',
      condicoes: [
        { campo: 'pneus_criticos', operador: 'gt', valor: '0' },
        { campo: 'disponivel', operador: 'eq', valor: true },
      ],
      mensagem: 'Veículo {item} tem {pneus_criticos} pneu(s) crítico(s); menor sulco {menor_sulco_mm}',
    },
  },
  {
    titulo: 'Contrato com muitos parados',
    descricao: 'Mais de 20% dos ativos indisponíveis',
    estado: {
      nome: 'Contrato com muitos ativos parados',
      entidade: 'contrato',
      severidade: 'atencao',
      combinador: 'todas',
      condicoes: [{ campo: 'pct_indisponiveis', operador: 'gt', valor: '20' }],
      mensagem: 'Contrato {item}: {ativos_indisponiveis} de {total_ativos} ativos parados ({pct_indisponiveis})',
    },
  },
];
