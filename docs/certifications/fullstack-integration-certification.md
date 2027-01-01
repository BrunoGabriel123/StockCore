# Relatório de certificação — Integração full stack (Feature 05)

| Campo | Valor |
|-------|--------|
| **Projeto** | StockCore — `frontend/` + `backend/` + PostgreSQL |
| **Escopo** | Substituição de mocks por API real nas três páginas principais |
| **Data** | 2026-12-31 |
| **Ambiente de evidência** | Next.js 16.5.3 (porta E2E 3011), NestJS 12 (porta E2E 3010), PostgreSQL embarcado isolado (porta 5466 / 5444) |

## Veredito final

**APROVADO COM RESSALVAS**

O StockCore opera de ponta a ponta sem dados mockados em runtime: cadastro, indicadores, movimentações, permissões e persistência em PostgreSQL foram exercitados contra a API real. Lint, typecheck, testes automatizados e build de frontend e backend passaram.

As ressalvas referem-se a lacunas de evidência — não a falhas funcionais observadas:

1. O cenário 12 (reinício de processos com o **mesmo** banco durável) não foi executado: o harness Playwright usa PostgreSQL embarcado efêmero.
2. Concorrência de movimentações (cenário 13) foi comprovada na API (`Serializable` + `stock_version`), não com dois navegadores simultâneos.
3. SKU duplicado na UI de produtos não tem caso Playwright dedicado (coberto por integração da API e pelo cliente HTTP).

---

## Resumo executivo

A Feature 05 consolida a comunicação frontend ↔ backend e remove a persistência de negócio em `localStorage`. Dashboard, Produtos e Movimentações consomem exclusivamente endpoints NestJS. O saldo de estoque é calculado e confirmado pelo backend; o frontend não envia identidade de responsável e não aplica atualização otimista de quantidade.

Sessão: access token apenas em memória, refresh em cookie HttpOnly `stockcore_rt`, renovação automática e limpeza de cache TanStack Query no logout.

---

## Arquitetura da integração

```
Browser (Next.js :3001 / E2E :3011)
  AuthProvider          access token em memória
  QueryProvider         TanStack Query v5
  lib/api/client.ts     fetch + credentials + refresh mutex + timeout 20s
  services/*            auth, products, categories, movements, dashboard
        │
        │  NEXT_PUBLIC_API_URL (default /api)
        │  rewrite /api/* → BACKEND_URL
        ▼
NestJS (:3000 / E2E :3010)  prefixo /api  Swagger /api/docs
  JWT + PermissionsGuard + OriginGuard
  Products / Categories / Movements / Dashboard / Auth / Health
        │
        ▼
PostgreSQL (Prisma 6) — única fonte de verdade do estoque
```

**Camada HTTP**

| Recurso | Implementação |
|---------|----------------|
| URL da API | `NEXT_PUBLIC_API_URL` (fallback `/api`) + `BACKEND_URL` no rewrite |
| Serviços por domínio | `src/services/{auth,products,categories,movements,dashboard}` |
| Contratos tipados | `src/lib/api/contracts.ts` + mappers |
| Erros HTTP | `ApiError` centralizado, mensagens em português |
| Sessão | Bearer em memória; cookie refresh; `onUnauthorized` |
| Refresh | mutex `refreshPromise`; timer no `AuthProvider` |
| Indisponibilidade | status `0` / `NETWORK` → “Servidor indisponível…” |
| Cache / invalidação | query keys + `useInvalidateInventory` após mutações |
| Cancelamento | `AbortSignal` do TanStack Query nas listagens |
| Deduplicação | TanStack Query (mesma query key em voo) |
| Timeout | `AbortSignal.timeout(20_000)` no cliente |

Regras de saldo, SKU único, estoque inicial transacional e responsável autenticado permanecem exclusivas do backend.

---

## Endpoints integrados por página

Base: `/api` · autenticação Bearer nas rotas privadas.

### Login / sessão

| Método | Endpoint | Uso |
|--------|----------|-----|
| POST | `/auth/login` | Entrada |
| POST | `/auth/refresh` | Restaurar / renovar sessão |
| POST | `/auth/logout` | Encerrar sessão |
| GET | `/auth/me` | Identidade após refresh |

### Dashboard (`/`)

| Método | Endpoint | Indicador |
|--------|----------|-----------|
| GET | `/dashboard/summary` | Produtos ativos, valor do estoque, baixo/esgotado, movimentações do período, gráfico entradas/saídas, distribuição por categoria, últimas movimentações, alertas críticos |

### Produtos (`/produtos`)

| Método | Endpoint | Uso |
|--------|----------|-----|
| GET | `/products` | Lista com busca, filtros, paginação e ordenação no servidor |
| GET | `/products/:id` | Detalhe |
| POST | `/products` | Cadastro (estoque inicial via movimentação de entrada) |
| PATCH | `/products/:id` | Edição (sem alterar saldo) |
| DELETE | `/products/:id` | Inativação (histórico preservado) |
| GET/POST/PATCH/DELETE | `/categories` | Modal de categorias |

### Movimentações (`/movimentacoes`)

