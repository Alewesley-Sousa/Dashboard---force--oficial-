# 0004. A sincronização nunca apaga nem altera campo protegido sozinha
Status: aceita
Data: 2026-12-07 (registra decisão do início da sincronização)

## Contexto
A planilha do Google (ou um envio manual parcial) pode estar incompleta ou ter erro de digitação. Aplicar tudo automaticamente apagaria itens ou trocaria placa e chassi por engano.

## Decisão
A importação cria o novo e atualiza o que já existe, mas: (1) o que sumiu da planilha vira **item ausente** para o usuário decidir (manter ou Lixeira); (2) mudança em **campo protegido** (padrão: placa, chassi, contrato, número de série) vira **mudança pendente** que o usuário aceita ou rejeita. As mesmas regras valem para Google e envio manual. Veja [explicacao/sincronizacao.md](../explicacao/sincronizacao.md).

## Consequências
- Mais um passo humano quando há divergência, mas nenhum dado se perde sem decisão.
- Uma rejeição não reaparece enquanto a planilha repetir o mesmo valor.
- Aba sem nenhum código é ignorada, para não marcar tudo como ausente.
