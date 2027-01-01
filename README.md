# StockCore

Sistema de gestão de estoque com interface web, API autenticada e persistência em PostgreSQL.

O StockCore cobre o ciclo operacional de um estoque: cadastro de produtos e categorias, entradas e saídas, indicadores no dashboard e controle de acesso por perfil. O saldo oficial vive no banco; a interface consome a API e não altera quantidade por conta própria.

## Funcionalidades

- **Dashboard** — produtos ativos, valor do estoque, itens com estoque baixo ou esgotado, movimentações do mês, gráficos, alertas e movimentações recentes
- **Produtos** — cadastro, edição, busca, filtros, paginação, detalhes e exclusão (inativa o produto quando já houver movimentações)
- **Categorias** — criação, edição e exclusão a partir da tela de produtos
- **Movimentações** — entradas e saídas com histórico, motivo e responsável autenticado
- **Autenticação** — login com JWT, refresh em cookie HttpOnly e logout
- **Permissões** — perfis `ADMIN`, `OPERATOR` e `VIEWER`
- **Regras de estoque** — quantidade positiva, bloqueio de saída acima do saldo e controle de concorrência nas movimentações

## Stack

| Camada | Tecnologias |
|--------|-------------|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form, Zod, Recharts |
| Backend | NestJS 12, Prisma 6, JWT, Passport, Swagger, Helmet, Throttler |
| Banco | PostgreSQL 16 |
| Testes | Vitest, Playwright |

## Arquitetura

```text
Navegador (Next.js :3001)
  AuthProvider          access token em memória
  TanStack Query        cache das telas
  rewrite /api/*        encaminha para o backend
        │
        ▼
API NestJS (:3000)      prefixo /api
  JWT + RBAC
  produtos, categorias, movimentações, dashboard, health
        │
        ▼
PostgreSQL              única fonte de verdade do estoque
```

O frontend roda na porta `3001` e reescreve `/api/*` para `BACKEND_URL`. A API escuta em `127.0.0.1:3000` por padrão.

## Pré-requisitos

- Node.js 20 ou superior
- npm
- Docker e Docker Compose, ou um PostgreSQL 16 acessível

## Como executar

### 1. Subir o PostgreSQL

Na raiz do repositório:

```bash
docker compose up -d postgres
```

Isso cria o banco `stockcore` na porta `5432`, com usuário `stockcore` e senha `stockcore_dev`.

O serviço `postgres_test` (porta `5433`) é opcional e serve para testes com banco externo.

### 2. Configurar e iniciar o backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

