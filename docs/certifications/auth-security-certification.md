# Relatório de certificação — Autenticação e segurança (Feature 04)

| Campo | Valor |
|-------|--------|
| **Projeto** | StockCore — `backend/` + `frontend/` |
| **Data** | 2026-12-31 |

## Veredito final

**APROVADO**

JWT com refresh rotacionado, RBAC nos três perfis, API privada por padrão, sessão no frontend sem tokens em `localStorage`, testes automatizados executados com sucesso em `npm run validate` (backend e frontend).

**Ressalva de escopo:** módulos de produtos, dashboard e movimentações no frontend continuam no repositório local / mock conforme Feature 04 — apenas a autenticação integra com a API real.

---

## Arquitetura de autenticação

```
backend/src/auth/
  auth.module.ts          # JwtModule, guards globais (JWT + permissões)
  auth.controller.ts      # login, refresh, logout, me
  auth.service.ts           # credenciais, sessões, rotação de refresh
  auth.tokens.ts            # refresh aleatório + hash SHA-256 no banco
  auth-cookies.ts           # cookie HttpOnly stockcore_rt (path /api/auth)
  permissions.ts            # matriz RBAC centralizada
  guards/                   # JwtAuthGuard, PermissionsGuard, OriginGuard
  strategies/jwt.strategy.ts

prisma/
  AuthSession               # refresh_token_hash, expires_at, revoked_at
  UserRole + VIEWER
```

- **Access token:** JWT assíncrono (`JWT_ACCESS_SECRET`, TTL configurável).
- **Refresh token:** valor opaco no cookie; apenas hash persistido em `auth_sessions`.
- **Rotação:** refresh revoga a linha anterior e cria nova sessão na mesma transação.
- **Senhas:** `bcryptjs` (custo 10 nos testes, 12 nos seeds de dev).
- **Usuários inativos:** bloqueados no login, no `validate` do JWT e no refresh.

---

## Fluxo de sessão (frontend)

1. `POST /api/auth/login` com `credentials: include` → access token **somente em memória** + cookie refresh.
2. `AuthProvider` chama `POST /api/auth/refresh` na carga para restaurar sessão.
3. Renovação proativa antes do TTL do access token (mutex em `refreshAccessToken` evita corridas).
4. `401` dispara refresh; falha redireciona para `/login`.
5. Logout: `POST /api/auth/logout`, limpa cookie e memória.
6. Rewrite Next `/api/*` → backend (`BACKEND_URL`) para same-origin e cookies.

---

## Matriz de permissões

| Permissão | ADMIN | OPERATOR | VIEWER |
|-----------|:-----:|:--------:|:------:|
| Dashboard (leitura) | ✓ | ✓ | ✓ |
| Produtos (leitura) | ✓ | ✓ | ✓ |
| Produtos (escrita) | ✓ | — | — |
| Categorias (leitura) | ✓ | ✓ | ✓ |
| Categorias (escrita) | ✓ | — | — |
| Movimentações (leitura) | ✓ | ✓ | ✓ |
| Movimentações (escrita) | ✓ | ✓ | — |

Implementação: decorator `@RequirePermissions` + `PermissionsGuard` global; sem checagens duplicadas nos serviços para RBAC.

---

## Medidas de segurança

| Medida | Implementação |
|--------|----------------|
| Helmet | `main.ts` |
| CORS | Origens em `CORS_ORIGIN`, `credentials: true` |
| Rate limit login | `@Throttle` 10/min no `POST /auth/login` |
| CSRF (refresh/logout) | `OriginGuard` valida `Origin`/`Referer` |
| Enumeração de usuários | Mensagem única: "Credenciais inválidas." |
| Movimentações | `responsibleName` e `performedByUserId` do JWT; DTO sem responsável |
| Logs / respostas | Sem `passwordHash`, refresh ou access token no body |
| Health | `@Public()` — único endpoint de negócio sem JWT |

---

## Endpoints protegidos

| Rota | Autenticação | Permissão |
|------|--------------|-----------|
| `GET /api/health` | Pública | — |
| `POST /api/auth/login` | Pública | throttle |
| `POST /api/auth/refresh` | Pública | cookie + Origin |
| `POST /api/auth/logout` | Pública | cookie + Origin |
| `GET /api/auth/me` | JWT | — |
| `/api/products/*` | JWT | read/write conforme método |
| `/api/categories/*` | JWT | read/write conforme método |
| `/api/movements/*` | JWT | read/write conforme método |
| `GET /api/dashboard/summary` | JWT | `dashboard:read` |

---

## Seeds de desenvolvimento

| E-mail | Perfil | Senha padrão (env) |
|--------|--------|---------------------|
| `admin@stockcore.local` | ADMIN | `SEED_ADMIN_PASSWORD` |
| `operator@stockcore.local` | OPERATOR | `SEED_OPERATOR_PASSWORD` |
| `viewer@stockcore.local` | VIEWER | `SEED_VIEWER_PASSWORD` |

Em `NODE_ENV=production`, usuários de seed são **ignorados** salvo `SEED_DEV_USERS=true`.

---

## Cenários de testes e evidências

### Backend (`backend/.certification-validate.log`)

```bash
cd backend && npm run validate
```

| Suíte | Arquivos | Testes | Resultado |
|-------|----------|--------|-----------|
| Unitários | 3 | 8 | **8/8** |
| Integração e2e | 2 | 21 | **21/21** |
| **Total** | **5** | **29** | **29/0** |

Cobertura inclui: login válido/inválido/inativo, JWT ausente/inválido, refresh e rotação, reutilização de refresh revogado, logout, RBAC (admin/operador/visualizador), responsável em movimentações, rate limit no login, regressão Feature 03 com JWT.

### Frontend (`frontend/.certification-validate.log`)

```bash
cd frontend && npm run validate
```

| Suíte | Testes | Resultado |
|-------|--------|-----------|
| Vitest (unit) | 31 | **31/31** |
| Lint + typecheck + build | — | **OK** |

---

## Vulnerabilidades tratadas nesta etapa

- API aberta sem JWT (corrigido — guards globais).
- Responsável fictício em movimentações (removido do DTO; identidade do token).
- Refresh token em armazenamento legível no cliente (cookie HttpOnly + hash no servidor).
- Reuso de refresh após rotação (sessão anterior revogada).
- Brute force no login (throttling dedicado).

---

## Pendências

- Integração completa frontend ↔ API para produtos, categorias, dashboard e movimentações (Feature posterior).
- Cadastro público, recuperação de senha e gestão administrativa de usuários.
- Hardening adicional em produção: `COOKIE_SECURE=true`, segredos fortes, `SEED_DEV_USERS` desligado.
- E2E de navegador (login UI) não executado nesta certificação.

---

## Comandos de validação

```bash
# Backend
cd backend && npm run validate

# Frontend
cd frontend && npm run validate

# Migrations (dev)
cd backend && npx prisma migrate deploy && npm run prisma:seed
```