| Método | Endpoint | Uso |
|--------|----------|-----|
| GET | `/movements` | Histórico paginado (produto, tipo, período) |
| GET | `/movements/:id` | Detalhe (saldos, responsável, motivo, data/hora) |
| POST | `/movements` | Entrada/saída; responsável derivado do JWT |

---

## Dados mockados removidos

Removidos do **runtime**:

- `services/inventory/*` e repositório `localStorage`
- `inventory-provider` / `use-inventory`
- seed fictício `data/seed.ts`
- indicadores, produtos e movimentações estáticos
- fallbacks silenciosos para dados fictícios

`localStorage` permanece apenas para preferências de UI (`tema`, estado da sidebar).

Fixtures e testes (`vitest.setup.ts`, mocks de `fetch`) continuam restritos à suíte automatizada.

O PostgreSQL é a única fonte de verdade de produtos, categorias, movimentações e indicadores.

---

## Regras de negócio validadas

| Regra | Onde | Resultado |
|-------|------|-----------|
| SKU único (case-insensitive no backend) | API integração | OK |
| Campos obrigatórios / valores negativos | Zod no frontend + ValidationPipe | OK |
| ADMIN acesso completo | Playwright + API RBAC | OK |
| OPERATOR consulta + movimentações; sem cadastro de produto | Playwright + API | OK |
| VIEWER somente leitura | Playwright + API | OK |
| Saldo não editável no formulário de produto | UI `readOnly` + PATCH sem quantity | OK |
| Estoque inicial via movimentação transacional | API: 1 movimento, `balanceAfter` = quantidade | OK |
| Inativação preserva histórico | API DELETE → `INACTIVE` | OK |
| Quantidade inválida bloqueada | Zod + regras de domínio no backend | OK |
| Saída > saldo | Playwright + API; estoque inalterado | OK |
| Sem edição/exclusão de movimentações | API só GET/POST; UI sem ações de mutate | OK |
| Responsável não enviado pelo frontend | DTO de criação sem `responsibleName`; JWT no backend | OK |
| Saldo confirmado pelo servidor | UI exibe `balanceBefore → balanceAfter` | OK |
| Sem update otimista de saldo | Mutações invalidam queries; sem `onMutate` de quantidade | OK |
| Logout limpa cache e sessão | Playwright: `/login` após Sair; `/` redireciona | OK |

---

## Cenários de testes executados

### Cenários integrados obrigatórios (Feature 05 §8)

| # | Cenário | Esperado | Obtido | Evidência |
|---|---------|----------|--------|-----------|
| 1 | Cadastrar produto com estoque inicial | Persistido e visível | OK | Playwright `fluxo de cadastro…`; API `cadastra produto e registra estoque inicial` |
| 2 | Persistência no PostgreSQL | Linha em `Product` + `StockMovement` | OK | Prisma `findMany` na suíte Vitest e2e |
| 3 | Página Produtos | Nome/SKU na listagem | OK | Playwright: `Produto cadastrado com sucesso.` + nome visível |
| 4 | Indicadores do Dashboard | KPIs da API | OK | Playwright: “Produtos ativos” / “Valor do estoque”; API `dashboard consistente` |
| 5 | Entrada de estoque | Histórico + toast | OK | Playwright: “Entrada e2e” |
| 6 | Saldo e histórico após entrada | 10 → 15 | OK | Playwright saldo posterior na saída (15 → 12) |
| 7 | Saída de estoque | Histórico + toast | OK | Playwright: “Saída e2e” |
| 8 | Saldos anterior e posterior | 15 → 12 | OK | Playwright `15 → 12` |
| 9 | Saída superior ao saldo | Mensagem clara; sem persistir | OK | Playwright `/estoque disponível/i` |
| 10 | Nenhuma alteração indevida | Histórico intacto após falha | OK | Playwright reload ainda mostra entrada e saída e2e |
| 11 | Recarregar a aplicação | Dados permanecem | OK | `page.reload()` no Playwright |
| 12 | Reiniciar frontend e backend | Integridade no mesmo banco | **Não testado** (banco E2E efêmero) | Harness recria PG a cada execução |
| 13 | Movimentações simultâneas | Uma suceso, uma falha, saldo = 2 | OK (API) | Vitest `movimentações simultâneas não deixam estoque inconsistente` |
| 14 | Três perfis | ADMIN/OPERATOR/VIEWER | OK | Playwright VIEWER/OPERATOR/ADMIN + API RBAC |

### Qualidade técnica

| Item | Frontend | Backend |
|------|----------|---------|
| Lint | ESLint OK | oxlint OK |
| Typecheck | `tsc --noEmit` OK | incluso no oxlint type-aware + `nest build` |
| Testes unitários | **32** aprovados | **8** aprovados |
| Testes E2E / integração | Playwright **5** aprovados | Vitest **21** aprovados |
| Build | `next build` OK | `nest build` OK |

---

## Resultados esperados e obtidos

### Playwright (`frontend/e2e/fullstack.spec.ts`)

