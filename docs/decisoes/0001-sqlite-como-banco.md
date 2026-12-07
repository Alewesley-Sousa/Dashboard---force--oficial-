# 0001. SQLite como banco
Status: aceita
Data: 2026-12-07 (registra decisão do início do projeto)

## Contexto
O volume de dados é de uma frota (milhares de linhas, poucos usuários simultâneos) e não há equipe de infraestrutura para operar um servidor de banco.

## Decisão
Usar SQLite (arquivo `data/force.sqlite`, via `better-sqlite3` + Drizzle). Sem servidor de banco para instalar; o backup é copiar um arquivo.

## Consequências
- Operação simples e testes rápidos (banco temporário por teste).
- **Uma única instância da API**: os agendadores (backup, sincronização, limpeza da auditoria) e o contador de tentativas de login rodam dentro do processo.
- Backups ficam no mesmo disco por padrão; é preciso copiar para fora da máquina (veja [guias/producao.md](../guias/producao.md)).
- Se o uso crescer para várias instâncias ou muitos escritores simultâneos, será preciso migrar para outro banco (o Drizzle facilita, mas é trabalho).
