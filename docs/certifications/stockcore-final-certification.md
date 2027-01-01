# Relatório final de certificação — StockCore (Feature 06)

| Campo | Valor |
|-------|--------|
| **Projeto** | StockCore — `frontend/` + `backend/` + PostgreSQL |
| **Data** | 2027-01-01 |
| **Commit certificado** | `fccbaee` (`fix: resolve inventory concurrency and race condition issues in stock movements`); código de aplicação em `6990d70` |
| **Ambiente** | Local. Next.js 16.5.3 em `127.0.0.1:3001`, NestJS em `127.0.0.1:3002`, PostgreSQL embarcado em `127.0.0.1:5432` |
| **Bases** | `stockcore` (dados pré-existentes, preservados), `stockcore_f06_seed` (seed de indicadores), `stockcore_f06` (API isolada), `stockcore_f06_ui` (cenário de referência na interface) |

## Veredito final

**APROVADO COM RESSALVAS**

O StockCore opera de ponta a ponta com persistência real em PostgreSQL, autenticação JWT, RBAC e regras de estoque consistentes entre interface, API e banco. Os cenários obrigatórios de dashboard, produtos, movimentações, concorrência, cenário de referência, segurança e permissões foram reexecutados nesta rodada e aprovados. Não há pendência P0 ou P1.

As ressalvas são débitos P2/P3 e uma limitação de injeção de falha no meio da transação, documentados abaixo. Não impedem o avanço para a **Feature 07 — Docker, CI/CD, documentação e deploy**, desde que permaneçam visíveis no backlog técnico.

O sistema está **tecnicamente preparado** para a Feature 07.

---

## Resumo executivo

### Objetivo

Certificar o StockCore de ponta a ponta após as Features 01 a 05, com evidência atual de funcionamento, segurança, consistência de estoque e qualidade técnica, sem implementar funcionalidades novas.

### Ambiente utilizado

- macOS local. Docker indisponível; PostgreSQL embarcado em `.pg-dev`, porta 5432.
- Backend de certificação na porta 3002.
- Backend auxiliar na porta 3004 apontando para `stockcore_f06_seed` (somente leitura de indicadores).
- Backend de TTL curto na porta 3003 para expiração do access token.
- Frontend de certificação na porta 3001 com rewrite `/api` para o backend 3002.
- Playwright oficial em portas 3010/3011 com PostgreSQL embarcado efêmero.
- Testes e2e do backend em PostgreSQL embarcado na porta 5444 / banco `stockcore_test`.

A base `stockcore` permaneceu com 5 produtos, 4 movimentações e 1 usuário antes e depois da certificação.

### Escopo validado

Dashboard, produtos, categorias, movimentações, autenticação, RBAC, persistência, concorrência, cenário integrado de referência, interface, lint, typecheck, testes, build, cobertura e auditoria de dependências.

### Situação geral

Funcionamento principal validado. Indicadores do dashboard coincidem com a API e com consultas independentes ao PostgreSQL. O saldo só muda por movimentação. Duas saídas simultâneas de 8 unidades sobre saldo 10 resultaram em uma aprovação, uma rejeição e saldo final 2, em cinco execuções. O cenário de referência (custo R$ 50,00, estoque 20) fechou em saldo zero e produto esgotado, inclusive após recarregar a aplicação e reiniciar frontend e backend.

Nenhuma correção de código foi necessária nesta rodada: não houve falha P0/P1 reproduzida.

---

## Diagnóstico inicial

| Item | Resultado |
|------|-----------|
| Estrutura | Monorepo com `frontend/` (Next.js App Router, TanStack Query) e `backend/` (NestJS + Prisma). |
| Certificações anteriores | `frontend`, `backend`, `auth-security`, `fullstack-integration` e o relatório Feature 06 anterior foram lidos e **não** usados como prova de funcionamento atual. |
| Ambiente | `.env` local do backend presente. Docker indisponível; PostgreSQL embarcado utilizado. |
| Migrations | `20251231200000_init` e `20251231210000_auth_sessions` aplicadas nas bases isoladas desta rodada. |
| Seeds | `stockcore_f06_seed` contém o catálogo de desenvolvimento. `stockcore_f06` e `stockcore_f06_ui` ficaram só com usuários e a categoria `Certificação`. |
| Contratos | Frontend consome `/api/dashboard/summary`, `/api/products`, `/api/categories`, `/api/movements` e `/api/auth/*`. |
| Mocks em runtime | Ausentes. `localStorage` guarda apenas tema e estado da sidebar. Fixtures e helpers de consulta em memória existem só em testes / código morto de Feature 01. |
| Console / logs | Backend de certificação subiu sem erro de aplicação. O overlay de hidratação no navegador do IDE coincide com atributos `data-cursor-ref` injetados pela ferramenta; o Playwright autenticou sem esse overlay. |

