import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const pg = new EmbeddedPostgres({
  port: 5432,
  databaseDir: path.join(root, '.pg-dev'),
  user: 'stockcore',
  password: 'stockcore_dev',
});

await pg.initialise();
await pg.start();
try {
  await pg.createDatabase('stockcore');
} catch {
  // already exists
}
console.log('PostgreSQL dev ready on 127.0.0.1:5432 (stockcore / stockcore_dev)');

const shutdown = async () => {
  await pg.stop();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);