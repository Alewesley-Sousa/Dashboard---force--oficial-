/**
 * Fachada pública das consultas do dashboard. A implementação está em:
 * - helpers.ts      → utilitários compartilhados
 * - visao-geral.ts  → KPIs e classes
 * - contratos.ts    → matriz contrato × classe, heatmap e disponibilidade
 * - tops.ts         → top ativos e sub-ativos
 */
export { obterKpis, obterClasses } from './visao-geral.js';
export { obterContratos, obterHeatmap, obterDisponibilidade } from './contratos.js';
export { obterTopAtivos, obterTopSubativos } from './tops.js';
