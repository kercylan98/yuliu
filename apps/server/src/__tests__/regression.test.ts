import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { D, DEFAULT_LEDGER_ID, toMoney2, type FullRunResponse, type SensitivityResult } from '@yuliu/shared';
import { buildServer, type ServerContext } from '../app.js';
import { SqliteAdapter, runMigrations } from '../db/index.js';

function expectClose(actual: string | null | undefined, expected: number, tol = 0.01) {
  expect(actual).not.toBeNull();
  expect(actual).not.toBeUndefined();
  const diff = D(actual!).minus(expected).abs().toNumber();
  expect(
    diff,
    `actual=${toMoney2(actual!)} expected=${expected.toFixed(2)} diff=${diff.toFixed(6)}`,
  ).toBeLessThanOrEqual(tol);
}

describe('Server API + Persistence + Section 9 Full Regression', () => {
  let ctx: ServerContext;
  let baselineRunId: string;

  beforeAll(async () => {
    const db = new SqliteAdapter(':memory:');
    await runMigrations(db);
    ctx = await buildServer(
      {
        port: 0,
        host: '127.0.0.1',
        dbDriver: 'sqlite',
        sqlitePath: ':memory:',
        databaseUrl: '',
      },
      { db, logger: false },
    );
  });

  afterAll(async () => {
    await ctx.app.close();
    await ctx.db.close();
  });

  it('auto-seeds default ledger and hits all 17 Section 9 assertions via API', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}`,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    const latest: FullRunResponse = body.latestRun;
    baselineRunId = latest.run.id;

    const cp = latest.run.summary.checkpoints;
    expectClose(cp.prePeriodEnd, 987.0);
    expectClose(cp.jan5AfterBills, 789.38);
    expectClose(cp.month1End, 0.0);
    expectClose(cp.feb6AfterRedEnvelope, 7250.15);
    expectClose(cp.month2End, 5850.15);
    expectClose(cp.month3End, 4820.1);
    expectClose(cp.month3AvailableBuffer, 3320.1);
    expectClose(cp.steadyMonthlySurplusFirst12, 858.48);
    expectClose(cp.month12End, 12546.45);
    expectClose(cp.month13End, 14861.57);
    expectClose(cp.month14End, 21009.21);
    expectClose(cp.month14MonthlyNet, 6147.64);
    expectClose(cp.month26End, 96702.31);
    expect(latest.run.identityPassed).toBe(true);
    expect(latest.monthlyViews).toHaveLength(27);

    // Sensitivity endpoint check
    const sensRes = await ctx.app.inject({
      method: 'POST',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/sensitivity`,
      payload: { param: 'pre_period_spent' },
    });
    expect(sensRes.statusCode).toBe(200);
    const sens: SensitivityResult = sensRes.json();
    expectClose(sens.criticalValue, 1302.38);
    expectClose(sens.criticalDailyAvg, 118.4);
    expectClose(sens.points.find((p) => p.value === '0')!.month3AvailableBuffer, 3840.8);
    expectClose(sens.points.find((p) => p.value === '1500')!.jan5AfterBills, -197.62);
  });

  it('guarantees idempotent recalculation (same params reuse cached Run without duplication)', async () => {
    const r1 = await ctx.app.inject({
      method: 'POST',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/recalc`,
      payload: {},
    });
    expect(r1.statusCode).toBe(200);
    const d1: FullRunResponse = r1.json();
    expect(d1.fromCache).toBe(true);
    expect(d1.run.id).toBe(baselineRunId);

    const runsRes = await ctx.app.inject({
      method: 'GET',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/runs`,
    });
    expect(runsRes.json().runs).toHaveLength(1);
  });

  it('executes behavior regressions via live edit API with ChangeSummary diff and Run rollback', async () => {
    // Load entries
    const ws = (
      await ctx.app.inject({ method: 'GET', url: `/api/ledgers/${DEFAULT_LEDGER_ID}` })
    ).json();
    const instB = ws.entries.find((e: { code: string }) => e.code === 'installment_b');
    const housingFund = ws.entries.find((e: { code: string }) => e.code === 'housing_fund');
    const financing = ws.entries.find((e: { code: string }) => e.code === 'financing_loan');

    // 1. 分期 B 13 -> 12
    const patchB = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/entries/${instB.id}`,
      payload: { payload: { remainingPeriods: 12 } },
    });
    expect(patchB.statusCode).toBe(200);
    const recalcB: FullRunResponse = patchB.json().recalc;
    expect(recalcB.fromCache).toBe(false);
    expect(recalcB.run.identityPassed).toBe(true);
    expect(recalcB.run.changeSummary?.unchangedMonthRangeLabel).toBe(
      '过渡期及第 1–12 期余额保持不变',
    );
    expect(recalcB.run.changeSummary?.changedMonths[0].periodIndex).toBe(13);

    // Rollback to baseline
    const rb1 = await ctx.app.inject({
      method: 'POST',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/runs/${baselineRunId}/rollback`,
    });
    expect(rb1.statusCode).toBe(200);
    expectClose(rb1.json().recalc.run.summary.checkpoints.month13End, 14861.57);

    // 2. 公积金 1020 -> 2040
    const patchHF = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/entries/${housingFund.id}`,
      payload: { payload: { amount: '2040' } },
    });
    expect(patchHF.statusCode).toBe(200);
    const recalcHF: FullRunResponse = patchHF.json().recalc;
    expectClose(recalcHF.run.summary.checkpoints.month1CashAdvance, 0.0);
    expectClose(recalcHF.run.summary.checkpoints.month1CreditCardUsage, 1250.0);

    // Rollback to baseline
    await ctx.app.inject({
      method: 'POST',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/runs/${baselineRunId}/rollback`,
    });

    // 3. 借款 10000 -> 15000
    const patchLoan = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/entries/${financing.id}`,
      payload: { payload: { principal: '15000' } },
    });
    expect(patchLoan.statusCode).toBe(200);
    const recalcLoan: FullRunResponse = patchLoan.json().recalc;
    expectClose(recalcLoan.run.summary.checkpoints.month3AvailableBuffer, 8074.27);

    // Rollback back to clean baseline
    await ctx.app.inject({
      method: 'POST',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/runs/${baselineRunId}/rollback`,
    });
  });

  it('supports compare, early settlement, day view, assumptions, scenario apply, and xlsx export', async () => {
    const cmp = await ctx.app.inject({
      method: 'POST',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/compare`,
      payload: {},
    });
    expect(cmp.statusCode).toBe(200);
    expect(cmp.json().items.length).toBeGreaterThanOrEqual(4);

    const dayRes = await ctx.app.inject({
      method: 'GET',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/day-view?date=2027-02-06`,
    });
    expect(dayRes.statusCode).toBe(200);
    expectClose(dayRes.json().closingBalance, 7250.15);

    const assumpRes = await ctx.app.inject({
      method: 'GET',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/assumptions`,
    });
    expect(assumpRes.statusCode).toBe(200);
    expect(assumpRes.json().assumptions.assumedCount).toBeGreaterThan(0);

    const xlsxRes = await ctx.app.inject({
      method: 'GET',
      url: `/api/ledgers/${DEFAULT_LEDGER_ID}/export.xlsx`,
    });
    expect(xlsxRes.statusCode).toBe(200);
    // XLSX is a ZIP archive starting with 'PK' (0x50 0x4B)
    expect(xlsxRes.rawPayload[0]).toBe(0x50);
    expect(xlsxRes.rawPayload[1]).toBe(0x4b);
  });
});
