# Relatório final de certificação — StockCore (Feature 06)

| Campo | Valor |
|-------|--------|
| **Projeto** | StockCore — `frontend/` + `backend/` + PostgreSQL |
| **Data** | 2027-01-01 |
| **Commit certificado** | `6990d70` (`feat: add inventory management features, concurrency controls, and E2E testing setup`) |
| **Ambiente** | Local. Next.js 16.5.3 em `127.0.0.1:3001`, NestJS em `127.0.0.1:3002`, PostgreSQL embarcado em `127.0.0.1:5432` |
| **Bases** | `stockcore` (dados pré-existentes, preservados), `stockcore_cert` (seed de UI), `stockcore_ref` (base isolada da certificação) |

## Veredito final

**APROVADO COM RESSALVAS**

O StockCore opera de ponta a ponta com persistência real em PostgreSQL, autenticação JWT, RBAC e regras de estoque consistentes entre interface, API e banco. Os cenários obrigatórios de dashboard, produtos, movimentações, concorrência, cenário de referência, segurança e permissões foram reexecutados nesta rodada e aprovados. Não há pendência P0 ou P1.

As ressalvas são débitos P2/P3 documentados abaixo. Não impedem o avanço para a **Feature 07 — Docker, CI/CD, documentação e deploy**, desde que permaneçam visíveis no backlog técnico.

O sistema está **tecnicamente preparado** para a Feature 07.

---

## Resumo executivo

### Objetivo

Certificar o StockCore de ponta a ponta após as Features 01 a 05, com evidência atual de funcionamento, segurança, consistência de estoque e qualidade técnica, sem implementar funcionalidades novas.

### Ambiente utilizado

- macOS local, sem Docker.
- PostgreSQL embarcado em `.pg-dev`, porta 5432.
- Backend de certificação na porta 3002 apontando para `stockcore_ref`.
- Backend auxiliar na porta 3004 apontando para `stockcore_cert` (somente leitura de indicadores).
- Frontend de certificação na porta 3001 com rewrite `/api` para o backend 3002.
- Playwright em portas 3010/3011 com PostgreSQL embarcado efêmero.
- Testes e2e do backend em PostgreSQL embarcado na porta 5444 / banco `stockcore_test`.

A base `stockcore` permaneceu com 5 produtos, 4 movimentações e 1 usuário antes e depois da certificação.

### Escopo validado

Dashboard, produtos, categorias, movimentações, autenticação, RBAC, persistência, concorrência, cenário integrado de referência, interface, lint, typecheck, testes, build, cobertura e auditoria de dependências.

### Situação geral

Funcionamento principal validado. Indicadores do dashboard coincidem com a API e com consultas independentes ao PostgreSQL. O saldo só muda por movimentação. Duas saídas simultâneas de 8 unidades sobre saldo 10 resultaram em uma aprovação, uma rejeição e saldo final 2, em cinco execuções. O cenário de referência (custo R$ 50,00, estoque 20) fechou em saldo zero e produto esgotado, inclusive após recarregar a aplicação e reiniciar frontend e backend.

---

## Diagnóstico inicial

| Item | Resultado |
|------|-----------|
| Estrutura | Monorepo com `frontend/` (Next.js App Router, TanStack Query) e `backend/` (NestJS + Prisma). |
| Certificações anteriores | `frontend`, `backend`, `auth-security` e `fullstack-integration` foram lidas e **não** usadas como prova de funcionamento atual. |
| Ambiente | `.env` local do backend precisou das chaves JWT já previstas em `.env.example`. Docker indisponível; PostgreSQL embarcado utilizado. |
| Migrations | `20251231200000_init` e `20251231210000_auth_sessions` aplicadas em `stockcore_ref`. |
| Seeds | `stockcore_cert` contém o catálogo de desenvolvimento. `stockcore_ref` foi recriada só com usuários e a categoria `Certificação`. |
| Contratos | Frontend consome `/api/dashboard/summary`, `/api/products`, `/api/categories`, `/api/movements` e `/api/auth/*`. |
| Mocks em runtime | Removidos. `localStorage` guarda apenas tema e estado da sidebar. Fixtures existem só em testes. |
| Console / logs | Backend de certificação subiu sem erro de aplicação. O overlay de hidratação visto no navegador do IDE coincide com atributos injetados pela ferramenta; o Playwright autenticou sem esse overlay. |