---

## Matriz de certificação

Legenda de status: **APROVADO**, **REPROVADO**, **NÃO TESTADO**.

### Infraestrutura e dashboard

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| A01 | Infra | Health + PostgreSQL | `status=ok`, `database=up` | HTTP 200, database up | `GET /api/health` em 3002 | APROVADO |
| D00 | Dashboard | Base sem produtos | Indicadores zerados | API 0 / 0; UI `0` e `R$ 0,00` | API D00 + `f06-dashboard-vazio.png` | APROVADO |
| D01 | Dashboard | Total de produtos ativos (seed) | 5 | API 5, SQL 5 | `stockcore_f06_seed` | APROVADO |
| D02 | Dashboard | Valor financeiro do estoque (seed) | R$ 53.300,50 | API `53300.5`, SQL `53300.5` | Consulta independente + `/dashboard/summary` | APROVADO |
| D03 | Dashboard | Produtos com estoque baixo (seed) | 1 (Mouse, 3 ≤ 10) | 1 | API + SQL | APROVADO |
| D04 | Dashboard | Produtos esgotados (seed) | 1 (Água, 0) | 1 | API + SQL | APROVADO |
| D05 | Dashboard | Movimentações no mês | Contagem do mês corrente | 4 em 2027-01, igual ao SQL | API `movementsInPeriod=4` | APROVADO |
| D06 | Dashboard | Gráfico de entradas e saídas | Série do mês corrente | 31 dias; seed com entradas 71 no dia 01; cenário UI acompanhou as movimentações do dia | API + UI | APROVADO |
| D07 | Dashboard | Distribuição por categoria (seed) | Eletrônicos 2, Alimentos 2, Limpeza 1 | Igual na API e no SQL; pizza renderizada na UI | `stockcore_f06_seed` + `f06-pie-chart.png` | APROVADO |
| D08 | Dashboard | Últimas movimentações (seed) | 4 registros de seed | `recent=4` | API | APROVADO |
| D09 | Dashboard | Alertas críticos (seed) | Água esgotada e Mouse baixo | Mesmos dois alertas | API | APROVADO |
| D10 | Dashboard | Atualização após mutação | KPIs acompanham o saldo | UI passou de R$ 1.000,00 → 1.500,00 → 200,00 → 0,00 | Cenário de referência na UI | APROVADO |
| D11 | Dashboard | Produto inativo fora dos KPIs | Totais de estoque ignoram inativos | `totalActiveProducts=0` após inativar a referência da API | API D11 | APROVADO |
| D12 | Dashboard | Precisão monetária | Duas casas, sem resíduo binário | Seed `53300.5`; referência `1000`, `1500`, `200`, `0` | API + UI `formatCurrency` | APROVADO |
| D13 | Dashboard | Ausência de valores fictícios | Números vindos da API | UI igual à API; sem fixture em runtime | Código + UI | APROVADO |
| D14 | Dashboard | Filtro de período na UI | Quando existir | A UI não expõe filtro; o backend usa o mês corrente | Código `DashboardService` | APROVADO |

