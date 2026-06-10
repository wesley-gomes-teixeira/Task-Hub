# TaskHub — Sistema de Controle de Tarefas em Equipe

Aplicação web para gerenciamento de tarefas com board Kanban, desenvolvida como projeto A3.

## Tecnologias

- **Backend:** Node.js + Express + SQLite (`sqlite3`)
- **Frontend:** HTML, CSS e JavaScript puro
- **Auth:** JWT + bcrypt
- **Banco:** SQLite (arquivo `backend/taskflow.db`)
 
## Como rodar

```powershell
cd backend
npm install
node src/server.js
```

Acesse **http://localhost:3001** no navegador. O servidor entrega o frontend e a API juntos.

## Estrutura

```
taskflow/
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   ├── database.js
│   │   ├── middleware/auth.js
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── projects.js
│   │       ├── tasks.js
│   │       └── users.js
│   ├── taskflow.db        ← gerado automaticamente
│   └── package.json
└── frontend/
    ├── index.html         ← Login / Cadastro
    ├── css/style.css
    ├── js/api.js
    └── pages/
        ├── projects.html  ← Lista de projetos
        └── board.html     ← Board Kanban
```

## Perfis de usuário

| Perfil | Permissões |
|---|---|
| **member** | Mover tarefas atribuídas a si, visualizar board |
| **owner** (criador do projeto) | Criar/editar/excluir tarefas, adicionar/remover membros |
| **stakeholder** | Somente leitura (não cria projetos) |

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/register` | Cadastro |
| POST | `/api/auth/login` | Login |
| GET | `/api/projects` | Listar projetos do usuário |
| POST | `/api/projects` | Criar projeto |
| GET | `/api/projects/:id` | Detalhe + membros |
| POST | `/api/projects/:id/members` | Adicionar membro |
| DELETE | `/api/projects/:id/members/:userId` | Remover membro |
| GET | `/api/tasks/project/:id` | Listar tarefas do projeto |
| POST | `/api/tasks/project/:id` | Criar tarefa |
| PATCH | `/api/tasks/:id/status` | Atualizar status |
| PUT | `/api/tasks/:id` | Editar tarefa |
| DELETE | `/api/tasks/:id` | Excluir tarefa |