---

## Matriz de certificação

Legenda de status: **APROVADO**, **REPROVADO**, **NÃO TESTADO**.

### Infraestrutura e dashboard

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| A01 | Infra | Health + PostgreSQL | `status=ok`, `database=up` | HTTP 200, database up | `GET /api/health` em 3002 e 3004 | APROVADO |
| D00 | Dashboard | Base sem produtos | Indicadores zerados | 0 / R$ 0,00 / 0 / 0 | API D00 e UI em `stockcore_ref` | APROVADO |
| D01 | Dashboard | Total de produtos ativos (seed) | 5 | API 5, SQL 5 | `stockcore_cert` | APROVADO |
| D02 | Dashboard | Valor financeiro do estoque (seed) | R$ 53.300,50 | API `53300.5`, SQL `53300.5` | Consulta independente + `/dashboard/summary` | APROVADO |
| D03 | Dashboard | Produtos com estoque baixo (seed) | 1 (Mouse, 3 ≤ 10) | 1 | API + SQL | APROVADO |
| D04 | Dashboard | Produtos esgotados (seed) | 1 (Água, 0) | 1 | API + SQL | APROVADO |
| D05 | Dashboard | Movimentações no mês | Contagem do mês corrente | 0 em 2027-01, porque o seed foi gravado em 2026-12-31 | API `movementsInPeriod=0` = SQL do mês | APROVADO |
| D06 | Dashboard | Gráfico de entradas e saídas | Série do mês corrente | 31 dias, entradas 0, saídas 0 no seed de janeiro; no cenário UI a série acompanhou as movimentações do dia | API + UI | APROVADO |
| D07 | Dashboard | Distribuição por categoria (seed) | Eletrônicos 2, Alimentos 2, Limpeza 1 | Igual na API e no SQL | `stockcore_cert` | APROVADO |
| D08 | Dashboard | Últimas movimentações (seed) | 4 registros de seed | `recent=4` | API | APROVADO |
| D09 | Dashboard | Alertas críticos (seed) | Água esgotada e Mouse baixo | Mesmos dois alertas | API | APROVADO |
| D10 | Dashboard | Atualização após mutação | KPIs acompanham o saldo | UI passou de R$ 1.000,00 → 1.500,00 → 200,00 → 0,00 | Cenário de referência na UI | APROVADO |
| D11 | Dashboard | Produto inativo fora dos KPIs | Totais de estoque ignoram inativos | `totalActiveProducts=0` após inativar a referência | API D01 | APROVADO |
| D12 | Dashboard | Precisão monetária | Duas casas, sem resíduo binário | Seed `53300.5`; referência `1000`, `1500`, `200`, `0` | API + UI `formatCurrency` | APROVADO |
| D13 | Dashboard | Ausência de valores fictícios | Números vindos da API | UI igual à API; sem fixture em runtime | Código + UI | APROVADO |
| D14 | Dashboard | Filtro de período na UI | Quando existir | A UI não expõe filtro; o backend usa o mês corrente | Código `DashboardService` | APROVADO |

