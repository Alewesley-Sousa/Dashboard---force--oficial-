/**
 * Fachada pública do módulo de alertas. A implementação está dividida em:
 * - contexto.ts   → dados carregados uma vez (Contexto)
 * - registros.ts  → campos avaliáveis de cada tipo de item
 * - avaliacao.ts  → avaliação das regras, baixas e Central
 * - crud.ts       → cadastro das regras
 */
export { criarContexto, type Contexto, type RegistroComRotulo } from './contexto.js';
export { registrosDe } from './registros.js';
export {
  achados,
  avaliar,
  montarCentral,
  resumoParaNotificacoes,
  darBaixa,
  desfazerBaixa,
  DIAS_ADIAMENTO,
  type AlertaCentral,
  type EstadoItem,
  type ItemAchado,
  type ResultadoAvaliacao,
} from './avaliacao.js';
export {
  listar,
  listarAtivas,
  criar,
  atualizar,
  excluir,
  validarOuFalhar,
  type AlertaSalvo,
} from './crud.js';