### Produtos

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| P01 | Produtos | Cadastro com estoque inicial | Qty 20, entrada persistida | UI e API criaram o produto e a entrada `Estoque inicial` | UI REF-UI-F06 + API I01 | APROVADO |
| P02 | Produtos | Edição persistida | Nome atualizado, saldo intacto | API `Produto Referência Editado`; UI `Produto Referência UI Editado` | API P02 + SQL UI | APROVADO |
| P03 | Produtos | Inativação | Status INACTIVE | DELETE retornou INACTIVE | API P03 | APROVADO |
| P04 | Produtos | Pesquisa por nome/SKU | Encontra o SKU | API `REF-F06-001`; UI `REF-UI-F06` | API P04 + UI | APROVADO |
| P05 | Produtos | Filtros categoria e situação | Listagem filtrável | Filtros presentes; `status=ALL` lista inativos | API P05 + UI | APROVADO |
| P06 | Produtos | Paginação | `limit=1` devolve 1 item | `len=1` | API P06 | APROVADO |
| P07 | Produtos | Ordenação | `sortBy=sku` | HTTP 200 | API P07 | APROVADO |
| P08 | Produtos | Detalhes | Ação Detalhes disponível | Modal com SKU, saldo 0 e custo R$ 50,00 | UI + `f06-ui-failure.png` | APROVADO |
| P09 | Produtos | Categorias | ADMIN lista/cria | GET 200; POST ADMIN 201; modal Categorias na UI | API P09a / R01 + UI | APROVADO |
| P10 | Produtos | Campos obrigatórios | Rejeição de payload inválido | Validação DTO/Zod; cadastro UI só conclui com campos preenchidos | Schema + API | APROVADO |
| P11 | Produtos | SKU duplicado | 400, inclusive case diferente | API 400 nas duas tentativas; UI toast `Já existe um produto com este SKU.` | API P11 + UI | APROVADO |
| P12 | Produtos | Valores negativos | 400 | `minStock` negativo rejeitado | API P12 | APROVADO |
| P13 | Produtos | Histórico após inativar | Movimentos preservados | 4 movimentos mantidos | API P03 | APROVADO |
| P14 | Produtos | Bloqueio de saldo direto | PATCH com `quantity` rejeitado; campo de edição somente leitura | API 400 e qty 20; UI `Saldo atual` disabled | API P14 + UI | APROVADO |

### Movimentações e concorrência

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| M01 | Movimentações | Entrada | Saldo sobe, histórico 20 → 30 | UI e API | Cenário referência | APROVADO |
| M02 | Movimentações | Saída | Saldo desce, histórico 30 → 4 | UI e API | Cenário referência | APROVADO |
| M03 | Movimentações | Saldo anterior/posterior | Cadeia 0→20→30→4→0 | SQL e UI | `stockcore_f06` e `stockcore_f06_ui` | APROVADO |
| M04 | Movimentações | Responsável autenticado | Nome do usuário logado | Administrador / Operador | API I03 / R04 + UI | APROVADO |
| M05 | Movimentações | Data e horário | Registro com timestamp | UI `01/01/2027, 12:38` | `f06-movimentacoes-desktop.png` | APROVADO |
| M06 | Movimentações | Motivo | Persistido | Motivos da referência visíveis | UI + SQL | APROVADO |
| M07 | Movimentações | Filtros e paginação | Lista filtrável por produto, tipo e data | Controles presentes na UI; API pagina | UI + API | APROVADO |
| M08 | Movimentações | Histórico imutável | Sem PATCH/DELETE de movimento | Controller só tem GET/POST | Código | APROVADO |
| M09 | Movimentações | Quantidade inválida | 400 | `quantity` 0 rejeitada | API M09 | APROVADO |
| M10 | Movimentações | Saída acima do saldo | 400 e saldo intacto | UI e API: saldo permaneceu 4 | I05 + UI | APROVADO |
| M11 | Movimentações | Produto inativo | 400 | `Movimentação não permitida para produto inativo.` | API M11 | APROVADO |
| M12 | Movimentações | Envio duplicado na UI | Botão bloqueado durante o envio | `isLoading={createMovement.isPending}` | Código | APROVADO |
| M13 | Movimentações | Integridade transacional | Produto e histórico coerentes | Cadeia de saldos fecha no qty atual | SQL | APROVADO |
| M14 | Movimentações | Falha de negócio sem escrita parcial | Oversell não grava saída | 3 movimentos após rejeição da saída 5 na API; 4 movimentos finais na UI sem a saída 5 | SQL após API e UI | APROVADO |
| M15 | Movimentações | Concorrência 2×8 com saldo 10 | 1×201, 1×400/409, qty 2, 1 saída | 5/5 execuções `[201,400]`, qty 2 | API M15 em PostgreSQL real | APROVADO |
| M16 | Movimentações | Entradas simultâneas | Ambas 201, saldo 17 | `201/201`, qty 17 | API M16 | APROVADO |
| M17 | Movimentações | Entrada e saída simultâneas | Saldos coerentes com o histórico | qty 14, último `balanceAfter=14` | API M17 | APROVADO |
| M18 | Movimentações | Concorrência no e2e | Uma saída vence | 21/21 e2e, incluindo o caso simultâneo | `npm run test:e2e` | APROVADO |
| M19 | Movimentações | Queda do processo no meio da transação | Rollback integral | Não injetado | Limitação de ambiente | NÃO TESTADO |