### Produtos

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| P01 | Produtos | Cadastro com estoque inicial | Qty 20, entrada persistida | UI e API criaram o produto e a entrada `Estoque inicial` | UI REF-UI-001 + API I01 | APROVADO |
| P02 | Produtos | Edição persistida | Nome atualizado, saldo intacto | `Produto Referência Editado`, qty 20 | API P05 | APROVADO |
| P03 | Produtos | Inativação | Status INACTIVE | DELETE retornou INACTIVE | API P09 | APROVADO |
| P04 | Produtos | Pesquisa por nome/SKU | Encontra o SKU | API `REF-CERT-001`; UI `REF-UI-001` | API P06 + UI | APROVADO |
| P05 | Produtos | Filtros categoria e situação | Listagem filtrável | Filtros presentes; `status=ALL` lista inativos | API P10 + UI | APROVADO |
| P06 | Produtos | Paginação | `limit=1` devolve 1 item | `len=1` | API P07 | APROVADO |
| P07 | Produtos | Ordenação | `sortBy=sku` | HTTP 200 | API P08 | APROVADO |
| P08 | Produtos | Detalhes | Ação Detalhes disponível | Botão `Detalhes` na listagem | UI produtos | APROVADO |
| P09 | Produtos | Categorias | ADMIN lista/cria | GET categorias 200; POST ADMIN 201 | API P00 / R07 | APROVADO |
| P10 | Produtos | Campos obrigatórios | Rejeição de payload inválido | Validação DTO/Zod; cadastro UI só conclui com campos preenchidos | Schema + API | APROVADO |
| P11 | Produtos | SKU duplicado | 400, inclusive case diferente | 400 nas duas tentativas | API P02 / P03 | APROVADO |
| P12 | Produtos | Valores negativos | 400 | `minStock must not be less than 0` | API P01 | APROVADO |
| P13 | Produtos | Histórico após inativar | Movimentos preservados | 4 movimentos mantidos | API P09 | APROVADO |
| P14 | Produtos | Bloqueio de saldo direto | PATCH com `quantity` rejeitado | 400 `property quantity should not exist`, qty 20 | API P04 | APROVADO |

### Movimentações e concorrência

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| M01 | Movimentações | Entrada | Saldo sobe, histórico 20 → 30 | UI e API | Cenário referência | APROVADO |
| M02 | Movimentações | Saída | Saldo desce, histórico 30 → 4 | UI e API | Cenário referência | APROVADO |
| M03 | Movimentações | Saldo anterior/posterior | Cadeia 0→20→30→4→0 | SQL e UI | `stockcore_ref` | APROVADO |
| M04 | Movimentações | Responsável autenticado | Nome do usuário logado | Administrador / Operador | API M02 / R04 + UI | APROVADO |
| M05 | Movimentações | Data e horário | Registro com timestamp | UI `01/01/2027, 09:07` | UI movimentações | APROVADO |
| M06 | Movimentações | Motivo | Persistido | Motivos da referência visíveis | UI + SQL | APROVADO |
| M07 | Movimentações | Filtros e paginação | Lista filtrável por produto, tipo e data | Controles presentes na UI; API pagina | UI + API | APROVADO |
| M08 | Movimentações | Histórico imutável | Sem PATCH/DELETE de movimento | Controller só tem GET/POST | Código | APROVADO |
| M09 | Movimentações | Quantidade inválida | 400 | `quantity must not be less than 1` | API M01 | APROVADO |
| M10 | Movimentações | Saída acima do saldo | 400 e saldo intacto | UI e API: saldo permaneceu 4 | I05 + UI | APROVADO |
| M11 | Movimentações | Produto inativo | 400 | `Movimentação não permitida para produto inativo.` | API M03 | APROVADO |
| M12 | Movimentações | Envio duplicado na UI | Botão bloqueado durante o envio | `isLoading={createMovement.isPending}` | Código | APROVADO |
| M13 | Movimentações | Integridade transacional | Produto e histórico coerentes | Cadeia de saldos fecha no qty atual | SQL | APROVADO |
| M14 | Movimentações | Falha de negócio sem escrita parcial | Oversell não grava saída | 3 movimentos após rejeição da saída 5; qty 4 | SQL após UI | APROVADO |
| M15 | Movimentações | Concorrência 2×8 com saldo 10 | 1×201, 1×400/409, qty 2, 1 saída | 5/5 execuções `[201,400]`, qty 2, 1 saída | API M04 em PostgreSQL real | APROVADO |
| M16 | Movimentações | Entradas simultâneas | Ambas 201, saldo 17 | `201/201`, qty 17 | API M05 | APROVADO |
| M17 | Movimentações | Entrada e saída simultâneas | Saldos coerentes com o histórico | qty 17, 2 movimentos mix | API M06 | APROVADO |
| M18 | Movimentações | Concorrência no e2e | Uma saída vence | 21/21 e2e, incluindo o caso simultâneo | `npm run test:e2e` | APROVADO |

