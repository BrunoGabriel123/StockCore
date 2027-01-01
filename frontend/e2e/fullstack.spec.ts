import { expect, test, type Page } from "@playwright/test";

const ADMIN = { email: "admin@stockcore.local", password: "Admin@12345" };
const OPERATOR = {
  email: "operator@stockcore.local",
  password: "Operator@12345",
};
const VIEWER = { email: "viewer@stockcore.local", password: "Viewer@12345" };

async function selectProductByName(page: Page, name: string) {
  const option = page.locator("#productId option").filter({ hasText: name });
  await expect(option).toHaveCount(1);
  const value = await option.first().getAttribute("value");
  if (!value) {
    throw new Error(`Produto não encontrado no seletor: ${name}`);
  }
  await page.locator("#productId").selectOption(value);
}

async function login(page: Page, creds: { email: string; password: string }) {
  await page.goto("/login");
  await expect(page.locator("form[data-hydrated='true']")).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("button", { name: "Entrar" })).toBeEnabled();
  await page.locator("#email").fill(creds.email);
  await page.locator("#password").fill(creds.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });
  await expect(page.getByText("Produtos ativos")).toBeVisible({
    timeout: 20_000,
  });
}

test.describe("Integração full stack", () => {
  test("rejeita credenciais inválidas", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("form[data-hydrated='true']")).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole("button", { name: "Entrar" })).toBeEnabled();
    await page.locator("#email").fill("admin@stockcore.local");
    await page.locator("#password").fill("senha-errada");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
    await expect(page).not.toHaveURL(/password=/);
  });

  test("fluxo de cadastro, indicadores e movimentações", async ({ page }) => {
    const sku = `E2E-${Date.now()}`;
    const name = `Produto E2E ${sku}`;

    await login(page, ADMIN);

    await page.getByRole("link", { name: "Produtos" }).click();
    await expect(page.getByRole("heading", { name: "Produtos" })).toBeVisible();
    await page.getByRole("button", { name: "Novo produto" }).click();
    await page.getByLabel("Nome").fill(name);
    await page.getByLabel("SKU").fill(sku);
    await page.getByLabel("Descrição").fill("Produto de teste e2e");
    await page.getByLabel("Estoque inicial").fill("10");
    await page.getByLabel("Estoque mínimo").fill("2");
    await page.getByLabel("Custo unitário (R$)").fill("15");
    await page.getByRole("button", { name: "Cadastrar" }).click();
    await expect(page.getByText("Produto cadastrado com sucesso.")).toBeVisible();
    await expect(page.getByText(name)).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByText("Produtos ativos")).toBeVisible();
    await expect(page.getByText("Valor do estoque")).toBeVisible();

    await page.getByRole("link", { name: "Movimentações" }).click();
    await page.getByRole("button", { name: "Nova movimentação" }).click();
    await selectProductByName(page, name);
    await page.getByLabel("Tipo").selectOption("entrada");
    await page.getByLabel("Quantidade").fill("5");
    await page.getByLabel("Motivo").fill("Entrada e2e");
    await page.getByRole("button", { name: "Registrar movimentação" }).click();
    await expect(
      page.getByText("Movimentação registrada com sucesso."),
    ).toBeVisible();

    await page.getByRole("button", { name: "Nova movimentação" }).click();
    await selectProductByName(page, name);
    await page.getByLabel("Tipo").selectOption("saida");
    await page.getByLabel("Quantidade").fill("3");
    await page.getByLabel("Motivo").fill("Saída e2e");
    await page.getByRole("button", { name: "Registrar movimentação" }).click();
    await expect(
      page.getByText("Movimentação registrada com sucesso."),
    ).toBeVisible();
    await expect(page.getByText("15 → 12")).toBeVisible();

    await page.getByRole("button", { name: "Nova movimentação" }).click();
    await selectProductByName(page, name);
    await page.getByLabel("Tipo").selectOption("saida");
    await page.getByLabel("Quantidade").fill("999");
    await page.getByLabel("Motivo").fill("Saída excessiva");
    await page.getByRole("button", { name: "Registrar movimentação" }).click();
    await expect(page.getByText(/estoque disponível/i)).toBeVisible();

    await page.reload();
    await expect(page.getByText("Saída e2e")).toBeVisible();
    await expect(page.getByText("Entrada e2e")).toBeVisible();
  });

  test("VIEWER não vê ações de escrita", async ({ page }) => {
    await login(page, VIEWER);
    await page.getByRole("link", { name: "Produtos" }).click();
    await expect(
      page.getByRole("button", { name: "Novo produto" }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Movimentações" }).click();
    await expect(
      page.getByRole("button", { name: "Nova movimentação" }),
    ).toHaveCount(0);
  });

  test("OPERATOR registra movimentação e não cadastra produto", async ({
    page,
  }) => {
    await login(page, OPERATOR);
    await page.getByRole("link", { name: "Produtos" }).click();
    await expect(
      page.getByRole("button", { name: "Novo produto" }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Movimentações" }).click();
    await expect(
      page.getByRole("button", { name: "Nova movimentação" }),
    ).toBeVisible();
  });

  test("logout limpa a sessão", async ({ page }) => {
    await login(page, ADMIN);
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });
});