A atomicidade observada vem da transação `Serializable`, do `stockVersion` e da ausência de escrita parcial nos casos de rejeição. A interrupção abrupta do processo entre `UPDATE` e `INSERT` não foi executada.

### Cenário integrado de referência

Base isolada `stockcore_f06_ui`, custo unitário fixo R$ 50,00. A API repetiu o mesmo fluxo em `stockcore_f06`.

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| I01 | Integrado | Cadastro custo 50, estoque 20, mínimo 5 | Qty 20 | UI e SQL qty 20 | REF-UI-F06 | APROVADO |
| I02 | Integrado | Saldo 20 e valor R$ 1.000,00 | 20 / 1000 | Dashboard `R$ 1.000,00` | `f06-dashboard-1000.png` + API I02 | APROVADO |
| I03 | Integrado | Entrada 10 | 30 / 1500 | Dashboard `R$ 1.500,00` | `f06-dashboard-1500.png` + SQL | APROVADO |
| I04 | Integrado | Saída 26 | 4 / 200 / baixo | Dashboard `R$ 200,00`, `1 / 0`, alerta Baixo | `f06-dashboard-baixo.png` + SQL | APROVADO |
| I05 | Integrado | Saída 5 rejeitada | Saldo 4 | Toast de estoque disponível; SQL qty 4 | UI + SQL | APROVADO |
| I06 | Integrado | Saída das 4 restantes | 0 / esgotado | Dashboard `R$ 0,00`, `0 / 1`, alerta Esgotado | `f06-dashboard-esgotado.png` + SQL | APROVADO |
| I07 | Integrado | Recarregar a aplicação | Dados permanecem | Dashboard manteve 0 / 1 | Reload Playwright | APROVADO |
| I08 | Integrado | Reiniciar frontend e backend | Persistência | Após restart, sessão renovada e mesmos KPIs | `f06-dashboard-apos-restart.png` + SQL qty 0 / 4 movimentos | APROVADO |
| I09 | Integrado | Consistência Dashboard × Produtos × Movimentações × API × SQL | Mesmos números | Qty 0, 4 movimentos, valor 0 | SQL + UI | APROVADO |

### Autenticação e segurança

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| S01 | Auth | Login inválido | 401 genérico | `Credenciais inválidas.`; UI `E-mail ou senha incorretos.` | API S01 + UI | APROVADO |
| S02 | Auth | Usuário inativo | 401 mesma mensagem | 401 | API S02 | APROVADO |
| S03 | Auth | Login válido | 201, cookie HttpOnly, sem hash | 201, cookie presente, body sem `passwordHash` | API S03 | APROVADO |
| S04 | Auth | Rota privada sem token | 401 | 401 | API S04 | APROVADO |
| S05 | Auth | Refresh e rotação | 200 e cookie novo | `rotated=true` | API S05 | APROVADO |
| S06 | Auth | Reuso de refresh revogado | 401 | 401 | API S06 | APROVADO |
| S07 | Auth | OriginGuard | 403 para origem estranha | 403 | API S07 | APROVADO |
| S08 | Auth | CORS | Origem permitida ecoada | `http://127.0.0.1:3001` | API S08 | APROVADO |
| S09 | Auth | Logout | 204 e refresh 401 | `logout=204 refresh=401` | API S09 + UI | APROVADO |
| S10 | Auth | Rate limiting no login | 429 após 10 tentativas / 60s | `throttled=true last=429` | API S10 | APROVADO |
| S11 | Auth | Expiração do access token | 401 após TTL | TTL 2s: `/auth/me` 200, após 3s 401, refresh restaurou 200 | Backend porta 3003 | APROVADO |
| S12 | Auth | Acesso direto a rota privada | Redirect para login | `/produtos` → `/login?next=%2Fprodutos` | UI + Playwright | APROVADO |
| S13 | Auth | Tokens no navegador | Sem token em storage | `localStorage` vazio ou só preferências de UI; `sessionStorage` vazio; cookie de refresh HttpOnly | CDP + Playwright | APROVADO |
| S14 | Auth | Credenciais no código versionado | Sem segredo real em `.env` commitado | `.env` ignorado; exemplos sem segredo de produção | Repositório | APROVADO |
| S15 | Auth | CSRF em refresh/logout | Cookie + OriginGuard | Refresh/logout exigem origem permitida | API S07 | APROVADO |
| S16 | Auth | Sanitização | `whitelist` + `forbidNonWhitelisted` | Campos extras rejeitados | API P14 / R08 | APROVADO |
| S17 | Auth | Dependências | Classificar sem upgrade automático | Backend 11 (0 critical, 6 high); frontend 7 (3 critical, só dev) | `npm audit` | APROVADO |

