# HealthData 👷🏻‍♀️🏥

> **Autores:** Beatriz dos Santos, Luiza Takemi Araujo dos Santos, Maria Eduarda Nepomuceno Alves

> **Protótipo:** [Figma](https://www.figma.com/make/OVf3vSbTC3hT2VhhB7o64I/Site-web-profissional?code-node-id=0-6&p=f&t=wmULM0ijjCYQFfTE-0&fullscreen=1)
 | **Gestão:** [Trello](https://trello.com/b/La0yP8ff/healthdata) | **Documentação:** [Documentação acadêmica (Word provisório)](docs/HealthData_Documentacao_Textual.docx)

### Objetivo 
Digitalizar, centralizar e otimizar o monitoramento de saúde ocupacional nas indústrias, garantindo a conformidade legal com a NR-7 e o PCMSO enquanto promove o bem-estar preventivo dos colaboradores.

Na prática, a plataforma atua em duas frentes principais:

* Gestão e conformidade (Administrador e Ambulatório/SST): Substitui controles manuais e planilhas dispersas por dashboards centralizados para acompanhar exames ocupacionais (admissionais, periódicos, demissionais), gerenciar prazos legais e dar suporte à equipe na tomada de decisões preventivas.

* Engajamento e autocuidado (Colaborador): Oferece uma interface acessível para que o trabalhador acompanhe seus próprios indicadores de saúde e participe de programas de incentivo ao bem-estar — estruturados de forma saudável e não competitiva para evitar pressão ou exposição indevida.

### Stack
- Node.js 22 LTS (22.13+), Express 5 e SQLite3: servidor HTTP, API REST e banco local.
- HTML5, CSS3, JavaScript: interfaces dos três perfis, sem framework ou servidor frontend separado.
- Dependências instaladas legadas: body-parser e cors (não chamadas diretamente pelo servidor atual).
- Node.js Crypto: hash scrypt, sessões e códigos de recuperação.
- FileReader e SQLite BLOB: anexos e imagens.
- JavaScript / Buffer: geração de planilhas XLSX (Office Open XML) sem dependência adicional.
- Caixa de e-mails local em SQLite: simulação de envio e recuperação de senha, sem SMTP externo.

### Fluxos
- Administrador: cadastra funcionários e médicos com e-mail e senha inicial, recebe relatórios operacionais e feedbacks encaminhados, envia mensagens e aprova pontos.
- Ambulatório: edita publicações, recebe documentos, exporta e envia relatórios, encaminha feedbacks, solicita pontos por participação em cuidados preventivos.
- Funcionário: consulta perfil, anexos, mensagens, relatório individual e pontos individuais.
- Recompensas: Júnior I–III, Pleno I–III e Sênior I–III; cada subnível corresponde a 100 pontos acumulados, teto 900. Aprovação única por solicitação.
- O sistema é um protótipo local: use exclusivamente dados fictícios. A caixa local não envia e-mails reais e as recompensas não representam vales efetivamente emitidos.

### Documentação

- [Documentação acadêmica do HealthData (Word provisório)](docs/HealthData_Documentacao_Textual.docx): situação-problema, requisitos, MoSCoW, prototipagem, metodologias, diagramas conceituais e evolução funcional (versão textual; as oito figuras originais não estão incluídas).
- [Código-fonte do HealthData](https://github.com/bzsantosd/HealthData): histórico de desenvolvimento, branches e pull requests.
---

## Como executar

Instale Node.js 22 LTS (22.13 ou superior). Na raiz, execute:

```bash
npm install
npm start
```

Acesse http://localhost:3000/login (não utilize Live Server). O mesmo servidor disponibiliza o frontend e a API. O banco padrão `healthdata.local.db` é criado automaticamente por `migracao.js`, que aplica a estrutura, os dados demonstrativos e as migrações em transação. A versão 3 padroniza turnos e status; a versão 4 adiciona e-mails e contas individuais sem sobrescrever as senhas existentes. Os antigos `database.db` e `banco.db` não são necessários. O cadastro legado de teste sem senha permanece em `usuarios_legado`, sem acesso ao sistema. Para migrar uma cópia local antiga, configure `HEALTHDATA_DB` com seu caminho antes de iniciar. Não é necessário copiar `node_modules`: `npm install` instala as dependências.

| Perfil | E-mail inicial | Senha inicial |
| --- | --- | --- |
| Administrador | adm@healthdata.com | 1234 |
| Ambulatório | amb@healthdata.com | 1234 |
| Funcionário | func@healthdata.com | 1234 |

As contas demonstrativas são criadas automaticamente; senhas já alteradas são preservadas. Os demais funcionários de demonstração usam `ana.lima@healthdata.com`, `felipe.alves@healthdata.com` e `lulu@healthdata.com`; médicos usam `sabrina@saude.com`, `andre@saude.com` e `roberto@saude.com` (perfil Ambulatório). A senha inicial dessas contas é `1234`. Se necessário, use a recuperação de senha e consulte http://localhost:3000/caixa-email. A caixa permite filtrar mensagens por categoria, buscar assunto ou destinatário, abrir detalhes, copiar o conteúdo e alternar o tema. Essa caixa é apenas para demonstração local, não um serviço de e-mail real.

Para verificar a sintaxe dos arquivos JavaScript, execute `npm test`. O teste de integração local é `npm run test:integracao`.

## Cadastros

No painel do administrador, abra **Cadastros** ou **Colaboradores** e selecione **Novo funcionário** ou **Novo médico**. Cada opção abre seu próprio modal. A lista de colaboradores reúne ambos os perfis, com filtros por perfil, setor e status; médicos mantêm CRM, especialidade e disponibilidade, sem dados de ASO ou admissão. Informe e-mail único e senha inicial; a ficha e a conta são gravadas na mesma transação. Funcionários acessam o perfil Funcionário; médicos acessam Ambulatório. O ambulatório consulta e edita as fichas, mas não cria contas. E-mail e matrícula vinculados ao login permanecem fixos nesta versão para preservar o histórico; colaboradores podem ser desativados sem exclusão de dados. Contas de demonstração devem ser usadas somente localmente.

## Padronização de colaboradores

- Turnos: Manhã, Tarde e Noite. Na migração, Turno A/B/C correspondem a Manhã/Tarde/Noite; valores desconhecidos passam a Manhã e devem ser conferidos.
- Status: Pendente, Ativo e Desativado. Afastado e Inativo passam a Desativado; valores desconhecidos passam a Pendente. Os estados de ASO, exames, publicações e médicos continuam independentes.
- As opções são validadas na interface, API e SQLite.

O servidor escuta apenas na máquina local. Utilize exclusivamente dados fictícios; não publique este protótipo em produção.
