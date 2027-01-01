import { defineConfig, devices } from "@playwright/test";

const frontendPort = Number(process.env.E2E_WEB_PORT ?? 3011);
const backendPort = Number(process.env.E2E_API_PORT ?? 3010);
const baseURL = `http://127.0.0.1:${frontendPort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npx tsx scripts/playwright-api.ts",
      cwd: "../backend",
      url: `http://127.0.0.1:${backendPort}/api/health`,
      timeout: 180_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        PORT: String(backendPort),
        HOST: "127.0.0.1",
        CORS_ORIGIN: `http://127.0.0.1:${frontendPort},http://localhost:${frontendPort}`,
      },
    },
    {
      command: `npx next dev -H 127.0.0.1 -p ${frontendPort}`,
      url: baseURL,
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        PLAYWRIGHT: "1",
        BACKEND_URL: `http://127.0.0.1:${backendPort}`,
        NEXT_PUBLIC_API_URL: `http://127.0.0.1:${backendPort}/api`,
      },
    },
  ],
});
