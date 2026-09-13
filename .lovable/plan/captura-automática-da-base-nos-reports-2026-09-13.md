# Captura automática da base nos reports

## Objetivo
Eliminar o primeiro print manual dos reports sem alterar cálculos, filtros, textos, dados ou integração com Telegram.

## Implementação
- Dar um identificador estável à tabela HTML atual de colaboradores.
- Extrair somente a apresentação da tabela para um componente reutilizável, preservando integralmente colunas, cores, bordas, indicadores, ordenação visual e dados atuais.
- Adicionar uma versão temporária da mesma tabela dentro do fluxo do report, preparada apenas para captura e sem modificar os filtros visíveis da tela.
- Usar os dados já carregados pelo Farol, filtrados pela filial selecionada no report:
  - `1º REPORT`: somente `1º TURNO`.
  - `2º REPORT`: `1º TURNO` seguido de `2º TURNO`, em uma única tabela.
- Capturar diretamente o elemento HTML da tabela com uma biblioteca de captura, expandindo temporariamente sua área para incluir todas as linhas e colunas.
- Preencher automaticamente o primeiro espaço de cada filial com essa imagem e mantê-lo sempre acima do segundo print.
- Manter o segundo espaço com colagem via `Ctrl+V`, substituição e remoção como já funciona.
- Reutilizar a mesclagem vertical e o envio existentes, gerando uma única imagem com a captura automática em cima e o print manual embaixo.
- Exibir um estado breve de preparação e uma mensagem específica caso a captura da tabela falhe.

## Preservação do sistema atual
- Nenhuma mudança em cálculos de aderência ou lançamentos.
- Nenhuma mudança nas bases, textos dos reports, regras de negócio ou filtros globais.
- Nenhuma mudança na tabela de colaboradores visível, além do identificador estável e da reutilização interna de sua apresentação.
- Nenhuma mudança no envio ao Telegram nem nos demais botões.

## Validação
- Conferir que cada filial selecionada recebe automaticamente o primeiro print correto.
- Confirmar `1º REPORT` apenas com `1º TURNO`.
- Confirmar `2º REPORT` com `1º TURNO` antes do `2º TURNO`, sem duplicações.
- Testar tabela com muitas linhas para garantir captura completa sem cortes.
- Testar colagem no segundo campo, prévia da imagem vertical e envio único.
- Validar desktop e celular sem alteração permanente na tela ou nos filtros.
