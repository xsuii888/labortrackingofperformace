# Concluir ausência manual e vigência de colaboradores

## Objetivo
- Reconhecer a filial ITJ como parte da região Sul.
- Exibir e contabilizar cada colaborador somente a partir da data em que entrou na base.
- Concluir a validação do lançamento manual de ausência sem alterar os cálculos atuais.

## Alterações
1. Incluir ITJ no agrupamento regional Sul, refletindo filtros, gráficos e reports que usam o mapa regional existente.
2. Adicionar ao ABS Head Count uma data de início de contabilização:
   - colaboradores já existentes continuam com todo o histórico atual;
   - novos colaboradores recebem automaticamente a data da primeira inclusão;
   - novas importações do mesmo registro preservam essa data;
   - a opção de substituir remove quem saiu da planilha, mas não reinicia a data de quem permaneceu.
3. Antes de montar a base diária, semanal ou mensal, excluir o colaborador dos dias anteriores à sua data de início.
4. Manter o colaborador no próprio dia de inclusão e em todos os dias posteriores.
5. Validar o formulário de ausência manual e a atualização imediata da base com acesso ADM válido, quando a sessão disponível permitir.

## Validação
- Confirmar ITJ nos filtros e consolidações da região Sul.
- Simular colaborador incluído no dia 22: ausente no dia 21 e presente a partir do dia 22.
- Confirmar o mesmo comportamento nas visões diária, semanal e mensal.
- Confirmar que reimportar um registro não altera sua data inicial.
- Confirmar compilação e ausência de erros na tela.

## Detalhes técnicos
- A data será persistida no cadastro do ABS Head Count, com valor nulo para os registros anteriores à mudança, preservando o histórico existente.
- O corte ocorrerá antes da composição das linhas do Farol, sem modificar aderência, escalas, ausências, textos ou Telegram.