| Teste | Esperado | Obtido |
|-------|----------|--------|
| rejeita credenciais inválidas | Mensagem “E-mail ou senha incorretos.”; senha fora da URL | Passou |
| fluxo de cadastro, indicadores e movimentações | CRUD + KPIs + entrada/saída + saldo + recusa de excesso + reload | Passou |
| VIEWER não vê ações de escrita | Sem “Novo produto” / “Nova movimentação” | Passou |
| OPERATOR registra movimentação e não cadastra produto | Sem “Novo produto”; com “Nova movimentação” | Passou |
| logout limpa a sessão | `/login` e `/` redireciona | Passou |

**5 passed (32.3s)** — Chromium, stack isolada.

### Vitest frontend

32 testes (cliente HTTP, mappers, schemas, permissões, regras de domínio, queries auxiliares, navegação).

### Vitest backend

8 unitários + 21 integração (health, SKU, estoque inicial, entrada/saída, saldo negativo, inativação, dashboard, paginação, concorrência, login/refresh/logout, RBAC, rate limit).

---

## Evidências de persistência no PostgreSQL

- Migrations versionadas aplicadas no harness: `20251231200000_init`, `20251231210000_auth_sessions`.
- Integração Vitest conecta em `127.0.0.1:5444` (`stockcore_test`) e lê `product` / `stockMovement` após POST.
- Playwright sobe PostgreSQL embarcado (`scripts/playwright-api.ts`), executa `prisma migrate deploy` + `db seed` e aponta o Nest compilado (`dist/main.js`) para esse banco.
- Após `page.reload()`, “Entrada e2e” e “Saída e2e” continuam visíveis — leitura novamente da API/PostgreSQL, não de estado de tela.

---

## Evidências de consistência entre módulos

- Mutações de produto, categoria e movimentação chamam `useInvalidateInventory()`, invalidando `dashboard`, `products`, `movements` e `categories`.
- Estoque inicial 10 + entrada 5 + saída 3 → UI `15 → 12`, alinhado à regra do backend.
- Dashboard `GET /dashboard/summary` agrega os mesmos registros (teste de integração `dashboard consistente com produtos e movimentações`).
- Não há `onMutate` alterando quantidade localmente.

---

## Problemas identificados e corrigidos

| Problema | Correção |
|----------|----------|
| Login virava GET nativo (`/login?email=&password=`) antes da hidratação | Botão desabilitado até hidratar; `preventDefault`; Playwright espera `form[data-hydrated=true]` |
| Next.js 16 `cacheComponents` descartava `page.tsx` do dashboard | `export const instant = false` + wrappers server das três páginas e do login |
| HMR/dev bloqueado para `127.0.0.1` | `allowedDevOrigins` + `next dev -H 127.0.0.1` no E2E |
| Rewrite `/api` apontava para a porta 3000 do desenvolvedor | E2E usa `NEXT_PUBLIC_API_URL=http://127.0.0.1:3010/api` e `BACKEND_URL` isolado |
| Colisão de `.next` com `next dev` do usuário | `distDir: .next-e2e` quando `PLAYWRIGHT=1` |
| `getByLabel('Senha')` acertava o botão “Mostrar senha” | Locator `#password` |
| `selectOption({ label: RegExp })` inválido; `<option>` “hidden” | Seleção pelo `value` da option filtrada |
| Nest via `tsx` sem metadata de `ConfigService` no JWT | E2E executa `node dist/main.js` |
| Diretórios `.pg-playwright-*` e porta 5466 órfãos | PID único no data dir; gitignore; shutdown com log de erro |

---

## Pendências técnicas

- Helper client-side `queryProducts` permanece para tipos/testes; a listagem de produção pagina no servidor.
- Aviso Prisma 7 (`package.json#prisma` deprecated) — fora do escopo desta feature.
- Cenário 12 (reinício de processos contra PostgreSQL durável) sem automação.
- Concorrência não exercitada com dois browsers Playwright.
- Tema claro/escuro e breakpoints não fazem parte desta suíte E2E (permanecem preferência local).
- Não foi feito deploy, conforme limite da feature.

---

## Quantidade de testes

| Origem | Aprovados | Reprovados | Não testados |
|--------|-----------|------------|--------------|
| Frontend unit (Vitest) | 32 | 0 | — |
| Frontend E2E (Playwright) | 5 | 0 | — |
| Backend unit (Vitest) | 8 | 0 | — |
| Backend integração (Vitest + PG) | 21 | 0 | — |
| **Total automatizado** | **66** | **0** | — |
| Cenário 12 (restart durável) | — | — | 1 |
| SKU duplicado na UI Playwright | — | — | 1 |
| Concorrência em dois navegadores | — | — | 1 (coberto na API) |

---

## Veredito

**APROVADO COM RESSALVAS**

O produto está funcional de ponta a ponta, sem mocks de negócio em runtime, com PostgreSQL como fonte de verdade, RBAC nos três perfis e qualidade (lint, typecheck, testes, build) verde em frontend e backend. As ressalvas são exclusivamente de cobertura de evidência dos cenários 12, SKU duplicado na UI e concorrência em dois browsers — não de regressões ou dados fictícios.
