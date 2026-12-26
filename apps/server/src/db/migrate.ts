import { loadConfig } from '../config.js';
import { createDb } from './index.js';

async function main() {
  const config = loadConfig();
  console.log(`[yuliu:migrate] Running schema migrations for driver=${config.dbDriver}...`);
  const db = await createDb(config);
  const rows = await db.query<{ version: string; applied_at: string }>(
    'SELECT version, applied_at FROM schema_migrations ORDER BY applied_at ASC',
  );
  console.log('[yuliu:migrate] Applied migrations:', rows);
  await db.close();
}

main().catch((err) => {
  console.error('[yuliu:migrate] Failed:', err);
  process.exit(1);
});
