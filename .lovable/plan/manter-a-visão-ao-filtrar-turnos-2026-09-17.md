# Manter a visão ao filtrar turnos

## Objetivo
- Impedir que a seleção de turno leve a visão semanal ou mensal de volta ao diário.

## Alterações
1. Identificar e corrigir o ponto onde o seletor de período é remontado ou perde seu estado ao atualizar filtros.
2. Preservar a visão ativa e o recorte de datas ao marcar ou desmarcar turnos.
3. Manter inalteradas as regras e combinações atuais dos demais filtros.
4. Remover os botões `1º Report` e `2º Report` da tela do Farol.
5. Criar uma aba `Reports` no ADM e colocar nela os mesmos botões e todo o fluxo atual de geração e envio.

## Validação
- Selecionar um turno na visão semanal e confirmar que ela permanece semanal.
- Selecionar um turno na visão mensal e confirmar que ela permanece mensal.
- Confirmar que os reports abrem e funcionam somente no ADM.
- Confirmar compilação e ausência de erros na tela.
