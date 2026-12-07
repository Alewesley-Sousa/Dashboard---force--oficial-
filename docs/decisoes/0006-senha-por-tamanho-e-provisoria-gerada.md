# 0006. Senha por tamanho e provisória gerada pelo sistema
Status: aceita
Data: 2026-12-07

## Contexto
Uma primeira versão exigia maiúscula, número e símbolo. A pesquisa (NIST SP 800-63B-4, OWASP) mostrou que regras de composição induzem padrões previsíveis e que o admin digitar a senha dos outros a deixa conhecida por mais de uma pessoa.

## Decisão
- A senha é validada por **tamanho mínimo configurável** (padrão 10), lista de senhas/bases comuns, sequências e repetições, e por não conter o login ou o nome. Sem exigência de composição e sem troca periódica.
- O admin **não escolhe** senha: o sistema gera uma provisória aleatória, mostrada uma vez e válida por tempo limitado; a pessoa a troca no primeiro acesso.

## Consequências
- Senhas mais fortes e mais fáceis de lembrar (frases), com mensagem de erro que ensina isso.
- A senha provisória circula por fora do sistema (ex.: mensagem); recuperação automática por e-mail exigiria um serviço de envio.
- A lista de senhas comuns é pequena e embutida; não substitui checar vazamentos reais.