### RBAC

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| R01 | RBAC | ADMIN cria categoria | 201 | 201 | API R01 | APROVADO |
| R02 | RBAC | OPERATOR não cria produto | 403 | 403 | API R02 + Playwright | APROVADO |
| R03 | RBAC | OPERATOR não cria categoria | 403 | 403 | API R03 | APROVADO |
| R04 | RBAC | OPERATOR registra movimentação | 201, responsável Operador | API 201 Operador; UI exibe Nova movimentação e oculta Novo produto | API R04 + Playwright + reteste UI | APROVADO |
| R05 | RBAC | VIEWER não registra movimentação | 403 | 403 | API R05 | APROVADO |
| R06 | RBAC | VIEWER lê dashboard | 200 | 200 | API R06 | APROVADO |
| R07 | RBAC | VIEWER sem ações de escrita na UI | Sem Novo produto / Nova movimentação | UI ocultou as ações | UI + Playwright | APROVADO |
| R08 | RBAC | Spoof de responsável | 400 | `responsibleName` / `performedByUserId` rejeitados | API R08 | APROVADO |
| R09 | RBAC | Logout limpa cache de sessão | Redirect e storage sem token | `/login`, storage sem token | UI + Playwright | APROVADO |

### Visual e experiência

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| V01 | UI | Login, dashboard, produtos, movimentações | Páginas utilizáveis | Fluxos percorridos no navegador e no Playwright | Screenshots `f06-*` | APROVADO |
| V02 | UI | Tema claro e escuro | Alternância persistida | `theme=dark` após toggle; tema claro no cenário de referência | `f06-tema.png` | APROVADO |
| V03 | UI | Desktop, tablet, mobile | Layout utilizável | Sidebar desktop; menu hamburger no mobile; tabela com rolagem horizontal | Screenshots tablet/mobile | APROVADO |
| V04 | UI | Estados vazio, loading e erro | Feedback visível | Dashboard vazio, skeletons e `ErrorState` presentes | UI + código | APROVADO |
| V05 | UI | Teclado e acessibilidade básica | Labels, dialog, Escape, aria | Labels associados, `role=dialog`, botões com `aria-label` | Código + UI | APROVADO |
| V06 | UI | Playwright E2E | 5 cenários | 5 passed | `npm run test:e2e` | APROVADO |

### Qualidade automatizada

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| T01 | Frontend | Lint | Exit 0 | Exit 0 | `npm run validate` | APROVADO |
| T02 | Frontend | Typecheck | Exit 0 | Exit 0 | `tsc --noEmit` | APROVADO |
| T03 | Frontend | Testes unitários | 32/32 | 32 passed | Vitest | APROVADO |
| T04 | Frontend | Build | Exit 0 | Next build ok | `next build` | APROVADO |
| T05 | Backend | Typecheck | Exit 0 | Exit 0 | `tsc --noEmit -p tsconfig.build.json` | APROVADO |
| T06 | Backend | Lint | Exit 0 | Exit 0 | oxlint | APROVADO |
| T07 | Backend | Build | Exit 0 | nest build ok | `npm run validate` | APROVADO |
| T08 | Backend | Unitários | 8/8 | 8 passed | Vitest | APROVADO |
| T09 | Backend | Integração e2e | 21/21 | 21 passed | Vitest e2e + PostgreSQL 5444 | APROVADO |
| T10 | Full stack | Playwright | 5/5 | 5 passed | Chromium | APROVADO |

