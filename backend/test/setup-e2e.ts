import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { afterAll, beforeAll } from 'vitest';

let embedded: EmbeddedPostgres | null = null;

export let e2eDatabaseUrl = '';

beforeAll(async () => {
  process.env.JWT_ACCESS_SECRET ??=
    'e2e-jwt-access-secret-change-in-prod-min-32chars';
  process.env.CORS_ORIGIN ??=
    'http://127.0.0.1:3001,http://localhost:3001,http://127.0.0.1:3000,http://localhost:3000';

  if (process.env.E2E_USE_EXTERNAL_DB === '1' && process.env.TEST_DATABASE_URL) {
    e2eDatabaseUrl = process.env.TEST_DATABASE_URL;
  } else {
    const databaseDir = path.join(process.cwd(), '.pg-test');
    if (fs.existsSync(databaseDir)) {
      fs.rmSync(databaseDir, { recursive: true, force: true });
    }
    embedded = new EmbeddedPostgres({
      port: 5444,
      databaseDir,
      user: 'stockcore',
      password: 'stockcore_test',
    });
    await embedded.initialise();
    await embedded.start();
    await embedded.createDatabase('stockcore_test');
    e2eDatabaseUrl =
      'postgresql://stockcore:stockcore_test@127.0.0.1:5444/stockcore_test?schema=public';
  }

  process.env.DATABASE_URL = e2eDatabaseUrl;
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: e2eDatabaseUrl },
    stdio: 'inherit',
  });
}, 120_000);

afterAll(async () => {
  if (embedded) {
    await embedded.stop();
  }
});