# Restaurar dados dos dias anteriores

## Objetivo
- Corrigir a data de início que ficou aplicada a todo o Head Count e escondeu o histórico anterior a 23/09.

## Alterações
1. Identificar os colaboradores atuais que já possuem lançamentos anteriores a 23/09 por meio do vínculo Registro → User Maintenance → Report Summary.
2. Restaurar a participação histórica desses colaboradores sem remover a regra de vigência para novas inclusões.
3. Ajustar a migração da regra de vigência para que cadastros já existentes sejam tratados como históricos em novas instalações.

## Validação
- Confirmar que dias anteriores a 23/09 voltam a exibir colaboradores e lançamentos.
- Confirmar que colaboradores realmente novos continuam sem aparecer antes de sua data de inclusão.
- Verificar a visão diária, semanal e mensal sem alterar os demais filtros ou cálculos.
