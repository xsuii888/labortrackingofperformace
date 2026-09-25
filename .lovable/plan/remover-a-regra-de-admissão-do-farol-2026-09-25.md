# Remover a regra de admissão do Farol

## Objetivo
- Voltar a contabilizar os colaboradores em todas as datas disponíveis, sem considerar data de admissão ou inclusão.

## Alterações
1. Remover o corte por `data_inicio` das linhas diárias, semanais e mensais do Farol.
2. Remover o mesmo corte da comparação de bases.
3. Parar de consultar e preservar a data de início durante importações do ABS Head Count.
4. Manter intactos os demais cálculos, filtros, históricos, importações e reports.

## Validação
- Confirmar que datas anteriores voltam a exibir e contabilizar colaboradores.
- Confirmar as visões diária, semanal e mensal.
- Confirmar que a aplicação continua sem erros.

## Detalhes técnicos
- A coluna existente no banco poderá permanecer sem uso para evitar uma alteração estrutural desnecessária; nenhuma tela ou cálculo utilizará esse valor.
