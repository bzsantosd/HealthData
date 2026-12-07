# HealthData: Monitoramento de saúde ocupacional

**Beatriz dos Santos · Luiza Takemi Araujo dos Santos · Maria Eduarda Nepomuceno Alves**

Projeto do 4º termo do curso de Desenvolvimento de Sistemas — Limeira/SP, 2026.

Versão textual da documentação acadêmica. As oito figuras originais estão no documento Word completo.

## 1 SITUAÇÃO-PROBLEMA

Nas indústrias, a gestão da saúde ocupacional enfrenta desafios como o absenteísmo, o acompanhamento ineficiente de exames periódicos e a baixa adesão a programas de prevenção. Informações referentes a alergias, comorbidades, necessidades específicas de pessoas com deficiência (PCDs) e colaboradores de faixas etárias mais vulneráveis podem ficar dispersas em cadastros burocráticos ou desconectadas da rede credenciada do convênio.

Além disso, programas de incentivo baseados em rankings competitivos podem gerar desmotivação ou constrangimento. O HealthData propõe uma plataforma web centralizada para organizar essas informações, consultar exames, acompanhar alertas e incentivar o cuidado preventivo por meio de recompensas individuais, sem exposição pública de resultados.

### 1.1 Desafio

Integrar e organizar os dados de saúde dos funcionários em um ambiente com controle de acesso.

Exibir alertas sobre exames pendentes e situações que exigem acompanhamento.

Substituir a competição por incentivos individuais, como vales, descontos e cartões-presente, previstos como possibilidades de evolução do programa de recompensas.

O sistema possui três perfis de acesso: administrador, ambulatório e funcionário. Cada perfil tem responsabilidades distintas, permitindo que o fluxo de informações acompanhe a rotina de gestão, atendimento e autocuidado.

Administrador — Gerencia cadastros, recebe relatórios e aprova as recompensas.

Ambulatório — Acompanha exames e documentos, gerencia publicações e encaminha informações.

Funcionário — Consulta seus dados, envia documentos e acompanha mensagens e pontos.

## 2 REQUISITOS FUNCIONAIS (RF)

Os requisitos funcionais definem as operações que o HealthData deve oferecer para atender às necessidades de seus usuários. O Quadro 1 registra os requisitos estabelecidos no planejamento do projeto.

**Quadro 1 – Requisitos funcionais**

| ID | Nome do Requisito | Descrição |
| --- | --- | --- |
| RF-01 | Gestão de Perfil de Saúde | O sistema deve permitir visualizar o perfil de saúde do colaborador, contendo gênero, idade, condição de PCD, status de doador e registro de alergias/comorbidades. |
| RF-02 | Registro e Exibição de Checkups | O sistema deve listar os exames e checkups concluídos pelo funcionário, exibindo a data de realização e o status do resultado (ex: Normal, Alterado). |
| RF-03 | Alertas e Resultados Críticos | O sistema deve emitir e exibir notificações de resultados de consultas e exames urgentes ou críticos (ex: Exame de Colesterol Alterado). |
| RF-04 | Agendamento e Acompanhamento de Consultas | O sistema deve permitir o reagendamento, solicitação e acompanhamento do status de agendamento de consultas médicas. |
| RF-05 | Indicações de Convênio Médico | O sistema deve listar os médicos clínicos e especialistas credenciados pelo convênio, juntamente com os links para acesso às clínicas. |
| RF-06 | Feed de Notícias e Workshops | O sistema deve exibir um carrossel dinâmico de notícias, metas de saúde mensais, convites para workshops e campanhas de incentivo (ex: doação de sangue). |
| RF-07 | Gamificação e Programa de Recompensas | O sistema deve permitir o acompanhamento do progresso de metas de saúde e a liberação/resgate de prêmios e recompensas sem a necessidade de ranking público. |
| RF-08 | Autenticação e Controle de Usuários | O sistema deve permitir o login do usuário exibindo suas informações de identificação (Nome e Registro Acadêmico/Funcional - RA/Matrícula). |

*Fonte: Arquivo pessoal das autoras (2026).*

## 3 REQUISITOS NÃO FUNCIONAIS (RNF)

Os requisitos não funcionais estabelecem critérios de qualidade do sistema, como usabilidade, privacidade, compatibilidade, disponibilidade e desempenho. O Quadro 2 apresenta as metas definidas para a solução.

