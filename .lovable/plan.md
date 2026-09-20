# Acesso ao site por e-mail e ADM por PIN

## O que será alterado
- Proteger o site inteiro com uma única tela de acesso por e-mail, sem senha.
- Manter a opção de solicitar acesso usando somente o e-mail.
- Quando o e-mail estiver aprovado, liberar o site e lembrar a liberação neste navegador, sem pedir novamente.
- Manter solicitações pendentes e recusadas com mensagens claras, sem criar senha ou enviar e-mail para definição de senha.
- Voltar a proteger o ADM exclusivamente pelo PIN informado, separado do acesso por e-mail.
- Manter a aba “Aprovações” dentro do ADM, agora com apenas “Aprovar acesso” ou “Recusar”; aprovação libera o site, não concede função de administrador.
- Preservar todos os painéis, cálculos, filtros, importações e reports existentes.

## Detalhes técnicos
- Criar uma lista própria de solicitações por e-mail, sem perfil de usuário e sem vínculo obrigatório com conta ou senha.
- Migrar as solicitações e aprovações atuais para essa lista para não perder registros existentes.
- Validar o e-mail aprovado no servidor antes de salvar a liberação local do navegador.
- Guardar o PIN apenas como segredo seguro do projeto; após validá-lo no servidor, emitir uma sessão administrativa temporária, sem expor o PIN no navegador.
- Adaptar as operações protegidas do ADM, incluindo aprovações e ausência manual, para reconhecer a sessão do PIN.
- Validar os fluxos completos: solicitar e-mail, aprovar pelo ADM, entrar no site, recarregar sem nova solicitação e bloquear o ADM sem PIN.
