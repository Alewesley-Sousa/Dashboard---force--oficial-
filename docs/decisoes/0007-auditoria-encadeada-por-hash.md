# 0007. Auditoria encadeada por hash
Status: aceita
Data: 2026-12-07

## Contexto
A trilha precisa ser confiável. Quem tem acesso ao arquivo do banco poderia alterar ou apagar registros sem deixar rastro.

## Decisão
Cada registro guarda o hash SHA-256 do anterior e o próprio hash (sobre todo o seu conteúdo). Uma verificação percorre a corrente e aponta o primeiro registro alterado ou removido do meio. A retenção (padrão 365 dias) apaga os mais antigos e registra a limpeza.

## Consequências
- Adulteração de conteúdo e remoção no meio são detectáveis.
- **Não** detecta apagar o fim da corrente; a defesa é exportar o CSV periodicamente para fora da máquina.
- Registros anteriores ao recurso não têm hash e ficam fora da verificação.
- A gravação lê o último hash a cada registro (barato em SQLite, mas serializa as escritas da trilha).