**Quadro 2 – Requisitos não funcionais**

| ID | Categoria | Descrição |
| --- | --- | --- |
| RNF-01 | Usabilidade / Interface | O sistema deve oferecer alternância de temas de interface entre modo Claro (Light) e escuro (Dark). |
| RNF-02 | Segurança e Privacidade (LGPD) | Os dados de saúde do colaborador (alergias, comorbidades e exames) devem ser criptografados e visíveis apenas conforme as diretrizes de privacidade de dados sensíveis da LGPD. |
| RNF-03 | Compatibilidade | A interface do dashboard deve ser responsiva, permitindo visualização adequada em diferentes resoluções e dispositivos (desktops e tablets). |
| RNF-04 | Disponibilidade | O sistema deve estar disponível para acesso 24/7 com uma taxa de uptime de no mínimo 99,5%. |
| RNF-05 | Desempenho | As notificações críticas e atualizações de checkups devem carregar na tela em um tempo máximo de resposta de até 2 segundos. |

*Fonte: Arquivo pessoal das autoras (2026).*

Esses requisitos são metas de qualidade. A criptografia dos dados clínicos, a disponibilidade de 99,5% e o tempo máximo de resposta de dois segundos exigem validações específicas antes de serem considerados atendidos.

## 4 PRIORIZAÇÃO MoSCoW

A técnica MoSCoW organiza as prioridades em Must Have (essencial), Should Have (importante), Could Have (desejável) e Won’t Have (fora do escopo atual). O Quadro 3 mantém as prioridades estabelecidas no planejamento, independentemente das funcionalidades incorporadas durante o desenvolvimento.

**Quadro 3 – Priorização de requisitos e funcionalidades**

| Categoria | ID | Requisito / Funcionalidade | Justificativa |
| --- | --- | --- | --- |
| Must Have (Tenho que ter) | RF-01 | Gestão do Perfil de Saúde (alergias, comorbidades, PCD) | Essencial para o propósito do aplicativo de mapear a saúde básica do funcionário. |
| Must Have (Tenho que ter) | RF-02 | Registro e Exibição de Checkups e Exames | Funcionalidade crítica para monitorar se o colaborador realizou os exames solicitados. |
| Must Have (Tenho que ter) | RF-03 | Alertas e Notificações de Resultados Críticos | Vital para sinalizar alterações graves nos exames e permitir intervenção rápida. |
| Must Have (Tenho que ter) | RF-08 | Autenticação, Login e Controle de Acesso | Necessário para garantir o acesso individualizado e a segurança dos dados. |
| Must Have (Tenho que ter) | RNF-02 | Segurança de Dados e Conformidade com a LGPD | Indispensável devido ao tratamento de dados médicos e sensíveis. |
| Should Have (Deveria ter) | RF-04 | Agendamento, Reagendamento e Status de Consultas | Importante para facilitar a rotina do usuário, mas o sistema opera sem a automação do agendamento. |
| Should Have (Deveria ter) | RF-05 | Lista e Indicações do Convênio Médico | Agiliza o acesso aos especialistas recomendados, agregando alto valor ao usuário. |
| Should Have (Deveria ter) | RNF-01 | Alternância de Tema (Modo Escuro / Claro) | Melhora a acessibilidade e a experiência do usuário na interface. |
| Could Have (Poderia ter) | RF-06 | Carrossel de Notícias, Metas e Workshops | Agrega valor ao engajamento em saúde preventiva, mas não interfere no monitoramento direto. |
| Could Have (Poderia ter) | RF-07 | Gamificação e Programa de Recompensas | Funciona como um excelente incentivo extra para adesão dos funcionários, porém opcional. |
| Won't Have (Não terei por enquanto) | — | Integração direta via API com laboratórios para laudos completos | Ficará para fases futuras; na versão atual, o foco é o registro/status do resultado. |
| Won't Have (Não terei por enquanto) | — | Chat / Telemedicina ao vivo pela plataforma | Ficará para atualizações posteriores, direcionando o usuário no momento apenas para as clínicas externas. |

*Fonte: Arquivo pessoal das autoras (2026).*

## 5 PROTOTIPAGEM

Baixa fidelidade (wireframes): rascunhos estruturais que permitem definir a navegação e a disposição dos elementos antes de detalhar o aspecto visual.

Média fidelidade (mockups): representações estáticas que incorporam a identidade visual, as cores, a tipografia e a organização dos componentes.

