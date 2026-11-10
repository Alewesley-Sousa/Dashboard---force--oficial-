/**
 * @module @force/shared
 *
 * Ponto de entrada do pacote `@force/shared`.
 *
 * Reúne três camadas:
 *
 * - **domain** — lógica pura de negócio (classes, datas, disponibilidade,
 *   tipo de posse, parsing de posição de pneu). Zero dependências externas.
 *
 * - **schemas** — validação Zod para entrada/saída da API
 *   (import CSV/Excel, create, update).
 *
 * - **imports** — utilitários específicos de importação de planilha
 *   (aliases de colunas do Excel → nomes canônicos do schema).
 *
 * Todos os arquivos internos são re-exportados pelos barrels de cada pasta,
 * então o consumidor sempre importa do nome do pacote (`@force/shared`),
 * nunca de caminhos internos.
 */

export * from './domain/index.js';
export * from './schemas/index.js';
export * from './imports/index.js';