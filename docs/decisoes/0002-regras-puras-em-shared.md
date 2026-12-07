# 0002. Regras de negócio puras em `packages/shared`
Status: aceita
Data: 2026-12-07 (registra decisão do início do projeto)

## Contexto
Sulco, DOT, disponibilidade e alertas precisam dar **o mesmo resultado** na tela e na API; regras duplicadas divergem.

## Decisão
Toda regra de negócio é função pura (sem I/O, React nem Hono) em `packages/shared/src/domain`, importada pela API e pela web. Limites ajustáveis entram por parâmetro, vindos de Configurações → Regras.

## Consequências
- Testes simples e rápidos (`domain.test.ts`, `regras.test.ts`).
- Quem muda uma regra mexe em um lugar só.
- Disciplina: não deixar constante de regra solta em rota ou componente.
