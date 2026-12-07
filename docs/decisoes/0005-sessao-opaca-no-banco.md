# 0005. Sessão por token opaco guardado no banco (não JWT)
Status: aceita
Data: 2026-12-07

## Contexto
O sistema tem uma API e um banco só, poucos usuários, e precisa **revogar acesso na hora** (desligamento, celular perdido, troca de senha, inatividade).

## Decisão
O login gera um token aleatório de 256 bits num cookie HttpOnly. O banco guarda só o SHA-256 do token, com expiração e último uso. Cada requisição consulta a sessão.

## Consequências
- Encerrar sessões, aplicar timeout por inatividade e desativar um usuário têm efeito imediato.
- Vazar o banco não vaza sessões válidas.
- Uma consulta por requisição (barata em SQLite); a gravação do último uso é limitada a uma por minuto.
- Escalar para várias instâncias exigiria banco compartilhado (já é a premissa de [0001](0001-sqlite-como-banco.md) não escalar assim).
