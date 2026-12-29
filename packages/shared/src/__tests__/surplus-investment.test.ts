import { describe, expect, it } from 'vitest';
import {
  D,
  calculateCashflow,
  calculateProbabilityBranches,
  runEntrySensitivityAnalysis,
  type Entry,
  type Ledger,
  type PrePeriod,
} from '../index.js';

function makeBaseLedger(overrides?: Partial<Ledger>): Ledger {
  return {
    id: 'surplus-inv-ledger',
    userId: 'local',
    name: 'Surplus Investment Test',
    description: '',
    startDate: '2027-01-01',
    startingCash: '10000',
    paydayDay: 5,
    horizonMonths: 6,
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
    createdAt: '2027-01-01T00:00:00Z',
    updatedAt: '2027-01-01T00:00:00Z',
    ...overrides,
  };
}

const basePre: PrePeriod = {
  id: 'pre-surplus',
  ledgerId: 'surplus-inv-ledger',
  startDate: '2027-01-01',
  endDate: '2027-01-05',
  actualSpent: '0',
  sensitivityValues: [],
  confirmedStatus: 'confirmed',
  notes: '',
  updatedAt: '2027-01-01T00:00:00Z',
};

function makeEntry(partial: Partial<Entry> & Pick<Entry, 'id' | 'code' | 'kind' | 'name' | 'payload'>): Entry {
  return {
    ledgerId: 'surplus-inv-ledger',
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
    createdAt: '2027-01-01T00:00:00Z',
    updatedAt: '2027-01-01T00:00:00Z',
    ...partial,
  };
}

function makeBaseLivingEntries(reserveAmount = '0'): Entry[] {
  const list: Entry[] = [
    makeEntry({
      id: 'inc-salary',
      code: 'salary',
      kind: 'income',
      name: '月薪',
      payload: { subKind: 'salary', amount: '10000', frequency: 'monthly', dayOfMonth: 5 },
    }),
    makeEntry({
      id: 'rec-rent',
      code: 'rent',
      kind: 'recurring',
      name: '房租',
      payload: { subKind: 'rent', amount: '3000', frequency: 'monthly', dayOfMonth: 10 },
    }),
    makeEntry({
      id: 'rec-living',
      code: 'living',
      kind: 'recurring',
      name: '生活费',
      payload: { subKind: 'living', amount: '2000', frequency: 'monthly', dayOfMonth: 15 },
    }),
  ];
  if (D(reserveAmount).gt(0)) {
    list.push(
      makeEntry({
        id: 'res-1',
        code: 'reserve',
        kind: 'reserve',
        name: '备用金',
        payload: { amount: reserveAmount, checkFrom: '2027-01-05' },
      }),
    );
  }
  return list;
}