Alta fidelidade (protótipos): modelos interativos que simulam os principais fluxos de uso e permitem avaliar a experiência antes da implementação.

As Figuras 1 e 2 ilustram o painel de saúde ocupacional nos temas claro e escuro. Os protótipos orientaram a organização das áreas de navegação, indicadores e publicações preventivas, preservando uma identidade visual comum entre os acessos.

**Figura 1 – Painel de saúde ocupacional – tema claro** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026).*

**Figura 2 – Painel de saúde ocupacional – tema escuro** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026).*

## 6 METODOLOGIAS ÁGEIS

O desenvolvimento foi organizado em ciclos curtos de trabalho, com divisão de atividades e acompanhamento das entregas. Essa abordagem favorece a identificação de pendências, a revisão das funcionalidades e a incorporação de ajustes durante a implementação.

### 6.1 Kanban

O Kanban permite visualizar o fluxo de atividades em um quadro de cartões. O HealthData utiliza o Trello para organizar tarefas de documentação, levantamento de requisitos, prototipagem e desenvolvimento. A Figura 3 registra a distribuição das atividades entre as etapas do trabalho.

**Figura 3 – Quadro de acompanhamento do projeto no Trello** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026), registro do Trello.*

Acesso ao quadro: Trello do projeto

### 6.2 README e versionamento (Git)

O Git é utilizado para controlar as alterações no código-fonte, e o GitHub centraliza o repositório remoto. Cada commit registra um conjunto de modificações com uma mensagem descritiva. O histórico permite identificar as entregas, comparar estados do sistema e recuperar versões anteriores quando necessário.

A branch main reúne a referência principal do projeto. Novas funcionalidades e correções são desenvolvidas em branches separadas, como feat/healthdata-demonstracao, permitindo a revisão de mudanças por pull requests antes de sua integração. O fluxo de versionamento facilita a colaboração e reduz o risco de alterações conflitantes.

O README concentra a descrição do projeto, a autoria, os links de apoio, a stack e as instruções de instalação e execução. A Figura 4 apresenta um registro do README durante o desenvolvimento. As instruções atuais utilizam npm install para instalar as dependências e npm start para iniciar o servidor e a interface web.

**Figura 4 – Registro do README no GitHub** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026), registro do GitHub.*

Repositório: github.com/bzsantosd/HealthData

## 7 DIAGRAMAS

Os diagramas registram decisões de planejamento e facilitam a comunicação entre as integrantes do projeto. As Figuras 5 a 8 apresentam a modelagem conceitual original; algumas entidades e fluxos correspondem a funcionalidades planejadas, não necessariamente ao esquema físico ou à implementação integral do protótipo.

### 7.1 Diagrama de casos de uso

O diagrama de casos de uso representa a interação entre os atores Funcionário, Administrador e Empresa e as funcionalidades previstas. A Figura 5 reúne ações de autenticação, acompanhamento de saúde, classificação de risco, emissão de alertas e relatórios. Na implementação, os acessos operacionais são organizados em administrador, ambulatório e funcionário.

**Figura 5 – Modelagem de casos de uso** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026).*

### 7.2 Diagrama de classes

O diagrama de classes UML apresenta entidades, atributos, operações e relacionamentos previstos para o sistema, incluindo empresa, administrador, funcionário, autenticação, medições, questionários, alertas e relatórios. A Figura 6 documenta essa modelagem conceitual, que serviu de referência para a organização das responsabilidades.

**Figura 6 – Diagrama de classes UML** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026).*

### 7.3 Diagrama de sequência

O diagrama de sequência representa a ordem de interação entre os atores e os componentes do sistema, desde a validação da sessão até o registro de medições e a classificação de risco. A Figura 7 identifica os caminhos previstos para resultados normais, críticos e fluxos de exceção. Trata-se do fluxo planejado, não de uma comprovação de automação clínica na versão atual.

**Figura 7 – Diagrama de sequência UML** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026).*

### 7.4 Diagrama de banco de dados

O modelo relacional original apresenta empresas, setores, usuários, funcionários, administradores, medições, questionários, alertas e relatórios, com chaves primárias, chaves estrangeiras e cardinalidades (Figura 8). Na versão implementada, o SQLite organiza contas, colaboradores, médicos, exames, publicações, documentos, relatórios, mensagens e recompensas. A migração inicializa o banco local e preserva a evolução de sua estrutura.

