import { loadConfig, type DbDriver } from '../config.js';
import type { DbAdapter } from './adapter.js';
import { createDb } from './index.js';

const TABLES_IN_ORDER = [
  'users',
  'ledgers',
  'pre_periods',
  'entries',
  'scenarios',
  'runs',
  'events',
  'monthly_views',
  'auth_accounts',
  'auth_sessions',
  'cloud_ledgers',
] as const;

const BOOLEAN_COLS = new Set([
  'is_active',
  'is_baseline',
  'identity_passed',
  'reserve_check_active',
  'below_reserve',
  'reserve_violation',
  'has_assumed_events',
  'deleted',
]);

const JSON_COLS = new Set([
  'cash_advance_config_json',
  'sensitivity_values_json',
  'payload_json',
  'overrides_json',
  'snapshot_json',
  'columns_json',
  'summary_json',
  'identity_check_json',
  'change_summary_json',
  'tags_json',
  'inflow_by_column_json',
  'outflow_by_column_json',
  'data_json',
]);

export async function transferDatabase(source: DbAdapter, target: DbAdapter): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  await target.transaction(async (tx) => {
    // Clear target in reverse FK order before copying so transfer is idempotent
    for (const table of [...TABLES_IN_ORDER].reverse()) {
      await tx.execute(`DELETE FROM ${table}`);
    }

    for (const table of TABLES_IN_ORDER) {
      const rows = await source.query<Record<string, unknown>>(`SELECT * FROM ${table}`);
      counts[table] = rows.length;
      if (rows.length === 0) continue;

      const cols = Object.keys(rows[0]);
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;

      for (const row of rows) {
        const values = cols.map((col) => {
          const val = row[col];
          if (val === null || val === undefined) return null;
          if (BOOLEAN_COLS.has(col)) {
            return val === true || val === 1 || val === '1' || val === 'true';
          }
          if (JSON_COLS.has(col)) {
            return typeof val === 'string' ? val : JSON.stringify(val);
          }
          if (val instanceof Date) {
            return val.toISOString();
          }
          return val;
        });
        await tx.execute(sql, values);
      }
    }
  });
  return counts;
}

async function main() {
  const args = process.argv.slice(2);
  const fromIdx = args.indexOf('--from');
  const toIdx = args.indexOf('--to');
  const fromDriver = ((fromIdx >= 0 ? args[fromIdx + 1] : 'sqlite') as DbDriver);
  const toDriver = ((toIdx >= 0 ? args[toIdx + 1] : 'postgres') as DbDriver);

  if (fromDriver === toDriver) {
    throw new Error(`--from (${fromDriver}) and --to (${toDriver}) must differ.`);
  }

  const config = loadConfig();
  console.log(`[yuliu:transfer] Migrating all data from ${fromDriver} -> ${toDriver}...`);
  const source = await createDb({ ...config, dbDriver: fromDriver });
  const target = await createDb({ ...config, dbDriver: toDriver });
  try {
    const counts = await transferDatabase(source, target);
    console.log('[yuliu:transfer] Transfer completed successfully:', counts);
  } finally {
    await source.close();
    await target.close();
  }
}

// Run only if invoked directly
if (process.argv[1]?.endsWith('transfer.ts') || process.argv[1]?.endsWith('transfer.js')) {
  main().catch((err) => {
    console.error('[yuliu:transfer] Failed:', err);
    process.exit(1);
  });
}
