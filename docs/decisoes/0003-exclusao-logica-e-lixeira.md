# 0003. Exclusão lógica com Lixeira
Status: aceita
Data: 2026-12-07 (registra decisão do início do projeto)

## Contexto
Ativos, sub-ativos, pneus e eventos têm histórico e ligações entre si; apagar por engano é caro e o dado costuma ser reclamado depois.

## Decisão
"Excluir" preenche `excluido_em`. A Lixeira lista e restaura. Alertas e dashboard ignoram o que está excluído.

## Consequências
- Todo `SELECT` de listagem precisa filtrar `excluido_em`.
- O código continua único e ocupado enquanto o item está na Lixeira: não dá para criar outro com o mesmo código sem restaurar o antigo.
- O banco só cresce; item "antigo" na Lixeira (padrão 30 dias) é destacado, não apagado sozinho.