**Figura 8 – Modelo conceitual do banco de dados** — imagem no documento Word.

*Fonte: Arquivo pessoal das autoras (2026).*

## 8 EVOLUÇÃO FUNCIONAL

A implementação organiza os requisitos em fluxos que conectam os três perfis do HealthData. A seguir, são descritos os principais recursos presentes no protótipo e sua finalidade na rotina de saúde ocupacional.

Autenticação e controle de acesso — O login identifica o perfil do usuário e a API valida suas permissões. A recuperação de senha utiliza código temporário enviado à caixa de e-mails local.

Publicações e documentos — O ambulatório gerencia publicações e imagens. O funcionário acompanha avisos e envia exames, laudos ou atestados; o ambulatório consulta e valida os documentos recebidos.

Relatórios e comunicação — O ambulatório exporta relatórios em XLSX e encaminha informações à administração. O administrador envia confirmações e feedbacks. A caixa de e-mails local organiza mensagens por categoria, permite buscar assunto ou destinatário, consultar o conteúdo completo, copiá-lo e alternar entre os temas claro e escuro.

Recompensas individuais — O ambulatório solicita pontos por participação preventiva, o administrador aprova a solicitação e o funcionário acompanha o saldo no perfil. A progressão contém nove subníveis (Júnior I–III, Pleno I–III e Sênior I–III), com tetos cumulativos de 100 a 900 pontos, sem ranking público.

Execução e persistência — O projeto utiliza HTML5, CSS3 e JavaScript no frontend, Node.js e Express na API e SQLite no armazenamento local. A inicialização ocorre por npm start, com criação da base por migrações. O README concentra as instruções técnicas.

Cadastro administrativo — O administrador registra funcionários e médicos com e-mail único e senha inicial protegida por hash. A ficha e a conta são criadas na mesma transação. O funcionário utiliza o perfil Funcionário; o médico, Ambulatório.

Padronização da interface — Os cadastros utilizam dois modais independentes. A listagem administrativa reúne funcionários e médicos, com busca, filtros e identificação de perfil. Os turnos dos funcionários são Manhã, Tarde e Noite; os status são Pendente, Ativo e Desativado.

O ambiente é um protótipo local para demonstração com dados fictícios. A caixa de e-mails simula a comunicação, sem SMTP externo. As recompensas representam pontos demonstrativos e não a emissão efetiva de vales ou outros benefícios. Integrações externas e validações de segurança e desempenho permanecem como etapas de evolução.

## 9 CONCLUSÃO

O HealthData reúne recursos de gestão de saúde ocupacional em uma plataforma web de execução local. A separação dos três perfis, o cadastro vinculado às contas, o acompanhamento de exames e a comunicação entre os usuários oferecem uma base para reduzir a dispersão das informações e facilitar a rotina administrativa e do ambulatório.

O projeto também valoriza a participação preventiva por meio de recompensas individuais, evitando a exposição de colaboradores em rankings públicos. A evolução futura deve contemplar validações de segurança, acessibilidade e desempenho, além de avaliar a integração com redes credenciadas. Dessa forma, o protótipo demonstra a proposta de centralização e cuidado preventivo sem apresentar como comprovados resultados que ainda dependem de testes e implantação.

## REFERÊNCIAS

BRASIL. Decreto-Lei nº 5.452, de 1º de maio de 1943. Aprova a Consolidação das Leis do Trabalho. Diário Oficial da União, 9 ago. 1943. Disponível em: https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm. Acesso em: 7 dez. 2026.

BRASIL. Ministério do Trabalho e Emprego. Norma Regulamentadora nº 7 (NR-7) – Programa de Controle Médico de Saúde Ocupacional (PCMSO). Brasília: MTE.

KROENKE, David M.; AUER, David J. Processamento de Banco de Dados: Fundamentos, Projeto e Implementação. 13. ed. Rio de Janeiro: LTC.

SILVA, A. R.; SOUZA, L. M. Gamificação e Incentivos sem Competição na Saúde Ocupacional: Uma Abordagem Humanizada nas Indústrias. Revista Brasileira de Medicina do Trabalho, v. 19, n. 2, p. 145-152.

W3C (World Wide Web Consortium). Web Content Accessibility Guidelines (WCAG) 2.1. Recomendação W3C. Disponível em: https://www.w3.org/TR/WCAG21/.
