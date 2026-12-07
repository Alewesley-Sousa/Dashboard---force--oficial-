# Ligar a sincronização com o Google Sheets

Faz a tela **Importar** ganhar o botão "Sincronizar agora" e, se quiser, sincronizar sozinho de tempos em tempos. Como o sistema trata as divergências: [explicacao/sincronizacao.md](../explicacao/sincronizacao.md).

## Passo a passo

1. No Google Cloud, crie um projeto e ative a **Google Drive API**.
2. Crie uma **conta de serviço** e baixe a chave JSON. Guarde o arquivo **fora do repositório** (nomes com `service-account` já são ignorados pelo Git, mas não conte com isso).
3. Compartilhe a planilha, como *leitor*, com o e-mail da conta (`client_email` do JSON).
4. Copie `apps/api/.env.example` para `apps/api/.env` e preencha `GOOGLE_SHEET_ID` e `GOOGLE_SERVICE_ACCOUNT_FILE` (ou `GOOGLE_SERVICE_ACCOUNT_JSON`, útil em servidores).
5. Reinicie a API. Em **Importar** deve aparecer "Sincronizar agora".

## Sincronização automática

Defina `GOOGLE_SYNC_INTERVALO_MINUTOS` no `.env` (mínimo 5; `0` ou vazio desliga) e reinicie a API. O que sumiu da planilha e as mudanças em campos protegidos aparecem na tela **Sincronização** e no sino de notificações.

Variáveis: [referencia/variaveis-de-ambiente.md](../referencia/variaveis-de-ambiente.md).

## Se não funcionar

| Sintoma | Causa provável |
|---|---|
| Botão "Sincronizar agora" não aparece | `GOOGLE_SHEET_ID` ou a credencial não estão definidos; reinicie a API |
| Erro de permissão ao sincronizar | A planilha não foi compartilhada com o `client_email` da conta |
| `no such table: itens_ausentes` | Migração pendente: `pnpm db:migrate` |
