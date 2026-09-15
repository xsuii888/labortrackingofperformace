# Visão mensal útil e ausência manual

## Objetivo
- Na visão mensal, considerar somente datas de segunda a sexta-feira.
- Na aba **ABS Ausência** do ADM, incluir um botão que abre o lançamento manual.

## Alterações
1. Filtrar sábados e domingos apenas na composição dos meses, sem alterar as visões diária e semanal.
2. Criar um formulário no painel ABS Ausência com:
   - seleção do colaborador cadastrado no ABS Head Count;
   - escolha da data;
   - campo obrigatório para o motivo;
   - botão para salvar.
3. Ao salvar, usar os dados existentes do colaborador (registro, nome, cargo, gestor, turno e filial) e gravar na base atual de ausências.
4. Evitar duplicidade para o mesmo colaborador e dia: se já houver ausência, atualizar o motivo e os dados em vez de criar outra linha.
5. Atualizar imediatamente os dados exibidos após o lançamento e mostrar confirmação ou erro.

## Validação
- Confirmar que um mês selecionado não envia datas de sábado ou domingo aos cálculos.
- Confirmar busca/seleção do colaborador, preenchimento e gravação da ausência.
- Confirmar atualização de uma ausência já existente no mesmo dia.
- Verificar o ADM e o Farol em tela ampla e celular, sem alterar os demais fluxos.

## Detalhes técnicos
- Reutilizar `abs_head_count` e `abs_ausencia`; nenhuma nova tabela ou regra de cálculo será criada.
- A alteração mensal ficará no recorte de datas, preservando a agregação atual por semana.
- O formulário será exibido somente na aba ABS Ausência do ADM.
