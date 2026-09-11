# Reports do Farol para Telegram

## Objetivo
Adicionar ao Farol uma área para gerar o 1º ou 2º report da filial selecionada, colar dois prints, conferir a composição vertical e enviar imagem com o texto calculado pelo sistema ao grupo do Telegram.

## Interface
- Adicionar uma área de reports no Farol diário, sem alterar os gráficos, filtros ou cálculos atuais.
- Exigir uma única filial selecionada e usar o dia atualmente selecionado.
- Disponibilizar os botões `1º REPORT` e `2º REPORT`:
  - 1º report: somente Primeiro Turno.
  - 2º report: Primeiro Turno seguido do Segundo Turno.
- Exibir o texto final antes do envio, mantendo títulos, atividades, detalhes e observação no formato solicitado.
- Criar dois espaços independentes para colar/substituir prints via `Ctrl+V`.
- Mesclar os prints no navegador em uma imagem vertical, preservando proporção, conteúdo, ordem e centralização.
- Mostrar a prévia final e habilitar o envio somente quando filial, texto e dois prints estiverem prontos.

## Reutilização das regras existentes
- Extrair o formatador do report para um utilitário compartilhado.
- Calcular cada atividade com `calcAderencia`, usando as mesmas linhas já produzidas por `useFarolData`, inclusive escalas, ausências, cargos, vínculo de usuários e normalização de turnos.
- Não criar consultas, regras de aderência ou interpretação de imagem paralelas.
- Representar ausência de base do turno sem inventar percentual.

## Envio seguro
- Criar uma função executada no servidor que receba apenas a imagem mesclada e a legenda final.
- Validar tipo, tamanho, filial/turnos e limite de legenda antes do envio.
- Enviar `sendPhoto` ao Telegram pelo conector seguro já vinculado, mantendo credenciais exclusivamente no servidor.
- Configurar o identificador do grupo como segredo do projeto e nunca expô-lo na interface ou nos registros.
- Retornar apenas sucesso ou mensagem segura de falha ao navegador.

## Validação
- Verificar geração do 1º e 2º reports com uma filial e dia selecionados.
- Verificar colagem, substituição, composição e prévia com imagens de larguras diferentes.
- Verificar estados bloqueados e mensagens de erro.
- Confirmar funcionamento em desktop e celular, ausência de rolagem lateral e compilação sem erros.
