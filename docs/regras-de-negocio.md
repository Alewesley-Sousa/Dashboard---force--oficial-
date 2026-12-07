# Regras de negócio

Resumo. **Fonte da verdade: `packages/shared/src/domain/`**, com testes em `domain.test.ts` e `regras.test.ts`.

## Pneus

- **Sulco** (mm): abaixo do *crítico* = crítico; abaixo do *atenção* = atenção; senão bom. Padrões: 3 e 5.
- **DOT** (`WWYY`, ex. `2318` = semana 23 de 2018): idade ≥ *atenção* (4 anos) = atenção; ≥ *vencido* (5 anos) = vencido.
- Os limites em vigor vêm de Configurações → Regras; quem classifica recebe os limites por parâmetro.

## Ativos e disponibilidade

- Classes de criticidade: `A`, `B`, `C`, `D`, `ND` (sem classe). Cores e rótulos em `domain/classes.ts`.
- **Disponibilidade** = disponíveis ÷ (disponíveis + indisponíveis). `ND` fica fora do denominador (`domain/disponibilidade.ts`).

## Eventos

- Entram em "vencendo" `evento_vencendo_dias` antes do prazo (padrão 7); evento encerrado é identificado por `eventoEncerrado` (`domain/eventos.ts`).

## Lixeira

- Exclusão lógica. Item "antigo" após `lixeira_antiga_dias` (padrão 30, em `pneu-limites.ts`). Alterar esse valor pede digitar uma frase de confirmação.

## Importação de planilha

- Aceita `.xlsx` e `.csv`; colunas reconhecidas por apelidos (`imports/aliases.ts`).
- **Linha só com o código/ID é ignorada** (e contada em `resumo.ignorados`).
- A importação cria o que é novo e atualiza o que já existe (pelo código); não apaga o que sumiu da planilha.
- **Google Sheets:** o botão "Sincronizar agora" baixa a planilha configurada e passa pela mesma importação (veja [operacao.md](operacao.md)).
- **Campos rígidos:** campos marcados em Sincronização (padrão: placa, chassi e contrato do ativo; número de série do sub-ativo) não mudam sozinhos quando a planilha traz outro valor, no Google e no envio manual. A mudança fica pendente até o usuário aceitar ou rejeitar; uma rejeitada não volta enquanto a planilha repetir o mesmo valor.
- **Itens ausentes:** na sincronização Google e no envio manual de planilha completa (`/imports/tudo`), itens do sistema que não estão mais na planilha são listados para o usuário manter ou enviar para a Lixeira. Nada é excluído automaticamente. Num envio manual parcial (só alguns itens), o resto aparece como ausente: basta marcar "Manter". Abas sem nenhum código são ignoradas.

## Configurações → Regras

Chaves ajustáveis (limites e padrões em `domain/configuracoes.ts`): `sulco_critico_mm`, `sulco_atencao_mm`, `dot_atencao_anos`, `dot_vencido_anos`, `evento_vencendo_dias`, `lixeira_antiga_dias`, `fuso_horario`, `backup_intervalo_horas`, `backup_manter`, `auditoria_retencao_dias`.

## Alertas

- **Alerta próprio**: tipo de item + condições (ex.: "Pneu · sulco < 4 mm **e** sem veículo"). Campos por tipo em `ENTIDADES` (`domain/alertas.ts`), incluindo campos de tabelas relacionadas (ex.: ativo → `pneus_criticos`; pneu → `ativo_classe`). O tipo **Contrato** resume ativos parados, pneus críticos e eventos atrasados.
- **Mensagem própria** com variáveis, ex.: `Veículo {item} tem {pneus_criticos} pneu(s) crítico(s)`. Variável desconhecida é erro de validação (máx. 200 caracteres).
- **Central** (`/alertas`): lista os itens que cada alerta pega. Cada item pode ser:
  - *adiado* por 1, 7 ou 30 dias (volta ao vencer);
  - *tratado* (limpa sozinho quando o item deixa de bater na regra).
  Adiados e tratados saem do sino de notificações.

## Acesso

- Perfis: admin > editor > leitor. Leitor só consulta; editor altera dados; admin gerencia usuários, auditoria, backup e configurações.
- Nunca fica sem administrador ativo: não é possível rebaixar ou desativar o último, nem a própria conta.
- Senha: mínimo 8 caracteres, com maiúscula, minúscula, número e símbolo; a nova precisa ser diferente da atual. O admin não escolhe senha: o sistema gera uma provisória (mostrada uma vez) ao criar o usuário ou quando ele esquece, e a pessoa é obrigada a trocá-la no primeiro acesso.
- 5 falhas de login por usuário+IP (ou 30 por IP) em 15 minutos bloqueiam novas tentativas.