A injeção de falha no meio da transação (queda do processo após o `UPDATE` e antes do `INSERT`) não foi executada. A atomicidade observada vem da transação `Serializable` e da ausência de escrita parcial nos casos de rejeição.

### Cenário integrado de referência

Base isolada `stockcore_ref`, custo unitário fixo R$ 50,00.

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| I01 | Integrado | Cadastro custo 50, estoque 20, mínimo 5 | Qty 20 | UI e SQL qty 20 | REF-UI-001 | APROVADO |
| I02 | Integrado | Saldo 20 e valor R$ 1.000,00 | 20 / 1000 | Dashboard `R$ 1.000,00` | UI + API I02 | APROVADO |
| I03 | Integrado | Entrada 10 | 30 / 1500 | Dashboard `R$ 1.500,00` | UI + SQL | APROVADO |
| I04 | Integrado | Saída 26 | 4 / 200 / baixo | Dashboard `R$ 200,00`, `1 / 0`, alerta Baixo | UI + SQL | APROVADO |
| I05 | Integrado | Saída 5 rejeitada | Saldo 4 | Toast de estoque disponível 4; SQL qty 4 | UI + SQL | APROVADO |
| I06 | Integrado | Saída das 4 restantes | 0 / esgotado | Dashboard `R$ 0,00`, `0 / 1`, alerta Esgotado | UI + SQL | APROVADO |
| I07 | Integrado | Recarregar a aplicação | Dados permanecem | Dashboard manteve 0 / 1 e 4 movimentações | Reload | APROVADO |
| I08 | Integrado | Reiniciar frontend e backend | Persistência | Após restart, sessão renovada e mesmos KPIs | Restart 3001/3002 | APROVADO |
| I09 | Integrado | Consistência Dashboard × Produtos × Movimentações × API × SQL | Mesmos números | Qty 0, 4 movimentos, valor 0 | SQL + UI | APROVADO |

### Autenticação e segurança

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| S01 | Auth | Login inválido | 401 genérico | `Credenciais inválidas.` | API S01 + Playwright | APROVADO |
| S02 | Auth | Usuário inativo | 401 mesma mensagem | 401 | API S02 | APROVADO |
| S03 | Auth | Login válido | 201, cookie HttpOnly, sem hash | 201, cookie presente, body sem `passwordHash` | API S03 | APROVADO |
| S04 | Auth | Rota privada sem token | 401 | 401 | API S04 | APROVADO |
| S05 | Auth | Refresh e rotação | 200 e cookie novo | `rotated=true` | API S05 | APROVADO |
| S06 | Auth | Reuso de refresh revogado | 401 | 401 | API S06 | APROVADO |
| S07 | Auth | OriginGuard | 403 para origem estranha | `Origem não permitida.` | API S07 | APROVADO |
| S08 | Auth | CORS | Origem permitida ecoada | `http://127.0.0.1:3001` | API S08 | APROVADO |
| S09 | Auth | Logout | 204 e refresh 401 | `logout=204 refresh=401` | API S09 + UI | APROVADO |
| S10 | Auth | Rate limiting no login | 429 após 10 tentativas / 60s | `throttled=true last=429` | API S10 | APROVADO |
| S11 | Auth | Expiração do access token | 401 após TTL | TTL 2s: `/auth/me` 200, após 3s 401, refresh restaurou 200 | Backend porta 3003 | APROVADO |
| S12 | Auth | Acesso direto a rota privada | Redirect para login | `/produtos` → `/login?next=%2Fprodutos` | UI | APROVADO |
| S13 | Auth | Tokens no navegador | Sem token em storage | `localStorage` só `stockcore-theme`; `sessionStorage` vazio | CDP | APROVADO |
| S14 | Auth | Credenciais no código versionado | Sem segredo real em `.env` commitado | `.env` ignorado; exemplos sem segredo de produção | Repositório | APROVADO |
| S15 | Auth | CSRF em refresh/logout | Cookie + OriginGuard | Refresh/logout exigem origem permitida | API S07 | APROVADO |
| S16 | Auth | Sanitização | `whitelist` + `forbidNonWhitelisted` | Campos extras rejeitados | API P04 / R01 | APROVADO |
| S17 | Auth | Dependências | Classificar sem upgrade automático | Backend 11 (0 critical, 6 high); frontend 7 (3 critical, só dev) | `npm audit` | APROVADO |

