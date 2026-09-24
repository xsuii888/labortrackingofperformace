# Corrigir a data de inclusão do Head Count

## Objetivo
- Restaurar os dias históricos ocultados.
- Definir a data de inclusão exclusivamente pela primeira vez em que cada colaborador aparece no ABS Head Count.

## Alterações
1. Tratar os colaboradores que já existiam antes da regra como histórico legado, sem limitar os dias anteriores.
2. Criar um registro permanente da primeira aparição de cada matrícula no ABS Head Count.
3. Nas próximas importações, manter a primeira data já registrada, inclusive se a pessoa sair em uma substituição e reaparecer depois.
4. Para uma matrícula nunca vista, gravar o dia da primeira importação no Head Count.
5. Não usar lançamentos, ausências, User Maintenance ou qualquer outra base para definir essa data.

## Validação
- Confirmar que os dias anteriores a 23/09 voltam a mostrar os colaboradores legados.
- Confirmar que uma matrícula nova não aparece antes do dia de sua primeira inclusão.
- Confirmar que substituir o Head Count não reinicia datas já registradas.
- Verificar as visões diária, semanal e mensal sem alterar os demais filtros ou cálculos.

## Detalhes técnicos
- O histórico permanente será identificado pela matrícula normalizada para evitar diferenças de pontuação ou espaços.
- A regra existente de corte por data continuará igual; será corrigida apenas a origem da data de inclusão.