describe('Dynamic Percentage Investment (surplus_pct & excess_cash_pct)', () => {
  it('invests exact % of monthly net surplus, skips deficit months, and scales up on bonus months', () => {
    const ledger = makeBaseLedger({ horizonMonths: 4 });
    const entries: Entry[] = [
      ...makeBaseLivingEntries(),
      // Month 2 big bill (¥6,000) -> net surplus = 10000 - 3000 - 2000 - 6000 = -1000 -> invest ¥0
      makeEntry({
        id: 'oneoff-m2',
        code: 'big_bill',
        kind: 'oneoff',
        name: '春节大额支出',
        payload: {
          subKind: 'bill',
          amount: '6000',
          date: '2027-02-12',
          canUseCreditCard: false,
          useCreditCard: false,
          refundable: false,
        },
      }),
      // Month 3 bonus (¥4,000) -> net surplus = 14000 - 5000 = 9000 -> 50% = ¥4,500
      makeEntry({
        id: 'inc-bonus-m3',
        code: 'bonus',
        kind: 'income',
        name: '项目奖金',
        payload: { subKind: 'project_bonus', amount: '4000', frequency: 'once', date: '2027-03-18', dayOfMonth: 18 },
      }),
      makeEntry({
        id: 'inv-surplus',
        code: 'inv_surplus',
        kind: 'investment',
        name: '月余宽基定投',
        payload: {
          contributionMode: 'surplus_pct',
          surplusPct: '50',
          amount: '0',
          frequency: 'monthly',
          dayOfMonth: 28,
          returnRate: '0',
          returnRatePeriod: 'annual',
          pauseWhenBelowReserve: false,
        },
      }),
    ];

    const calc = calculateCashflow(ledger, basePre, entries);
    expect(calc.identityCheck.passed).toBe(true);

    const invEvByPeriod = (p: number) =>
      calc.events
        .filter((e) => e.periodIndex === p && e.entryId === 'inv-surplus')
        .reduce((s, e) => s.plus(D(e.amount)), D('0'))
        .toFixed(2);

    expect(invEvByPeriod(1)).toBe('2500.00'); // 50% of 5000
    expect(invEvByPeriod(2)).toBe('0.00'); // deficit month -> skip cleanly
    expect(invEvByPeriod(3)).toBe('4500.00'); // 50% of 9000
    expect(invEvByPeriod(4)).toBe('2500.00'); // 50% of 5000

    const plan = calc.summary.investmentSummary?.plans.find((p) => p.entryId === 'inv-surplus');
    expect(plan?.contributionMode).toBe('surplus_pct');
    expect(plan?.surplusPct).toBe('50');
    expect(D(plan?.totalContributed ?? '0').toFixed(2)).toBe('9500.00');
    expect(plan?.pausedCount).toBe(1);
  });

  it('reconciles daily expenses: in-budget has zero impact, cash overspend reduces THIS month, card overspend reduces NEXT month', () => {
    const ledger = makeBaseLedger({
      horizonMonths: 4,
      dailyExpenses: [
        // Month 1: ¥1,200 cash (within ¥2,000 living budget -> zero impact!)
        { id: 'd1', date: '2027-01-14', amount: '1200', category: 'food', payMethod: 'cash', note: '餐饮', createdAt: '2027-01-14T00:00:00Z' },
        // Month 2: ¥3,000 cash (¥1,000 overspend hits Month 2 -> surplus drops 5000 -> 4000 -> 50% = ¥2,000)
        { id: 'd2', date: '2027-02-20', amount: '3000', category: 'shopping', payMethod: 'cash', note: '购物超支', createdAt: '2027-02-20T00:00:00Z' },
        // Month 3: ¥3,000 credit card (¥1,000 card overspend shifts to Month 4 repay!)
        { id: 'd3', date: '2027-03-20', amount: '3000', category: 'shopping', payMethod: 'credit_card', note: '刷卡超支', createdAt: '2027-03-20T00:00:00Z' },
      ],
    });
    const entries: Entry[] = [
      ...makeBaseLivingEntries(),
      makeEntry({
        id: 'inv-surplus',
        code: 'inv_surplus',
        kind: 'investment',
        name: '结余定投',
        payload: {
          contributionMode: 'surplus_pct',
          surplusPct: '50',
          amount: '0',
          frequency: 'monthly',
          dayOfMonth: 28,
          returnRate: '0',
          returnRatePeriod: 'annual',
          pauseWhenBelowReserve: false,
        },
      }),
    ];

    const calc = calculateCashflow(ledger, basePre, entries);
    expect(calc.identityCheck.passed).toBe(true);

    const invEvByPeriod = (p: number) =>
      calc.events
        .filter((e) => e.periodIndex === p && e.entryId === 'inv-surplus')
        .reduce((s, e) => s.plus(D(e.amount)), D('0'))
        .toFixed(2);

    expect(invEvByPeriod(1)).toBe('2500.00'); // In-budget -> untouched!
    expect(invEvByPeriod(2)).toBe('2000.00'); // Cash overspend -1000 -> surplus 4000 -> 50% = 2000
    expect(invEvByPeriod(3)).toBe('2500.00'); // Card overspend deferred to M4 -> M3 surplus still 5000
    expect(invEvByPeriod(4)).toBe('2000.00'); // M4 pays M3 card overspend -1000 -> surplus 4000 -> 50% = 2000
  });

  it('normalizes multi-item >100% surplus allocations, enforces cap/threshold, and trims to protect reserve', () => {
    const ledger = makeBaseLedger({ startingCash: '12000', horizonMonths: 2 });
    const entries: Entry[] = [
      ...makeBaseLivingEntries('15000'), // Reserve = 15,000; M1 cash pre-inv = 12000 + 5000 = 17,000 (headroom = 2,000!)
      makeEntry({
        id: 'inv-a',
        code: 'inv_a',
        kind: 'investment',
        name: '宽基 70%',
        payload: {
          contributionMode: 'surplus_pct',
          surplusPct: '70',
          amount: '0',
          frequency: 'monthly',
          dayOfMonth: 28,
          returnRate: '0',
          returnRatePeriod: 'annual',
          pauseWhenBelowReserve: true,
        },
      }),
      makeEntry({
        id: 'inv-b',
        code: 'inv_b',
        kind: 'investment',
        name: '黄金 50%',
        payload: {
          contributionMode: 'surplus_pct',
          surplusPct: '50',
          monthlyCap: '1500',
          monthlyMinThreshold: '500',
          amount: '0',
          frequency: 'monthly',
          dayOfMonth: 28,
          returnRate: '0',
          returnRatePeriod: 'annual',
          pauseWhenBelowReserve: true,
        },
      }),
    ];

    const calc = calculateCashflow(ledger, basePre, entries);
    expect(calc.identityCheck.passed).toBe(true);
    // Closing cash never breaches ¥15,000 reserve!
    expect(D(calc.monthlyViews[1].closingBalance).gte('15000')).toBe(true);
    expect(D(calc.monthlyViews[2].closingBalance).gte('15000')).toBe(true);

    // Month 2: opening 15000 + surplus 5000 = 20000 (headroom 5000).
    // 70% + 50% = 120% -> scaled to 58.333% (2916.66) and 41.667% (2083.33 -> capped at 1500)
    const m2A = calc.events.find((e) => e.periodIndex === 2 && e.entryId === 'inv-a');
    const m2B = calc.events.find((e) => e.periodIndex === 2 && e.entryId === 'inv-b');
    expect(D(m2A?.amount ?? '0').toFixed(2)).toBe('2916.66');
    expect(D(m2B?.amount ?? '0').toFixed(2)).toBe('1500.00');
  });

  it('sweeps excess cash above reserve (excess_cash_pct) only after reserve is filled', () => {
    const ledger = makeBaseLedger({ startingCash: '5000', horizonMonths: 4 });
    const entries: Entry[] = [
      ...makeBaseLivingEntries('18000'), // Starting 5k, +5k/mo -> M1=10k, M2=15k, M3=20k (+2k excess!)
      makeEntry({
        id: 'inv-sweep',
        code: 'inv_sweep',
        kind: 'investment',
        name: '超备用金自动归集',
        payload: {
          contributionMode: 'excess_cash_pct',
          surplusPct: '80',
          amount: '0',
          frequency: 'monthly',
          dayOfMonth: 28,
          returnRate: '0',
          returnRatePeriod: 'annual',
          pauseWhenBelowReserve: true,
        },
      }),
    ];

    const calc = calculateCashflow(ledger, basePre, entries);
    expect(calc.identityCheck.passed).toBe(true);

    const sweepByPeriod = (p: number) =>
      calc.events
        .filter((e) => e.periodIndex === p && e.entryId === 'inv-sweep')
        .reduce((s, e) => s.plus(D(e.amount)), D('0'))
        .toFixed(2);

    expect(sweepByPeriod(1)).toBe('0.00'); // 10k < 18k reserve
    expect(sweepByPeriod(2)).toBe('0.00'); // 15k < 18k reserve
    expect(sweepByPeriod(3)).toBe('1600.00'); // (20k - 18k) * 80% = 1600; closing = 18400
    expect(D(calc.monthlyViews[3].closingBalance).toFixed(2)).toBe('18400.00');
    // M4 pre-sweep = 18400 + 5000 = 23400 -> excess 5400 * 80% = 4320; closing = 19080
    expect(sweepByPeriod(4)).toBe('4320.00');
    expect(D(calc.monthlyViews[4].closingBalance).toFixed(2)).toBe('19080.00');
  });

  it('supports choice branches and percentage sensitivity scanning on surplus_pct investments', () => {
    const ledger = makeBaseLedger({ horizonMonths: 6 });
    const entries: Entry[] = [
      ...makeBaseLivingEntries(),
      makeEntry({
        id: 'inv-choice',
        code: 'inv_choice',
        kind: 'investment',
        name: '余钱定投抉择',
        branchMode: 'choice',
        probability: 50,
        payload: {
          contributionMode: 'surplus_pct',
          surplusPct: '60',
          amount: '0',
          frequency: 'monthly',
          dayOfMonth: 28,
          returnRate: '8',
          returnRatePeriod: 'annual',
          pauseWhenBelowReserve: true,
        },
      }),
    ];

    const report = calculateProbabilityBranches(ledger, basePre, entries);
    expect(report.hasBranches).toBe(true);
    expect(report.hasChoiceBranches).toBe(true);
    expect(report.decisionComparisons.length).toBe(1);
    expect(D(report.decisionComparisons[0].finalNetWorthDelta).gt(0)).toBe(true);

    const sens = runEntrySensitivityAnalysis(ledger, basePre, entries, 'inv-choice');
    expect(sens).not.toBeNull();
    expect(sens!.unit).toBe('%');
    expect(sens!.points.some((p) => p.value === '60')).toBe(true);
  });
});
