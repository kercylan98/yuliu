import { Pool, type PoolClient } from 'pg';
import { convertPlaceholdersToPostgres, type DbAdapter } from './adapter.js';

class PostgresClientAdapter implements DbAdapter {
  readonly dialect = 'postgres' as const;

  constructor(private readonly client: Pool | PoolClient) {}

  async query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> {
    const pgSql = convertPlaceholdersToPostgres(sql);
    const res = await this.client.query(pgSql, params);
    return res.rows as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params?: unknown[]): Promise<void> {
    const pgSql = convertPlaceholdersToPostgres(sql);
    await this.client.query(pgSql, params);
  }

  async execScript(sql: string): Promise<void> {
    await this.client.query(sql);
  }

  async transaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T> {
    return fn(this);
  }

  async close(): Promise<void> {
    // No-op for transactional client wrapper
  }
}

export class PostgresAdapter implements DbAdapter {
  readonly dialect = 'postgres' as const;
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> {
    const pgSql = convertPlaceholdersToPostgres(sql);
    const res = await this.pool.query(pgSql, params);
    return res.rows as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params?: unknown[]): Promise<void> {
    const pgSql = convertPlaceholdersToPostgres(sql);
    await this.pool.query(pgSql, params);
  }

  async execScript(sql: string): Promise<void> {
    await this.pool.query(sql);
  }

  async transaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const txAdapter = new PostgresClientAdapter(client);
      const res = await fn(txAdapter);
      await client.query('COMMIT');
      return res;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
