# Solicitação e aprovação de acesso

## O que será alterado
- Substituir a aba “Criar acesso” por “Solicitar acesso”, com somente um campo de e-mail e botão de envio.
- Registrar a solicitação como pendente sem pedir senha; impedir solicitações duplicadas e informar o estado atual.
- Adicionar a aba “Aprovações” no ADM, listando solicitações pendentes e permitindo aprovar como leitura, aprovar como administrador ou recusar.
- Ao aprovar, enviar ao solicitante o e-mail para definir a primeira senha.
- Restringir o módulo ADM e suas aprovações a administradores autenticados.
- Garantir que `isaac.silva@dhl.com` e `vinicius.alves@dhl.com` sejam reconhecidos como administradores.

## Detalhes técnicos
- A solicitação usará uma função segura no servidor para criar a conta pendente com senha temporária inacessível e `senha_definida = false`.
- As decisões de aprovação continuarão protegidas pelas regras de administrador do banco; a tela verificará a função administrativa da sessão.
- Após aprovação, o fluxo de recuperação existente será usado para o usuário definir sua senha na tela pública de acesso.
- A validação cobrirá solicitação, visibilidade da aba, aprovação/recusa e bloqueio do ADM para usuários sem permissão.
