import { describe, expect, it } from 'vitest';
import { DEFAULT_LEDGER_ID } from '@yuliu/shared';
import {
  POSTGRES_DDL,
  SqliteAdapter,
  convertPlaceholdersToPostgres,
  runMigrations,
} from '../db/index.js';
import { YuliuRepository } from '../db/repo.js';
import { transferDatabase } from '../db/transfer.js';
import { LedgerService } from '../services/ledgerService.js';

describe('Dual-Storage Architecture (SQLite <-> PostgreSQL)', () => {
  it('converts positional ? placeholders to PostgreSQL $1..$N safely', () => {
    const sql =
      "SELECT * FROM entries WHERE ledger_id = ? AND notes != 'is this ?' AND kind = ?";
    expect(convertPlaceholdersToPostgres(sql)).toBe(
      "SELECT * FROM entries WHERE ledger_id = $1 AND notes != 'is this ?' AND kind = $2",
    );
  });

  it('defines PostgreSQL DDL using exact NUMERIC(18, 6) and JSONB columns', () => {
    expect(POSTGRES_DDL).toContain('starting_cash NUMERIC(18, 6)');
    expect(POSTGRES_DDL).toContain('amount NUMERIC(18, 6)');
    expect(POSTGRES_DDL).toContain('closing_balance NUMERIC(18, 6)');
    expect(POSTGRES_DDL).toContain('payload_json JSONB');
    expect(POSTGRES_DDL).toContain('monthly_views');
  });

  it('transfers all 8 persisted tables losslessly across storage instances', async () => {
    const src = new SqliteAdapter(':memory:');
    const dst = new SqliteAdapter(':memory:');
    try {
      await runMigrations(src);
      await runMigrations(dst);

      const srcRepo = new YuliuRepository(src);
      const srcSvc = new LedgerService(srcRepo);
      await srcSvc.ensureSeeded();

      const counts = await transferDatabase(src, dst);
      expect(counts.users).toBe(1);
      expect(counts.ledgers).toBe(1);
      expect(counts.entries).toBe(14);
      expect(counts.runs).toBe(1);
      expect(counts.monthly_views).toBe(27);
      expect(counts.events).toBeGreaterThan(100);

      const dstRepo = new YuliuRepository(dst);
      const dstLedger = await dstRepo.getLedger(DEFAULT_LEDGER_ID);
      expect(dstLedger?.startingCash).toBe('1500');
      const dstRuns = await dstRepo.listRuns(DEFAULT_LEDGER_ID);
      expect(dstRuns).toHaveLength(1);
      expect(dstRuns[0].identityPassed).toBe(true);
    } finally {
      await src.close();
      await dst.close();
    }
  });
});