A API fica em [http://127.0.0.1:3000/api](http://127.0.0.1:3000/api). A documentação Swagger fica em [http://127.0.0.1:3000/api/docs](http://127.0.0.1:3000/api/docs).

Antes de usar em qualquer ambiente compartilhado, troque `JWT_ACCESS_SECRET` no `.env`.

### 3. Configurar e iniciar o frontend

Em outro terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

A aplicação fica em [http://127.0.0.1:3001](http://127.0.0.1:3001).

## Variáveis de ambiente

### Backend (`backend/.env`)

| Variável | Exemplo | Função |
|----------|---------|--------|
| `DATABASE_URL` | `postgresql://stockcore:stockcore_dev@127.0.0.1:5432/stockcore?schema=public` | Conexão com o PostgreSQL |
| `TEST_DATABASE_URL` | `postgresql://stockcore:stockcore_test@127.0.0.1:5433/stockcore_test?schema=public` | Banco de testes, quando usado |
| `HOST` | `127.0.0.1` | Interface de escuta da API |
| `PORT` | `3000` | Porta da API |
| `CORS_ORIGIN` | `http://127.0.0.1:3001,http://localhost:3001` | Origens permitidas |
| `JWT_ACCESS_SECRET` | `change-me-to-a-long-random-secret` | Assinatura do access token |
| `JWT_ACCESS_TTL_SECONDS` | `900` | Validade do access token |
| `REFRESH_TOKEN_TTL_DAYS` | `7` | Validade do refresh token |
| `COOKIE_SECURE` | `false` | Cookie seguro em HTTPS |

### Frontend (`frontend/.env.local`)

| Variável | Exemplo | Função |
|----------|---------|--------|
| `NEXT_PUBLIC_API_URL` | `/api` | Base das chamadas HTTP no navegador |
| `BACKEND_URL` | `http://127.0.0.1:3000` | Destino do rewrite `/api/*` |

## Usuários de desenvolvimento

O seed cria três contas locais. Use-as apenas em desenvolvimento.

| Perfil | E-mail | Senha padrão |
|--------|--------|--------------|
| Administrador | `admin@stockcore.local` | `Admin@12345` |
| Operador | `operator@stockcore.local` | `Operator@12345` |
| Visualizador | `viewer@stockcore.local` | `Viewer@12345` |

As senhas podem ser sobrescritas com `SEED_ADMIN_PASSWORD`, `SEED_OPERATOR_PASSWORD` e `SEED_VIEWER_PASSWORD`. Em produção, o seed de usuários só roda com `SEED_DEV_USERS=true`.

O seed também cria categorias e um catálogo inicial (notebook, mouse, café, água e detergente), com estoque registrado por movimentação de entrada.

## Permissões

| Ação | ADMIN | OPERATOR | VIEWER |
|------|:-----:|:--------:|:------:|
| Ver dashboard, produtos, categorias e movimentações | sim | sim | sim |
| Criar e editar produtos e categorias | sim | — | — |
| Registrar entradas e saídas | sim | sim | — |

A API aplica essas regras mesmo quando a ação é chamada fora da interface.

## Regras de estoque

- O saldo só muda por movimentação de entrada ou saída.
- A quantidade da movimentação precisa ser maior que zero.
- Uma saída acima do saldo disponível é rejeitada.
- Produto com quantidade `0` aparece como esgotado; quantidade até o estoque mínimo aparece como baixo.
- Movimentações concorrentes usam transação `Serializable` e `stock_version` para manter o saldo consistente.
- O responsável da movimentação vem do usuário autenticado.

## API

Prefixo: `/api`. Rotas privadas exigem `Authorization: Bearer <access_token>`.

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/auth/login` | Autentica e devolve o access token |
| `POST` | `/api/auth/refresh` | Renova a sessão pelo cookie `stockcore_rt` |
| `POST` | `/api/auth/logout` | Encerra a sessão |
| `GET` | `/api/auth/me` | Usuário autenticado |
| `GET` | `/api/health` | Saúde da API e do banco |
| `GET` | `/api/dashboard/summary` | Indicadores do dashboard |
| `GET` `POST` | `/api/products` | Lista e cria produtos |
| `GET` `PATCH` `DELETE` | `/api/products/:id` | Consulta, atualiza e exclui produto (inativa se houver movimentações) |
| `GET` `POST` | `/api/categories` | Lista e cria categorias |
| `GET` `PATCH` `DELETE` | `/api/categories/:id` | Consulta, atualiza e remove categoria |
| `GET` `POST` | `/api/movements` | Lista e registra movimentações |
| `GET` | `/api/movements/:id` | Consulta uma movimentação |

Health check público:

```bash
curl http://127.0.0.1:3000/api/health
```

Resposta esperada com o banco disponível:

```json
{ "status": "ok", "database": "up" }
```

## Testes

### Backend

```bash
cd backend
npm test
npm run test:e2e
npm run validate
```

Os testes e2e sobem um PostgreSQL embarcado por padrão. Para usar o container de teste:

```bash
docker compose up -d postgres_test
E2E_USE_EXTERNAL_DB=1 npm run test:e2e
```

### Frontend

```bash
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

O Playwright sobe API e frontend em portas isoladas (`3010` e `3011`) com PostgreSQL embarcado.

## Estrutura do repositório

```text
StockCore/
├── backend/                 API NestJS + Prisma
│   ├── prisma/              schema, migrations e seed
│   ├── src/auth/            login, JWT, cookies e RBAC
│   ├── src/modules/         produtos, categorias, movimentações, dashboard, health
│   └── src/domain/          regras de estoque
├── frontend/                aplicação Next.js
│   ├── src/app/             rotas (login, dashboard, produtos, movimentações)
│   ├── src/components/      UI e componentes de estoque
│   ├── src/services/        clientes HTTP
│   └── e2e/                 testes Playwright
├── docs/certifications/     relatórios de certificação
├── docker-compose.yml       PostgreSQL de desenvolvimento e de teste
└── README.md
```

## Scripts úteis

| Local | Comando | Função |
|-------|---------|--------|
| `backend/` | `npm run start:dev` | API em modo watch |
| `backend/` | `npm run prisma:migrate` | Migrations em desenvolvimento |
| `backend/` | `npm run prisma:seed` | Dados iniciais |
| `backend/` | `npm run validate` | Lint, build e testes |
| `frontend/` | `npm run dev` | Interface na porta 3001 |
| `frontend/` | `npm run validate` | Lint, typecheck, testes e build |

## Documentação adicional

Os relatórios em [`docs/certifications/`](docs/certifications/) registram a validação de frontend, backend, autenticação, integração full stack e o fechamento do sistema.
