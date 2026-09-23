# Solicitação de acesso com conta Microsoft

## O que será alterado
- Adicionar na tela de acesso um botão para continuar com a conta Microsoft já conectada no navegador.
- Após a identificação pela Microsoft, usar automaticamente o e-mail da conta para solicitar ou consultar o acesso.
- Se o e-mail já estiver aprovado, liberar o site e lembrar o acesso neste navegador.
- Se estiver pendente, recusado ou ainda não solicitado, mostrar a mensagem correspondente e manter o fluxo atual de aprovação no ADM.
- Preservar como alternativa o campo de e-mail existente e manter o ADM protegido somente pelo PIN.

## Detalhes técnicos
- Habilitar o login Microsoft gerenciado no Lovable Cloud.
- Retornar da Microsoft para a tela pública de acesso e concluir o fluxo somente após a sessão estar disponível.
- Não conceder acesso ao site apenas por autenticar na Microsoft: a aprovação existente continuará obrigatória.
- Validar o retorno, a solicitação automática, o acesso aprovado e a permanência após recarregar.
