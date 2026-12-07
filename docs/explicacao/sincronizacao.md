# Sincronização com a planilha

Como o sistema recebe a planilha (Google ou envio manual) e como as divergências chegam ao usuário. Configuração do Google: [guias/google-sheets.md](../guias/google-sheets.md). Por que o sistema não decide sozinho: [ADR 0004](../decisoes/0004-sincronizacao-nunca-decide-sozinha.md).

## Fluxo

```
Google Drive ──baixa .xlsx──┐
                            ├─▶ importarTudo(buffer, nome, origem) ─▶ cria / atualiza por código
Envio manual (Importar) ────┘            │
                                         ├─ campos rígidos que diferem → mudancas_pendentes
                                         └─ itens do sistema fora da planilha → itens_ausentes
```

- Origem `google` ou `manual`: as mesmas regras valem nas duas.
- Nada é apagado e nenhum campo rígido muda sem o usuário decidir (tela **Sincronização**, sino de notificações).

## Campos rígidos

- Lista em Sincronização → *Campos protegidos* (guardada em `configuracoes`, chave `sync_campos_rigidos`). Padrão: ativo → placa, chassi, contrato; sub-ativo → número de série.
- Planilha diferente do sistema → o valor **não** é gravado; vira uma linha em `mudancas_pendentes` (valor atual × novo).
- Aceitar grava o valor novo (e, para contrato de ativo, cria o contrato se for novo). Rejeitar mantém o atual; a rejeição **não reaparece** enquanto a planilha repetir o mesmo valor.
- Planilha voltou a concordar com o sistema → a pendência some sozinha.
- Valores `null`, vazio e `-` são tratados como iguais (`valoresIguais`, em `shared/domain/sincronizacao.ts`).

## Itens ausentes

- Após importar uma planilha completa, o que está no sistema (não excluído) e **não** aparece na planilha vira `itens_ausentes` (estado `pendente`).
- Decisões: **Manter** (`mantido`, não gera novo aviso), **Lixeira** (exclusão lógica, restaurável) ou voltar para pendente.
- Aba da planilha sem nenhum código é ignorada (evita marcar tudo como ausente por engano). Envio parcial deixa o resto como ausente: marque "Manter".
- Só vale para `/imports/tudo` e para o Google; envios de um tipo só não detectam ausentes.

## Agendador

- `GOOGLE_SYNC_INTERVALO_MINUTOS` no `apps/api/.env`: `0` ou vazio desliga; mínimo 5. Reinicie a API ao mudar.
- A cada minuto o servidor confere a última execução em `sincronizacoes` e roda se passou o intervalo. Só uma sincronização por vez.
- Todas as execuções (sucesso ou erro) ficam em `sincronizacoes`.

## Onde está no código

| Assunto | Arquivo |
|---|---|
| Regras puras (campos, comparação) | `packages/shared/src/domain/sincronizacao.ts` |
| Rigidez e fila de mudanças | `apps/api/src/modules/sincronizacao/rigidez.ts` |
| Itens ausentes | `apps/api/src/modules/sincronizacao/ausentes.ts` |
| Sincronizar, status e agendador | `apps/api/src/modules/sincronizacao/sincronizacao.service.ts` |
| Download do Google (JWT + Drive API) | `apps/api/src/modules/imports/google-sheets.ts` |
| Tela | `apps/web/src/features/sincronizacao/` |
