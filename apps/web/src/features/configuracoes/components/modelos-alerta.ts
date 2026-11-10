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
];
