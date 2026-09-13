# Reports por região e filial

## Objetivo
Permitir que os reports sejam preparados em lote por região, criando dois espaços de print para cada filial disponível na seleção.

## Interface
- Ao abrir `1º REPORT` ou `2º REPORT`, mostrar checkboxes para `NONECO`, `SUDESTE`, `SP` e `SUL`.
- Listar somente filiais existentes na base do dia selecionado.
- Ao marcar uma região, abrir uma seção identificada para cada filial dessa região, com dois espaços independentes de print.
- Manter a ordem das filiais e dos dois prints, com prévia individual da imagem mesclada e opção de substituir/remover cada print.
- Mostrar o texto calculado correspondente dentro de cada seção.

## Envio
- Manter um único botão de envio, habilitado assim que ao menos uma filial tiver seus dois prints e texto prontos.
- Não exigir que as outras filiais selecionadas estejam concluídas para liberar o envio.
- Ao acionar o botão, enviar somente as filiais que estiverem completas, cada uma com sua imagem e respectiva legenda, usando a função segura já existente.
- Exibir progresso e informar sucesso ou falha sem expor credenciais.

## Validação
- Conferir que `NONECO` cria quatro filiais disponíveis e oito espaços quando todas constarem na base.
- Conferir seleção combinada de regiões, substituição de prints, prévias e envio.
- Validar em desktop e celular, sem rolagem lateral e sem alterar os cálculos atuais.