---

## Indicadores da certificação

| Indicador | Valor |
|-----------|--------|
| Total de cenários planejados | 100 |
| Cenários executados | 99 |
| Aprovados | 99 |
| Reprovados | 0 |
| Não testados | 1 (M19) |
| Aprovação sobre executados | 100% |
| Execução sobre planejados | 99% |
| Bugs encontrados nesta Feature 06 | P0: 0 · P1: 0 · P2: 1 · P3: 10 |
| Bugs corrigidos nesta rodada | 0 |
| Bugs pendentes | 11 (B08–B18), todos P2/P3 |

---

## Bugs classificados

Nenhum P0 ou P1 foi reproduzido nesta reexecução. As correções P0/P1 da rodada anterior (login GET e retry de serialização) permaneceram efetivas: o formulário de login usa `method="post"` e a concorrência 2×8 fechou 5/5 sem HTTP 500.

### Pendentes (não impeditivos)

| ID | Criticidade | Problema | Impacto |
|----|-------------|----------|---------|
| B08 | P2 | Unicidade de SKU no PostgreSQL é case-sensitive; a aplicação bloqueia variação de caixa | Bypass só por escrita direta no banco |
| B09 | P3 | Seed da Água mineral grava qty 0 sem movimentação | Histórico do seed incompleto; regra de runtime está correta |
| B10 | P3 | Filtro `baixo`/`normal` carrega até 10.000 produtos e pagina em memória | Adequado ao volume atual; não escala |
| B11 | P3 | Não há reativação de produto inativo | Fora do escopo atual; histórico permanece |
| B12 | P3 | `npm audit`: highs no backend (CLI/Prisma/tmp/undici) e criticals no Vitest de desenvolvimento | Sem correção automática; runtime de produção não usa Vitest |
| B13 | P3 | Cobertura unitária não inclui serviços HTTP nem a maior parte dos services Nest | Regras críticas cobertas por e2e/API reais |
| B14 | P3 | Tabelas com `min-w` geram rolagem horizontal no mobile; data pode truncar no tablet | Uso possível, leitura menos confortável |
| B15 | P3 | Helpers da Feature 01 (`queryProducts`, `computeDashboardMetrics`, `applyMovementToProduct`) permanecem no frontend sem uso em runtime | Código morto; runtime consome a API |
| B16 | P3 | `AppShell` lê `localStorage` no initializer de `useState` | Risco de mismatch de hidratação se a sidebar estiver recolhida |
| B17 | P3 | Cadastro com estoque inicial não é uma única transação SQL; há delete compensatório | Mitigado; falha no meio pode exigir reconciliação |
| B18 | P3 | READMEs de `frontend/` e `backend/` ainda são o boilerplate dos geradores; o README da raiz descreve o produto | Documentação de Feature 07 |

---

## Evidências técnicas

### Testes automatizados (reexecução 2027-01-01)

```text
frontend npm run validate
  lint ok
  typecheck ok
  Vitest 9 files, 32 tests passed
  next build ok

backend tsc --noEmit -p tsconfig.build.json  → exit 0
backend npm run validate
  oxlint ok
  nest build ok
  Vitest 3 files, 8 tests passed
  e2e 2 files, 21 tests passed  (PostgreSQL stockcore_test @ 5444)

frontend npm run test:e2e
  5 passed (35.0s)
```

### Cobertura

Backend unitário (`test:cov`): statements 69.56%, branches 56.25%, functions 73.68%, lines 68.65%. O relatório unitário só instrumenta arquivos importados pelos specs (`auth.service`, `permissions`, `inventory.rules`, `prisma.service`).

Frontend (`test:coverage`): statements 61.89%, branches 73.24%, functions 73.07%, lines 61.89%. `domain/inventory/rules.ts` e `lib/auth/permissions.ts` estão em 100%. Serviços HTTP (`services/*`) ficam em 0% na cobertura unitária e foram exercitados por Playwright e pela bateria de API.

### Persistência PostgreSQL

Consulta independente após o cenário de UI e o restart:

```text
stockcore         users=1 products=5 movements=4   (base original preservada)
stockcore_f06_ui  REF-UI-F06 qty 0, 4 movimentos
stockcore_f06_seed users=3 products=5 movements=4
```

