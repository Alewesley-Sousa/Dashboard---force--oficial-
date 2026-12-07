# Decisões de arquitetura (ADR)

Cada página registra **uma** decisão: o contexto, o que foi escolhido e o que isso custa. Servem para quem chegar depois não refazer a discussão ou desfazer algo sem saber por quê.

**Quando escrever:** a escolha é difícil de desfazer, tem alternativas razoáveis ou vai surpreender quem lê o código. Não escreva para detalhe de implementação.
**Como:** copie o modelo abaixo, numere em sequência (`NNNN-assunto.md`) e nunca reescreva uma decisão aceita: crie outra que a *substitui* e marque a antiga como substituída.

```
# NNNN. Título (a escolha, não o tema)
Status: proposta | aceita | substituída por NNNN
Data: AAAA-MM-DD

## Contexto
## Decisão
## Consequências   (inclua o que fica pior)
```

| Nº | Decisão | Status |
|---|---|---|
| [0001](0001-sqlite-como-banco.md) | SQLite como banco | aceita |
| [0002](0002-regras-puras-em-shared.md) | Regras de negócio puras em `packages/shared` | aceita |
| [0003](0003-exclusao-logica-e-lixeira.md) | Exclusão lógica com Lixeira | aceita |
| [0004](0004-sincronizacao-nunca-decide-sozinha.md) | A sincronização nunca apaga nem altera campo protegido sozinha | aceita |
| [0005](0005-sessao-opaca-no-banco.md) | Sessão por token opaco guardado no banco (não JWT) | aceita |
| [0006](0006-senha-por-tamanho-e-provisoria-gerada.md) | Senha por tamanho e provisória gerada pelo sistema | aceita |
| [0007](0007-auditoria-encadeada-por-hash.md) | Auditoria encadeada por hash | aceita |