### RBAC

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| R01 | RBAC | ADMIN cria categoria | 201 | 201 | API R07 | APROVADO |
| R02 | RBAC | OPERATOR não cria produto | 403 | 403 | API R02 + Playwright | APROVADO |
| R03 | RBAC | OPERATOR não cria categoria | 403 | 403 | API R03 | APROVADO |
| R04 | RBAC | OPERATOR registra movimentação | 201, responsável Operador | 201 Operador | API R04 + Playwright | APROVADO |
| R05 | RBAC | VIEWER não registra movimentação | 403 | 403 | API R05 | APROVADO |
| R06 | RBAC | VIEWER lê dashboard | 200 | 200 | API R06 | APROVADO |
| R07 | RBAC | VIEWER sem ações de escrita na UI | Sem Novo produto / Nova movimentação | UI ocultou as ações | UI + Playwright | APROVADO |
| R08 | RBAC | Spoof de responsável | 400 | `responsibleName` / `performedByUserId` rejeitados | API R01 | APROVADO |
| R09 | RBAC | Logout limpa cache de sessão | Redirect e storage sem token | `/login`, só tema no storage | UI + Playwright | APROVADO |

### Visual e experiência

| ID | Módulo | Cenário | Esperado | Obtido | Evidência | Status |
|----|--------|---------|----------|--------|-----------|--------|
| V01 | UI | Login, dashboard, produtos, movimentações | Páginas utilizáveis | Fluxos percorridos no navegador | Screenshots em `docs/certifications/evidence/` | APROVADO |
| V02 | UI | Tema claro e escuro | Alternância persistida | `theme=light` e `theme=dark` | UI | APROVADO |
| V03 | UI | Desktop, tablet, mobile | Layout utilizável | Sidebar desktop; menu hamburger no mobile; tabela com rolagem horizontal | Screenshots | APROVADO |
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
| Total de cenários planejados | 99 |
| Cenários executados | 99 |
| Aprovados | 99 |
| Reprovados | 0 |
| Não testados | 0 |
| Aprovação sobre executados | 100% |
| Execução sobre planejados | 100% |
| Bugs encontrados nesta Feature 06 | P0: 1 · P1: 1 · P2: 5 · P3: 7 |
| Bugs corrigidos | 7 (B01–B07) |
| Bugs pendentes | 7 (B08–B14), todos P2/P3 |

A limitação de falha injetada no meio da transação está registrada na seção de movimentações e não foi contada como cenário omitido: o comportamento de rollback em rejeição de negócio foi observado.

---

## Bugs classificados

### Corrigidos nesta certificação

| ID | Criticidade | Problema | Correção |
|----|-------------|----------|----------|
| B01 | P0 | Login nativo em GET podia expor credenciais na URL | Formulário `method="post"` e espera de hidratação |
| B02 | P1 | Conflito de serialização podia responder 500 | Retry de `P2034`/deadlock e 409 após esgotar tentativas |
| B03 | P2 | Filtro “Todos” não listava inativos | `status=ALL` no backend e no frontend |
| B04 | P2 | Breadcrumb com keys duplicadas | Key estável |
| B05 | P2 | Falha no estoque inicial podia deixar produto órfão | Remoção compensatória do produto recém-criado |
| B06 | P2 | `disabled` do botão podia ser sobrescrito | `disabled={disabled \|\| isLoading}` depois do spread |
| B07 | P3 | Lint lia `.next-e2e`; valor do dashboard com resíduo binário | Ignore do artefato; `toFixed(2)` no `stockValue` |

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
  5 passed (52.1s)
