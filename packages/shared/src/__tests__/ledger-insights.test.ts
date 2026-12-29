import { describe, expect, it } from 'vitest';
import {
  D,
  analyzeDebtPayoffRoadmap,
  auditLedgerHealth,
  calculateCashflow,
  summarizeDailyExpensesHistory,
  type Entry,
  type Ledger,
  type PrePeriod,
} from '../index.js';

function makeLedger(overrides?: Partial<Ledger>): Ledger {
  return {
    id: 'insights-ledger',
    userId: 'local',
    name: 'Insights Audit Test',
    description: '',
    startDate: '2026-12-25',
    startingCash: '0',
    paydayDay: 5,
    horizonMonths: 60,
    cashAdvanceConfig: {
      enabled: false,
      dailyRate: '0.0005',
      interestDays: 30,
      repayDelayMonths: 1,
      repayDay: 5,
      interestAppliesToWholeCardWhenCashAdvanced: false,
      applyMonths: [],
      sourceLabel: '信用卡取现',
    },
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
    ...overrides,
  };
}

const basePre: PrePeriod = {
  id: 'pre-ins',
  ledgerId: 'insights-ledger',
  startDate: '2026-12-25',
  endDate: '2027-01-05',
  actualSpent: '0',
  sensitivityValues: [],
  confirmedStatus: 'confirmed',
  notes: '',
  updatedAt: '2026-12-25T00:00:00Z',
};

function makeEntry(partial: Partial<Entry> & Pick<Entry, 'id' | 'code' | 'kind' | 'name' | 'payload'>): Entry {
  return {
    ledgerId: 'insights-ledger',
    source: '',
    isActive: true,
    confirmedStatus: 'confirmed',
    branchMode: 'certain',
    probability: 100,
    altAmount: null,
    effectiveDate: null,
    endDate: null,
    notes: '',
    sortOrder: 1,
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
    ...partial,
  };
}

describe('Ledger Health Radar, Debt Payoff Roadmap & Daily Expense Review', () => {
  it('audits real-world modeling pitfalls (cash recorded as income, 0 reserve, unbudgeted pre-period, high-APR loan, missing birthDate)', () => {
    const ledger = makeLedger({ startingCash: '0', horizonMonths: 120, birthDate: null });
    const entries: Entry[] = [
      makeEntry({
        id: 'inc-cash',
        code: 'cash',
        kind: 'income',
        name: '现金',
        payload: { subKind: 'salary', amount: '5000', frequency: 'once', date: '2026-12-29', dayOfMonth: 5 },
      }),
      makeEntry({
        id: 'inc-sal',
        code: 'sal',
        kind: 'income',
        name: '月薪',
        payload: { subKind: 'salary', amount: '12000', frequency: 'monthly', dayOfMonth: 5 },
      }),
      makeEntry({
        id: 'rec-rent',
        code: 'rent',
        kind: 'recurring',
        name: '房租',
        payload: { subKind: 'rent', amount: '2200', frequency: 'monthly', dayOfMonth: 5 },
      }),
      makeEntry({
        id: 'rec-living',
        code: 'living',
        kind: 'recurring',
        name: '生活费',
        payload: { subKind: 'living', amount: '1400', frequency: 'monthly', dayOfMonth: 5 },
      }),
      makeEntry({
        id: 'fin-hi',
        code: 'fin_hi',
        kind: 'financing',
        name: 'e招贷',
        payload: {
          principal: '10000',
          periods: 24,
          repaymentMethod: 'equal_installment',
          annualInterestRate: '16.43',
          drawdownDate: '2026-12-27',
          firstPaymentMonth: '2027-01',
          paymentDayOfMonth: 5,
          earlySettlement: { mode: 'linear_principal_waive_interest', penaltyRate: '0' },
        },
      }),
      makeEntry({
        id: 'liab-1',
        code: 'liab_1',
        kind: 'liability',
        name: '分期A',
        payload: { monthly: '1500', remainingPeriods: 10, startMonth: '2027-01', dayOfMonth: 5 },
      }),
    ];

    const calc = calculateCashflow(ledger, basePre, entries);
    const roadmap = analyzeDebtPayoffRoadmap(ledger, basePre, entries, calc);
    const health = auditLedgerHealth(ledger, basePre, entries, calc, roadmap);

    // Debt roadmap ranks high-APR e招贷 first & finds an earliest safe early payoff month with real savings
    expect(roadmap.hasDebts).toBe(true);
    expect(roadmap.items[0].entryId).toBe('fin-hi');
    expect(roadmap.items[0].isHighInterest).toBe(true);
    expect(roadmap.items[0].earliestSafePayoffMonth).not.toBeNull();
    expect(D(roadmap.items[0].earliestSafeInterestSaved ?? '0').gt(100)).toBe(true);

    // Health radar detects all 5 distinct actionable issues
    const codes = new Set(health.issues.map((i) => i.code));
    expect(codes.has('starting_cash_as_income')).toBe(true);
    expect(codes.has('zero_reserve_floor')).toBe(true);
    expect(codes.has('unbudgeted_pre_period')).toBe(true);
    expect(codes.has('high_interest_early_payoff')).toBe(true);
    expect(codes.has('long_horizon_missing_birthdate')).toBe(true);
    expect(health.status).toBe('attention');
  });

  it('summarizes multi-month daily expenses by category and recommends living budget calibration when overspending persists', () => {
    const ledger = makeLedger({
      startingCash: '10000',
      dailyExpenses: [
        { id: 'd1', date: '2026-10-05', amount: '1200', category: 'food', payMethod: 'cash', note: '餐饮', createdAt: '2026-10-05T00:00:00Z' },
        { id: 'd2', date: '2026-10-18', amount: '700', category: 'shopping', payMethod: 'credit_card', note: '购物', createdAt: '2026-10-18T00:00:00Z' },
        { id: 'd3', date: '2026-11-08', amount: '1300', category: 'food', payMethod: 'cash', note: '餐饮', createdAt: '2026-11-08T00:00:00Z' },
        { id: 'd4', date: '2026-11-22', amount: '800', category: 'transport', payMethod: 'cash', note: '出行', createdAt: '2026-11-22T00:00:00Z' },
        { id: 'd5', date: '2026-12-10', amount: '400', category: 'food', payMethod: 'cash', note: '餐饮', createdAt: '2026-12-10T00:00:00Z' },
      ],
    });
    const entries: Entry[] = [
      makeEntry({
        id: 'rec-living',
        code: 'living',
        kind: 'recurring',
        name: '生活费',
        payload: { subKind: 'living', amount: '1400', frequency: 'monthly', dayOfMonth: 5 },
      }),
    ];

    const review = summarizeDailyExpensesHistory(ledger, entries, '2026-12-29');
    expect(review.hasLogs).toBe(true);
    expect(review.months.length).toBe(3);
    expect(review.months[0].monthKey).toBe('2026-12');
    // Completed months average = (1900 + 2100) / 2 = 2000 vs 1400 budget -> suggests calibrating UP to 2000!
    expect(D(review.recentAvgMonthlySpend).toFixed(2)).toBe('2000.00');
    expect(review.calibrationDirection).toBe('up');
    expect(review.suggestedLivingBudget).toBe('2000');
    expect(review.primaryLivingEntryId).toBe('rec-living');

    const oct = review.months.find((m) => m.monthKey === '2026-10')!;
    expect(oct.categories[0].category).toBe('food');
    expect(oct.categories[0].pct).toBe(63);
    expect(D(oct.creditCardSpent).toFixed(2)).toBe('700.00');
  });
});
