# DHL Launch Beacon

Sistema Farol de Lançamentos DHL

Quero desenvolver um sistema web completo para substituir o Power BI utilizado atualmente pela operação da DHL. O sistema deve manter praticamente a mesma identidade visual do BI existente, porém com mais desempenho, histórico de dados, interatividade e facilidade de uso.

O objetivo é que qualquer colaborador que já utilize o Power BI consiga utilizar o sistema sem treinamento, pois ele deve seguir a mesma lógica de funcionamento.

Objetivo do Sistema

O sistema será responsável por monitorar a aderência dos lançamentos realizados pelos colaboradores durante o expediente.

Os quatro lançamentos obrigatórios são:

ISTART

PAUSA

LUNCH

IEND

Toda a aderência do sistema será baseada nesses quatro lançamentos.

Bases de Dados

O sistema trabalhará com três bases de dados.

1. Head Count

Base contendo todos os colaboradores ativos.

Campos principais:

Matrícula

Usuário LMS

Nome Completo

Gestor

Cargo

Filial

Região

Turno

Status

Essa base representa todos os colaboradores que pertencem à operação.

2. LMS

Essa base será importada diariamente.

Cada linha representa uma atividade realizada por um colaborador.

Exemplo:

Data | Usuário | Detail Level Group

05/08/2026 | JOAO | ISTART

05/08/2026 | JOAO | PAUSA

05/08/2026 | JOAO | LUNCH

05/08/2026 | JOAO | IEND

Existem diversas outras atividades como:

ORGA

PRESHIFT

TREI

ISTOP

CARRE_TIME

Essas atividades não entram na aderência.

O sistema deverá considerar apenas:

ISTART

PAUSA

LUNCH

IEND

Se existir o lançamento daquele tipo, ele será considerado realizado.

Caso não exista, será considerado pendente.

Não existe regra de horário.

Basta existir o lançamento.

Tempo das atividades

Os tempos já vêm calculados pelo LMS.

O sistema apenas deverá exibi-los.

Para:

ISTART

PAUSA

IEND

Utilizar a coluna Total.

Para:

LUNCH

Utilizar a coluna JnPdBrk.

3. ABS PLUS

Essa base será importada diariamente.

Ela informa se o colaborador:

Está presente.

Está ausente.

Motivo da ausência.

Exemplos:

Atestado

Férias

Folga

Licença

Quando o colaborador estiver ausente com justificativa:

Não entra nos cálculos das aderências.

Continua aparecendo na tabela de colaboradores.

Sua linha deverá ficar destacada em azul.

O motivo deverá ser exibido.

Histórico

O sistema deverá armazenar diariamente todas as importações.

Deve ser possível visualizar qualquer data passada.

Exemplos:

05/08/2026

10/07/2026

22/03/2026

Ao selecionar uma data, todo o dashboard deverá mostrar exatamente como estava naquele dia.

Cruzamento das Bases

O sistema deverá cruzar automaticamente:

Head Count

LMS

ABS PLUS

Para identificar:

Quem deveria trabalhar.

Quem estava ausente.

Quem realizou os lançamentos.

Quem deixou de realizar algum lançamento.

O tempo gasto em cada atividade.

Dashboard Principal

A primeira página deverá ser praticamente igual ao Power BI atual.

Ela deverá possuir:

Padronização dos Lançamentos

Gráfico de rosca mostrando:

Percentual realizado.

Percentual pendente.

Considerando toda a operação.

Resumo das Filiais (Aderência)

Criar quatro indicadores separados.

ISTART

PAUSA

LUNCH

IEND

Cada um mostrando sua aderência.

Resumo das Filiais (Tempo Médio)

Mostrar o tempo médio de:

ISTART

PAUSA

LUNCH

IEND

Ranking das Melhores Filiais

Criar um ranking em ordem decrescente.

Importante:

Esse ranking NÃO é baseado em apenas um lançamento.

Ele deverá considerar a aderência geral dos quatro lançamentos:

ISTART

PAUSA

LUNCH

IEND

Realizado x Pendente

Criar três gráficos:

ISTART

LUNCH

IEND

Cada barra representa uma filial.

Cada barra deverá mostrar:

Realizado

Pendente

Com porcentagens dentro das barras.

Segunda Página

Criar uma visão detalhada por colaborador.

Cada linha representa um colaborador.