Cadeia da referência na UI:

```text
ENTRADA 20  0 → 20  Estoque inicial
ENTRADA 10 20 → 30  Entrada referência UI
SAIDA   26 30 → 4   Saída referência UI
SAIDA    4  4 → 0   Zerar estoque UI
```

A saída de 5 unidades foi rejeitada e não aparece no histórico.

### Consistência dos indicadores (seed `stockcore_f06_seed`)

| Indicador | SQL | API |
|-----------|-----|-----|
| Produtos ativos | 5 | 5 |
| Valor do estoque | 53300.50 | 53300.5 |
| Estoque baixo | 1 | 1 |
| Esgotados | 1 | 1 |
| Movimentações no mês (jan/2027) | 4 | 4 |
| Categorias | Eletrônicos 2, Alimentos 2, Limpeza 1 | igual |
| Alertas | Água 0/15, Mouse 3/10 | igual |
| Entradas no dia 01 | 71 (12+3+48+8) | 71 |

Cálculo do seed: `12×4299.90 + 3×89.90 + 48×24.50 + 0×18.90 + 8×32.00 = 53300.50`.

### Concorrência

Cinco execuções em PostgreSQL real, produto com 10 unidades, duas saídas simultâneas de 8:

```text
[201, 400] qty=2
[201, 400] qty=2
[201, 400] qty=2
[201, 400] qty=2
[201, 400] qty=2
```

### Segurança e permissões

- Access token só em memória; refresh em cookie HttpOnly `stockcore_rt`, path `/api/auth`.
- Rotação revoga o refresh anterior; reuso devolve 401.
- Login limitado a 10 tentativas / 60s.
- OPERATOR e VIEWER bloqueados na API mesmo fora da UI.
- Respostas de login sem `passwordHash`.

### Capturas desta rodada

Arquivos em `docs/certifications/evidence/`:

- `f06-dashboard-vazio.png`
- `f06-dashboard-1000.png`
- `f06-dashboard-1500.png`
- `f06-dashboard-baixo.png`
- `f06-dashboard-esgotado.png`
- `f06-dashboard-apos-restart.png`
- `f06-pie-chart.png`
- `f06-produtos-desktop.png`
- `f06-produtos-modal-novo.png`
- `f06-produtos-tablet.png`
- `f06-produtos-mobile.png`
- `f06-movimentacoes-desktop.png`
- `f06-dashboard-mobile-closed.png`
- `f06-tema.png`
- `f06-viewer.png`

---

## Auditoria de arquitetura

A organização separa UI, hooks, serviços HTTP, regras de domínio e módulos Nest. Não há `any` explícito no código de aplicação. Regras de saldo estão em `inventory.rules` no backend e espelhadas no frontend só para apresentação. O saldo oficial permanece no PostgreSQL.

Pontos observados, sem refatoração ampla:

- Dashboard carrega produtos ativos e movimentações do mês em memória para montar séries.
- Listagem `baixo`/`normal` filtra em memória (B10).
- Cadastro com estoque inicial não é uma única transação SQL; há compensação por delete (B17).
- Índices presentes em `category_id`, `status`, `product_id`, `created_at`, `user_id` e `expires_at`.
- Sem evidência de N+1 nas listagens: produtos incluem categoria; movimentos incluem produto e categoria.
- Formulário de movimentação carrega até 100 produtos ativos (`limit: 100`).

---

## Prontidão para a Feature 07

O StockCore pode avançar para Docker, CI/CD, documentação e deploy.

Condições recomendadas para a Feature 07, sem bloquear o início:

1. Tratar o unique de SKU case-insensitive no banco (B08).
2. Revisar `npm audit` com upgrade pontual e teste de regressão, sem `audit fix --force`.
3. Empacotar as bases e secrets só por ambiente, sem reutilizar senhas de seed em produção.
4. Incluir no pipeline os mesmos comandos desta certificação: lint, typecheck, test, build e Playwright.
5. Completar M19 com um teste de falha injetada, se a Feature 07 exigir evidência de crash no meio da transação.

Nenhum deploy foi realizado. Nenhum dado da base original `stockcore` foi excluído.

O backend NestJS Observe está instalado, mas `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` não chegaram ao processo de certificação. Para ligar a telemetria: `npx @nestjs/observe link` no diretório `backend/`.
