import type { AppConfig } from '../config.js';
import type { DbAdapter } from './adapter.js';
import { PostgresAdapter } from './postgres.js';
import { runMigrations } from './schema.js';
import { SqliteAdapter } from './sqlite.js';

export * from './adapter.js';
export * from './schema.js';
export * from './sqlite.js';
export * from './postgres.js';

export async function createDb(config: Pick<AppConfig, 'dbDriver' | 'sqlitePath' | 'databaseUrl'>): Promise<DbAdapter> {
  const adapter: DbAdapter =
    config.dbDriver === 'postgres'
      ? new PostgresAdapter(config.databaseUrl)
      : new SqliteAdapter(config.sqlitePath);
  await runMigrations(adapter);
  return adapter;
}
