import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const thisDir = path.dirname(fileURLToPath(import.meta.url));
export const MONOREPO_ROOT = path.resolve(thisDir, '..', '..', '..');

// Load .env from monorepo root first, then local cwd if present
const rootEnv = path.join(MONOREPO_ROOT, '.env');
if (fs.existsSync(rootEnv)) {
  dotenv.config({ path: rootEnv });
}
dotenv.config();

export type DbDriver = 'sqlite' | 'postgres';

export interface AppConfig {
  port: number;
  host: string;
  dbDriver: DbDriver;
  sqlitePath: string;
  databaseUrl: string;
}

export function loadConfig(): AppConfig {
  const rawDriver = (process.env.DB_DRIVER || 'sqlite').toLowerCase();
  const dbDriver: DbDriver =
    rawDriver === 'postgres' || rawDriver === 'postgresql' ? 'postgres' : 'sqlite';
  const defaultSqlite = path.join(MONOREPO_ROOT, 'data', 'yuliu.db');
  const sqlitePath = process.env.SQLITE_PATH
    ? path.isAbsolute(process.env.SQLITE_PATH)
      ? process.env.SQLITE_PATH
      : path.resolve(MONOREPO_ROOT, process.env.SQLITE_PATH)
    : defaultSqlite;

  return {
    port: Number(process.env.PORT || 3100),
    host: process.env.HOST || '127.0.0.1',
    dbDriver,
    sqlitePath,
    databaseUrl:
      process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/yuliu',
  };
}
