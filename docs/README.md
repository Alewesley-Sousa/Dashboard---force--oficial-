# Documentação

Organizada pelo que você precisa fazer agora (modelo [Diátaxis](https://diataxis.fr/)): cada página tem **um** propósito.

| Preciso… | Leia | Tipo |
|---|---|---|
| Colocar o sistema para rodar pela primeira vez | [tutorial/primeiros-passos.md](tutorial/primeiros-passos.md) | Tutorial |
| Executar uma tarefa (backup, subir em produção, ligar o Google, contribuir) | [guias/](guias/) | Guias |
| Consultar um fato (rotas, tabelas, variáveis, regras, telas) | [referencia/](referencia/) | Referência |
| Entender como e por que o sistema é assim | [explicacao/](explicacao/) | Explicação |
| Saber por que uma escolha foi feita | [decisoes/](decisoes/) | Decisões (ADR) |

## Guias

- [operacao.md](guias/operacao.md): rotina, comandos, backup e problemas comuns
- [producao.md](guias/producao.md): checklist para colocar no ar
- [google-sheets.md](guias/google-sheets.md): ligar a sincronização com a planilha
- [contribuindo.md](guias/contribuindo.md): receitas, convenções e como documentar

## Referência

- [api.md](referencia/api.md) · [banco-de-dados.md](referencia/banco-de-dados.md) · [variaveis-de-ambiente.md](referencia/variaveis-de-ambiente.md) · [regras-de-negocio.md](referencia/regras-de-negocio.md) · [frontend.md](referencia/frontend.md)

## Explicação

- [arquitetura.md](explicacao/arquitetura.md) · [sincronizacao.md](explicacao/sincronizacao.md) · [acesso-e-auditoria.md](explicacao/acesso-e-auditoria.md)

## Regras de manutenção

1. **O código é a fonte da verdade.** A doc resume e aponta o arquivo; não copia listas que o código já tem (rotas: `features/api-docs/lib/catalogo.ts`; tabelas: `packages/db/src/schema.ts`; regras: `packages/shared/src/domain/`).
2. **Mudou comportamento? Atualize a doc no mesmo commit.**
3. **Cada fato mora em um lugar só.** Os outros textos linkam. (Variáveis de ambiente: só em `referencia/variaveis-de-ambiente.md`.)
4. **Não misture tipos.** Passo a passo não explica filosofia; explicação não lista comandos.
5. **Doc morta se apaga.** Está no histórico do Git se alguém precisar.
6. Decisão que muda o rumo do sistema vira uma página em [decisoes/](decisoes/).
