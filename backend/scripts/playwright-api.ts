import { execSync, spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const API_PORT = Number(process.env.PORT ?? 3010);
const PG_PORT = Number(process.env.E2E_PG_PORT ?? 5466);
const FRONTEND_ORIGIN =
  process.env.CORS_ORIGIN ??
  'http://127.0.0.1:3011,http://localhost:3011';

let embedded: EmbeddedPostgres | null = null;
let nestProcess: ChildProcess | null = null;

async function startDatabase() {
  if (process.env.E2E_USE_EXTERNAL_DB === '1' && process.env.TEST_DATABASE_URL) {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    return;
  }

  embedded = new EmbeddedPostgres({
    port: PG_PORT,
    databaseDir: path.join(process.cwd(), `.pg-playwright-${process.pid}`),
    user: 'stockcore',
    password: 'stockcore_test',
  });
  await embedded.initialise();
  await embedded.start();
  await embedded.createDatabase('stockcore_e2e');
  process.env.DATABASE_URL = `postgresql://stockcore:stockcore_test@127.0.0.1:${PG_PORT}/stockcore_e2e?schema=public`;
}

async function shutdown() {
  if (nestProcess && !nestProcess.killed) {
    nestProcess.kill('SIGTERM');
  }
  if (embedded) {
    await embedded.stop().catch(() => undefined);
  }
}

async function bootstrap() {
  process.env.JWT_ACCESS_SECRET ??=
    'playwright-jwt-access-secret-min-32-chars!!';
  process.env.JWT_ACCESS_TTL_SECONDS ??= '900';
  process.env.COOKIE_SECURE ??= 'false';
  process.env.HOST ??= '127.0.0.1';
  process.env.PORT = String(API_PORT);
  process.env.CORS_ORIGIN ??= FRONTEND_ORIGIN;

  await startDatabase();

  const env = { ...process.env };

  execSync('npx prisma migrate deploy', { stdio: 'inherit', env });
  execSync('npx prisma db seed', { stdio: 'inherit', env });
  execSync('npx nest build', { stdio: 'inherit', env });

  nestProcess = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env,
    stdio: 'inherit',
  });

  nestProcess.on('exit', (code) => {
    void shutdown().finally(() => process.exit(code ?? 1));
  });

  process.on('SIGINT', () => void shutdown().then(() => process.exit(0)));
  process.on('SIGTERM', () => void shutdown().then(() => process.exit(0)));
}

try {
  await bootstrap();
} catch (error) {
  const message =
    error instanceof Error ? error.stack ?? error.message : String(error);
  console.error('Falha ao iniciar API Playwright:', message);
  await shutdown();
  process.exit(1);
}
