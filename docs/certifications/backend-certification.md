# Relatório de certificação — Backend StockCore (Feature 03)

| Campo | Valor |
|-------|--------|
| **Projeto** | StockCore — `backend/` |
| **Stack** | NestJS 12, Prisma 6, PostgreSQL, Vitest |
| **Data** | 2026-12-31 |

## Veredito final

**APROVADO**

Persistência real em PostgreSQL, movimentações transacionais com controle de concorrência (`stock_version` + isolamento `Serializable`), suíte automatizada (3 unit + 9 integração) e pipeline `npm run validate` executado com sucesso. JWT/autenticação e integração com o frontend permanecem fora desta etapa, conforme escopo.

---

## Arquitetura implementada

```
backend/src/
  main.ts                    # prefixo /api, Swagger, ValidationPipe, filtro global
  app.module.ts              # ConfigModule, Prisma, módulos de domínio
  prisma/                    # PrismaService global
  domain/inventory.rules.ts  # regras puras (estoque, quantidade)
  common/                    # DTO paginação, BusinessException, AllExceptionsFilter
  modules/
    categories/              # controller, service, repository, DTOs
    products/
    movements/
    dashboard/
    health/
```

**Padrões:** controllers finos, services com regras de negócio, repositories encapsulando Prisma, DTOs com `class-validator`, injeção de dependências Nest.

**Segurança (escopo F03):** API escuta em `HOST=127.0.0.1` por padrão (`.env.example`); sem JWT nesta feature; entidade `User` e seed de responsável dev preparados para F04.

---

## Modelagem do banco (Prisma)

| Entidade | Destaques |
|----------|-----------|
| **User** | UUID, e-mail único, `passwordHash`, `role`, `status`, timestamps |
| **Category** | nome único, descrição |
| **Product** | SKU único, `categoryId`, `quantity`, `minStock`, `unitCost` `Decimal(12,2)`, `status` ACTIVE/INACTIVE, `stockVersion` (concorrência) |
| **StockMovement** | tipo ENTRADA/SAIDA, `balanceBefore`/`balanceAfter`, motivo, `responsibleName`, `performedByUserId` opcional, imutável (somente leitura via API) |

**Migration versionada:** `prisma/migrations/20251231200000_init/migration.sql`

**Seeds:** `prisma/seed.ts` — categorias alinhadas ao frontend, produtos exemplo, usuário `dev@stockcore.local` (senha `Dev@12345` apenas dev/teste), movimentações de estoque inicial auditáveis.

---

## Endpoints disponíveis

Base: `http://127.0.0.1:3000/api` · Swagger: `/api/docs` · Health: `GET /api/health`

### Produtos
- `GET /api/products` — busca, filtros (`categoryId`, `stockSituation`, `status`), paginação, ordenação
- `GET /api/products/:id`
- `POST /api/products` — estoque inicial via movimentação de entrada
- `PATCH /api/products/:id` — sem alterar `quantity`
- `DELETE /api/products/:id` — inativa se houver movimentações; remove se não houver

### Categorias
- `GET /api/categories`
- `GET /api/categories/:id`
- `POST /api/categories`
- `PATCH /api/categories/:id`
- `DELETE /api/categories/:id` — bloqueado se houver produtos

### Movimentações
- `GET /api/movements` — filtros produto, tipo, período, paginação
- `GET /api/movements/:id`
- `POST /api/movements` — transação atômica atualiza estoque + histórico

### Dashboard
- `GET /api/dashboard/summary` — KPIs e séries calculados do banco

---

## Regras de negócio implementadas

| Regra | Implementação |
|-------|----------------|
| SKU único | Validação no service + constraint DB |
| Valores não negativos | DTO + validação service |
| Categoria existente | Lookup antes de criar/editar produto |
| Saldo só via movimentação | `quantity` fixo no PATCH; entrada inicial no POST |
| Produto com histórico | DELETE → `INACTIVE` |
| Saída > estoque | Rejeitada; estoque inalterado |
| Produto inativo | Movimentação bloqueada |
| Histórico imutável | Sem PUT/DELETE em movimentações |
| Transação / rollback | `prisma.$transaction` Serializable |
| Concorrência | `stockVersion` + `updateMany` condicional |

---

## Testes e evidências

### Comandos (em `backend/`)

```bash
npm run lint          # oxlint
npm run build         # nest build
npm run test          # unitários
npm run test:e2e      # integração PostgreSQL
npm run validate      # lint + build + test + test:e2e
```

### Resultados (execução 2026-12-31)

| Suíte | Arquivos | Testes | Resultado |
|-------|----------|--------|-----------|
| Unitários | 1 | 3 | **3/3 aprovados** |
| Integração (e2e) | 1 | 9 | **9/9 aprovados** |
| **Total** | **2** | **12** | **12/0 reprovados** |

Log: `backend/.certification-validate.log`

### Cenários de integração (`test/stockcore.integration.e2e-spec.ts`)

1. Health check + banco up  
2. Cadastro produto + estoque inicial por movimentação  
3. SKU duplicado rejeitado  
4. Entrada/saída atualizam saldo e histórico  
5. Estoque negativo bloqueado  
6. DELETE inativa produto com movimentações  
7. Dashboard consistente com produtos/movimentações  
8. Paginação e busca em produtos  
9. Movimentações simultâneas — uma falha, saldo final correto  

**PostgreSQL de testes:** por padrão **embedded-postgres** na porta `5444` (isolado). Opcional: `E2E_USE_EXTERNAL_DB=1` + `TEST_DATABASE_URL` + `docker compose up postgres_test`.

---

## Infraestrutura local

- **`docker-compose.yml`** (raiz do monorepo): `postgres` (5432) e `postgres_test` (5433)  
- **`.env.example`**: `DATABASE_URL`, `TEST_DATABASE_URL`, `HOST`, `PORT`  

Fluxo recomendado:

```bash
docker compose up -d postgres
cd backend && cp .env.example .env
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

---

## Pendências (próximas features)

1. Autenticação JWT e autorização por perfil (`User` já modelado).  
2. Integração do frontend (`HttpInventoryRepository`).  
3. CORS e política de exposição para ambientes não locais.  
4. Testes e2e HTTP com `E2E_USE_EXTERNAL_DB=1` em CI com Docker.  
5. Rate limiting / hardening público (requisito explícito para produção).  
6. Migração opcional para `prisma.config.ts` (deprecation warning Prisma 7).

---

## Problemas encontrados e corrigidos na implementação

| Item | Correção |
|------|----------|
| Prisma 8 instalado inicialmente | Fixado **Prisma 6.19.2** (fluxo `generate`/`migrate` padrão) |
| E2e sem Docker | **embedded-postgres** com usuário/senha configurados |
| `PrismaClient` lido antes do `DATABASE_URL` de teste | Client lazy em `test/helpers/db.ts` |
| Erros de domínio como 500 | Mapeamento para `BusinessException` (400) no `MovementsService` |
| Boilerplate `AppController` | Removido; módulos de domínio registrados |

---

## Alinhamento com o frontend (F01)

Contratos espelhados: tipos `entrada`/`saida`, campos de produto e movimentação, métricas do dashboard (nomes de API ligeiramente diferentes: `totalActiveProducts`, `movementsInPeriod`). Integração HTTP **não** realizada nesta etapa.