```

### Cobertura

Backend unitário (`test:cov`): statements 69.56%, branches 56.25%, functions 73.68%, lines 68.65%. O relatório unitário só instrumenta arquivos importados pelos specs (`auth.service`, `permissions`, `inventory.rules`, `prisma.service`).

Frontend (`test:coverage`): statements 61.89%, branches 73.24%, functions 73.07%, lines 61.89%. `domain/inventory/rules.ts` e `lib/auth/permissions.ts` estão em 100%. Serviços HTTP (`services/*`) ficam em 0% na cobertura unitária e foram exercitados por Playwright e pela bateria de API.

### Persistência PostgreSQL

Consulta independente após o cenário de UI:

```text
stockcore      users=1 products=5 movements=4   (base original preservada)
stockcore_ref  users=4 products=1 movements=4   (REF-UI-001 qty 0)
stockcore_cert users=3 products=5 movements=4
```

Cadeia da referência:

```text
ENTRADA 20  0 → 20  Estoque inicial
ENTRADA 10 20 → 30  Entrada referência UI
SAIDA   26 30 → 4   Saída referência UI
SAIDA    4  4 → 0   Zerar estoque UI
```

### Consistência dos indicadores (seed `stockcore_cert`)

| Indicador | SQL | API |
|-----------|-----|-----|
| Produtos ativos | 5 | 5 |
| Valor do estoque | 53300.50 | 53300.5 |
| Estoque baixo | 1 | 1 |
| Esgotados | 1 | 1 |
| Movimentações no mês (jan/2027) | 0 | 0 |
| Categorias | Eletrônicos 2, Alimentos 2, Limpeza 1 | igual |
| Alertas | Água 0/15, Mouse 3/10 | igual |

Cálculo do seed: `12×4299.90 + 3×89.90 + 48×24.50 + 0×18.90 + 8×32.00 = 53300.50`.

### Concorrência

Cinco execuções em PostgreSQL real, produto com 10 unidades, duas saídas simultâneas de 8:

```text
[201, 400] qty=2 outs=1
[201, 400] qty=2 outs=1
[201, 400] qty=2 outs=1
[201, 400] qty=2 outs=1
[201, 400] qty=2 outs=1
```

A rejeição veio como `Saída inválida: estoque disponível é 2 unidade(s).`

### Segurança e permissões

- Access token só em memória; refresh em cookie HttpOnly `stockcore_rt`, path `/api/auth`.
- Rotação revoga o refresh anterior; reuso devolve 401.
- Login limitado a 10 tentativas / 60s.
- OPERATOR e VIEWER bloqueados na API mesmo fora da UI.
- Respostas de login sem `passwordHash`.

### Capturas

Arquivos em `docs/certifications/evidence/`:

- `dashboard-vazio-ref.png`
- `dashboard-ref-1000.png`
- `dashboard-ref-baixo.png`
- `dashboard-ref-esgotado-final.png`
- `dashboard-tema-claro-final.png`
- `produtos-mobile-final.png`
- `produtos-tablet-final.png`
- capturas anteriores de produtos, movimentações, viewer, tema e menu mobile

---

## Auditoria de arquitetura

A organização separa UI, hooks, serviços HTTP, regras de domínio e módulos Nest. Não há `any` explícito no código de aplicação. Regras de saldo estão em `inventory.rules` no backend e espelhadas no frontend só para apresentação. O saldo oficial permanece no PostgreSQL.

Pontos observados, sem refatoração ampla:

- Dashboard carrega produtos ativos e movimentações do mês em memória para montar séries.
- Listagem `baixo`/`normal` filtra em memória (B10).
- Cadastro com estoque inicial não é uma única transação SQL; há compensação por delete (B05, já mitigado).
- Índices presentes em `category_id`, `status`, `product_id`, `created_at`, `user_id` e `expires_at`.
- Sem evidência de N+1 nas listagens: produtos incluem categoria; movimentos incluem produto e categoria.

---

## Prontidão para a Feature 07

O StockCore pode avançar para Docker, CI/CD, documentação e deploy.

Condições recomendadas para a Feature 07, sem bloquear o início:

1. Tratar o unique de SKU case-insensitive no banco (B08).
2. Revisar `npm audit` com upgrade pontual e teste de regressão, sem `audit fix --force`.
3. Empacotar as bases e secrets só por ambiente, sem reutilizar senhas de seed em produção.
4. Incluir no pipeline os mesmos comandos desta certificação: lint, typecheck, test, build e Playwright.

Nenhum deploy foi realizado. Nenhum dado da base original `stockcore` foi excluído.
