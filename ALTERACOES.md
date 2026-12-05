# HealthData — Registro de alterações

## Evolução funcional
- Autenticação dos três perfis, recuperação por código e validação de acesso na API.
- Edição de publicações e imagens, navegação por notificações e anexos de exames, laudos e atestados.
- Relatórios XLSX do ambulatório para administração, encaminhamento de feedbacks e caixa de e-mails local.
- Recompensas individuais com aprovação administrativa e nove subníveis (Júnior, Pleno e Sênior), sem ranking.
- Execução unificada por `npm start` e documentação da stack.

## Organização e padronização
- Remoção de `node_modules`, `database.db` e `banco.db` da branch de desenvolvimento; dependências instaladas com `npm install`.
- Consolidação da estrutura e dos registros demonstrativos em `migracao.js` (versão 3), com criação automática do SQLite local. Cadastro legado sem senha mantido separadamente; credenciais demonstrativas geradas novamente e dados clínicos adicionais não reproduzidos no código público.
- Turnos: Manhã, Tarde e Noite. Status do colaborador: Pendente, Ativo e Desativado. Seleção nos formulários, filtros, validação da API e restrições no banco. Estados clínicos e de ASO mantidos.
- Migração de valores antigos: A/B/C para Manhã/Tarde/Noite; Afastado/Inativo para Desativado; valores desconhecidos para Manhã/Pendente, sujeitos a conferência.
- Identidade visual, arquitetura e estrutura originais preservadas.

## Verificação
Sintaxe JavaScript conferida. Testes de integração adicionados; execução local com `npm run test:integracao` e revisão visual necessárias antes da apresentação.