Colunas:

Filial

Matrícula

Usuário LMS

Nome

Gestor

Cargo

Turno

Depois:

ISTART

Tempo ISTART

PAUSA

Tempo PAUSA

LUNCH

Tempo LUNCH

IEND

Tempo IEND

Quando existir lançamento:

Mostrar célula verde.

Quando não existir:

Mostrar célula vermelha.

Quando o colaborador estiver ausente:

Destacar toda a linha em azul.

Mostrar o motivo da ausência.

Cálculo das Aderências

Os colaboradores ausentes com justificativa NÃO entram nos cálculos.

A aderência será calculada apenas considerando os colaboradores presentes.

Se existir o lançamento:

Contabilizar como realizado.

Se não existir:

Contabilizar como pendente.

Filtros

O sistema deverá possuir um painel lateral igual ao Power BI.

Filtros:

Data

Região

Filial

Turno

Gestor

Todos os gráficos deverão responder imediatamente aos filtros.

Regiões

Nordeste/Centro-Oeste

SSA

REC

FOR

GYN

Sul

POA

JOI

CWB

Sudeste

VIX

RIO

BHZ

São Paulo

SPB

SPG

RAO

LOU

Ao selecionar uma região, apenas as filiais daquela região deverão aparecer.

Interação entre Gráficos

Todos os gráficos deverão ser interativos, exatamente como no Power BI.

Exemplos:

Ao clicar na barra da filial CWB:

Todo o dashboard deverá ser filtrado automaticamente para CWB.

Ao clicar novamente:

O filtro deverá ser removido.

O mesmo comportamento deverá existir para:

Ranking.

Gráficos de realizado x pendente.

Gráfico de rosca.

Indicadores.

Todos deverão funcionar como filtros.

Regra das Filiais

Caso uma filial não possua nenhum lançamento para a data selecionada:

Ela NÃO deverá aparecer:

No ranking.

Nos gráficos.

Nos indicadores.

Não mostrar barras zeradas.

Mostrar apenas filiais que realmente possuem dados.

Importação de Arquivos

Criar uma tela de administração onde seja possível importar:

Head Count

LMS

ABS PLUS

Após a importação, os dados deverão ser processados automaticamente e armazenados no histórico.

Design

O sistema deverá ser praticamente idêntico ao Power BI atual.

Não criar um dashboard genérico.

Quero manter a identidade visual da DHL.

Paleta de cores

Utilizar:

Amarelo DHL (#FFCC00) como cor predominante do fundo.

Vermelho escuro para cabeçalhos.

Branco para cartões.

Preto para textos.

Verde para lançamentos realizados.

Vermelho para pendências.

Azul para colaboradores ausentes.

Layout

Primeira página:

Cabeçalho vermelho.

Logo da DHL no canto superior esquerdo.

Botão de filtros no canto superior direito.

Gráfico de rosca no canto esquerdo superior.

Indicadores de aderência ao lado.

Indicadores de tempo médio abaixo.

Ranking das filiais na lateral esquerda.

Gráficos realizado x pendente ocupando o restante da tela.

Segunda página:

Cabeçalho vermelho.

Título "Farol de Lançamentos por Colaborador".

Grande tabela ocupando praticamente toda a tela.

Tabela

A tabela deverá ser praticamente igual à existente no Power BI.

Cabeçalho vermelho.

Fundo branco.

Hover nas linhas.

Ordenação por qualquer coluna.

Células verdes para realizado.

Células vermelhas para pendente.

Linha inteira azul para colaboradores ausentes.

Responsividade

O sistema deverá funcionar perfeitamente em:

Monitores corporativos.

Notebooks.

Tablets.

Sem perder a organização do dashboard.

Objetivo Final

Não quero um sistema novo com outra identidade visual.

Quero uma evolução do Power BI atual.

O usuário deve abrir o sistema e reconhecer imediatamente o dashboard que já utiliza diariamente, porém com mais velocidade, histórico, filtros inteligentes, armazenamento dos dados, interatividade entre gráficos e melhor experiência de uso.

Utilize as imagens do Power BI fornecidas como referência principal para reproduzir o layout, a disposição dos componentes, a identidade visual e o comportamento da interface o mais fielmente possível.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://labortrackingofperformace.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/173cc2e9-cc08-4c14-8a93-8adc61a7c5ea).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
