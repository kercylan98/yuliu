import { describe, expect, it } from 'vitest';
import {
  D,
  LIFE_TEMPLATES,
  buildLifeTemplate,
  calculateCashflow,
  calculateEarlySettlement,
  calculateProbabilityBranches,
  compareScenarios,
  computeChangeSummary,
  computeEntryPreviewSeries,
  computeInvestmentRates,
  createSeedBundle,
  deflateByInflation,
  getDayView,
  runSensitivityAnalysis,
  toMoney2,
} from '../index.js';

function expectClose(actual: string | null | undefined, expected: number, tol = 0.01) {
  expect(actual, `expected value near ${expected}`).not.toBeNull();
  expect(actual, `expected value near ${expected}`).not.toBeUndefined();
  const diff = D(actual!).minus(expected).abs().toNumber();
  expect(
    diff,
    `actual=${toMoney2(actual!)} expected=${expected.toFixed(2)} diff=${diff.toFixed(6)}`,
  ).toBeLessThanOrEqual(tol);
}

describe('Section 9: Seed Data & Exact Regression Assertions', () => {
  const { ledger, prePeriod, entries, scenarios } = createSeedBundle();
  const baseResult = calculateCashflow(ledger, prePeriod, entries);

  it('passes all 17 exact Section 9 regression assertions within 0.01 tolerance', () => {
    const { summary, monthlyViews, identityCheck } = baseResult;
    const cp = summary.checkpoints;

    // 1. 过渡期期末 = 第 1 月期初 = 987.00
    expectClose(cp.prePeriodEnd, 987.0);
    expectClose(monthlyViews[0].closingBalance, 987.0);
    expectClose(monthlyViews[1].openingBalance, 987.0);

    // 2. 1/5 全额还清账单后 = 789.38
    expectClose(cp.jan5AfterBills, 789.38);

    // 3. 第 1 月月末余额 = 0.00
    expectClose(cp.month1End, 0.0);

    // 4. 2/5 提款后、2/6 发红包后 = 7250.15
    expectClose(cp.feb6AfterRedEnvelope, 7250.15);

    // 5. 第 2 月月末 = 5850.15
    expectClose(cp.month2End, 5850.15);

    // 6. 第 3 月月末（全程最低）= 4820.10
    expectClose(cp.month3End, 4820.1);
    expectClose(summary.globalMinBalance, 4820.1);
    expect(summary.globalMinPeriodIndex).toBe(3);

    // 7. 第 3 月可动用缓冲 = 3320.10
    expectClose(cp.month3AvailableBuffer, 3320.1);
    expectClose(summary.globalMinAvailableBuffer, 3320.1);

    // 8. 前 12 月稳态月结余 = 858.48
    expectClose(cp.steadyMonthlySurplusFirst12, 858.48);

    // 9. 第 12 月月末 = 12546.45
    expectClose(cp.month12End, 12546.45);

    // 10. 第 13 月月末 = 14861.57
    expectClose(cp.month13End, 14861.57);

    // 11. 第 14 月月末 = 21009.21
    expectClose(cp.month14End, 21009.21);

    // 12. 第 14 月后月净 = +6147.64
    expectClose(cp.month14MonthlyNet, 6147.64);

    // 13. 第 26 月月末 = 96702.31
    expectClose(cp.month26End, 96702.31);
    expectClose(summary.finalBalance, 96702.31);

    // 14. 逐期恒等式：过渡期 + 26 期全部通过
    expect(identityCheck.passed).toBe(true);
    expect(identityCheck.failedPeriods).toHaveLength(0);
    expect(identityCheck.totalPeriods).toBe(27); // Period 0 (PRE) + 26 months
  });

  it('passes pre-period spending sensitivity thresholds (critical X=1302.38, X=0 -> 3840.80, X=1500 -> -197.62)', () => {
    const sens = runSensitivityAnalysis(ledger, prePeriod, entries, 'pre_period_spent');

    // 15. 过渡期花费敏感度临界 X = 1302.38（日均 118.40）
    expectClose(sens.criticalValue, 1302.38);
    expectClose(sens.criticalDailyAvg, 118.4);

    // 16. X=0 时第 3 月可动用 = 3840.80
    const p0 = sens.points.find((p) => p.value === '0');
    expect(p0).toBeDefined();
    expectClose(p0!.month3AvailableBuffer, 3840.8);

    // 17. X=1500 时 1/5 差额 = -197.62
    const p1500 = sens.points.find((p) => p.value === '1500');
    expect(p1500).toBeDefined();
    expectClose(p1500!.jan5AfterBills, -197.62);
    expect(p1500!.breachesZero).toBe(true);
  });

  it('Behavior regression 1: 分期 B 剩余期数 13 → 12 outputs exact changed vs unchanged items', () => {
    const updated = calculateCashflow(ledger, prePeriod, entries, {
      overrides: {
        entryOverrides: [
          { entryCode: 'installment_b', payloadPatch: { remainingPeriods: 12 } },
        ],
      },
    });
    expect(updated.identityCheck.passed).toBe(true);

    const diff = computeChangeSummary(
      'run-base',
      '2026-12-25T00:00:00Z',
      baseResult.summary,
      baseResult.monthlyViews,
      updated.summary,
      updated.monthlyViews,
    );

    // Months 0..12 must be completely unchanged!
    expect(diff.unchangedMonthRangeLabel).toBe('过渡期及第 1–12 期余额保持不变');
    expect(diff.changedMonths[0].periodIndex).toBe(13);
    expectClose(diff.changedMonths[0].delta, 3832.53);
    expectClose(updated.summary.checkpoints.month13End, 14861.57 + 3832.53);
    expectClose(updated.summary.checkpoints.month26End, 96702.31 + 3832.53);

    // Global min (Month 3) must remain unchanged!
    expect(diff.unchangedItems.some((u) => u.key === 'globalMinAvailableBuffer')).toBe(true);
    expect(diff.changedItems.some((c) => c.key === 'month13End')).toBe(true);

    // Turning points automatically merge into Month 13 (1456.63 + 3832.53 = 5289.16)
    const tp13 = updated.summary.turningPoints.find((t) => t.periodIndex === 13);
    expect(tp13).toBeDefined();
    expectClose(tp13!.releasedAmount, 5289.16);
  });

  it('Behavior regression 2: 公积金 1020 → 2040 drops Month 1 cash advance to 0 and CC usage to 1250', () => {
    const updated = calculateCashflow(ledger, prePeriod, entries, {
      overrides: {
        entryOverrides: [
          { entryCode: 'housing_fund', payloadPatch: { amount: '2040' } },
        ],
      },
    });
    expect(updated.identityCheck.passed).toBe(true);
    expectClose(updated.summary.checkpoints.month1CashAdvance, 0.0);
    expectClose(updated.summary.checkpoints.month1CreditCardUsage, 1250.0);
    expectClose(updated.summary.totalCashAdvanceInterest, 0.0);
    // Month 1 closing should now be positive: 789.38 + 1020 - 1400 = 409.38
    expectClose(updated.summary.checkpoints.month1End, 409.38);
  });

  it('Behavior regression 3: 借款 10000 → 15000 sets Month 3 available buffer to 8074.27', () => {
    const updated = calculateCashflow(ledger, prePeriod, entries, {
      overrides: {
        entryOverrides: [
          { entryCode: 'financing_loan', payloadPatch: { principal: '15000' } },
        ],
      },
    });
    expect(updated.identityCheck.passed).toBe(true);
    expectClose(updated.summary.checkpoints.month3AvailableBuffer, 8074.27);
    expectClose(updated.summary.globalMinAvailableBuffer, 8074.27);
    expectClose(updated.summary.totalFinancingMonthlyPayment, 737.5);
  });

  it('automatically detects turning points (M13: 1456.63, M14: 3832.53, M25: 960.69)', () => {
    const tps = baseResult.summary.turningPoints;
    expect(tps.map((t) => t.periodIndex)).toEqual([13, 14, 25]);
    expectClose(tps[0].releasedAmount, 1456.63);
    expectClose(tps[1].releasedAmount, 3832.53);
    expectClose(tps[1].cumulativeReleased, 5289.16);
    expectClose(tps[1].monthlyNetAfter, 6147.64);
    expectClose(tps[2].releasedAmount, 960.69);
  });

  it('supports early settlement quote, scenario comparison, and intraday day view', () => {
    const loanEntry = entries.find((e) => e.code === 'financing_loan')!;
    const quote = calculateEarlySettlement(baseResult, entries, loanEntry.id, '2028-02');
    expect(quote).not.toBeNull();
    // 2027-03 to 2028-02 is 12 periods paid, 12 remaining out of 24
    expect(quote!.periodsPaid).toBe(12);
    expect(quote!.periodsRemaining).toBe(12);
    expectClose(quote!.remainingPrincipal, 5000.0);
    expectClose(quote!.paidInterest, 900.0);
    expectClose(quote!.savedInterest, 900.0);
    expectClose(quote!.balanceAfterSettlement, 21009.21 - 5000.0);

    const compared = compareScenarios(ledger, prePeriod, entries, scenarios);
    expect(compared.length).toBe(scenarios.length);
    const sc15k = compared.find((c) => c.scenarioName === '借 15000')!;
    expectClose(sc15k.globalMinAvailableBuffer, 8074.27);

    const dayFeb6 = getDayView(baseResult, '2027-02-06');
    expectClose(dayFeb6.closingBalance, 7250.15);
    expect(dayFeb6.reserveCheckActive).toBe(true);
    expect(dayFeb6.events.some((e) => e.title.includes('春节红包'))).toBe(true);

    // Reserve check before 2027-02-06 must NOT flag violation
    expect(baseResult.monthlyViews[1].reserveCheckActive).toBe(false);
    expect(baseResult.monthlyViews[1].belowReserve).toBe(true);
    expect(baseResult.monthlyViews[1].reserveViolation).toBe(false);
  });

  it('computes exact probability branches when entries have 0 < probability < 100', () => {
    const modEntries = structuredClone(entries);
    const bonus = modEntries.find((e) => e.code === 'bonus_13')!;
    bonus.probability = 60; // 60% chance of 13095, 40% chance of 0
    const loan = modEntries.find((e) => e.code === 'financing_loan')!;
    loan.probability = 70; // 70% chance of 10000 loan, 30% chance of 0

    const report = calculateProbabilityBranches(ledger, prePeriod, modEntries);
    expect(report.hasBranches).toBe(true);
    expect(report.branchCount).toBe(4);
    expect(report.factors).toHaveLength(2);
    // Probabilities sum to 1.0 (0.42 + 0.28 + 0.18 + 0.12 = 1.0)
    const sumProb = report.branches.reduce((s, b) => s + b.probability, 0);
    expect(Math.abs(sumProb - 1)).toBeLessThan(1e-9);
    // Optimistic min buffer must exceed pessimistic min buffer
    expect(
      D(report.optimisticMinAvailableBuffer).gt(D(report.pessimisticMinAvailableBuffer)),
    ).toBe(true);
    // Expected monthly curve has same length as monthly views
    expect(report.expectedMonthly).toHaveLength(27);
  });

  it('executes dated entries inside Period 0 (pre-period) for both cash and credit-card modes', () => {
    const simpleLedger = { ...ledger, startingCash: '1212', horizonMonths: 6 };
    const simplePre = { ...prePeriod, startDate: '2026-12-25', endDate: '2027-01-05', actualSpent: '0' };
    const reserveOnly = entries.filter((e) => e.kind === 'reserve');

    // 1. Direct cash one-off of 22222 on 2026-12-25 (startDate inside pre-period)
    const cashOneoff = {
      id: 'e-pre-cash',
      ledgerId: simpleLedger.id,
      code: 'pre_cash_test',
      kind: 'oneoff' as const,
      name: '测试大额',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 100,
      payload: {
        subKind: 'other' as const,
        amount: '22222',
        date: '2026-12-25',
        canUseCreditCard: false,
        useCreditCard: false,
        creditCardRepayMonth: null,
        creditCardRepayDay: 5,
        refundable: false,
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };
    const resCash = calculateCashflow(simpleLedger, simplePre, [...reserveOnly, cashOneoff]);
    expect(resCash.identityCheck.passed).toBe(true);
    expectClose(resCash.monthlyViews[0].closingBalance, 1212 - 22222);
    expectClose(resCash.summary.finalBalance, 1212 - 22222);

    // 2. Credit-card one-off of 22222 on 2026-12-25 with null repayMonth -> auto-schedules into 2027-01
    const cardOneoff = {
      ...cashOneoff,
      id: 'e-pre-card',
      code: 'pre_card_test',
      payload: {
        ...cashOneoff.payload,
        canUseCreditCard: true,
        useCreditCard: true,
        creditCardRepayMonth: null,
      },
    };
    const resCard = calculateCashflow(simpleLedger, simplePre, [...reserveOnly, cardOneoff]);
    expect(resCard.identityCheck.passed).toBe(true);
    expectClose(resCard.monthlyViews[0].closingBalance, 1212);
    expectClose(resCard.monthlyViews[0].endingFinancingDebt, 22222);
    expectClose(resCard.monthlyViews[1].closingBalance, 1212 - 22222);
    expectClose(resCard.summary.finalBalance, 1212 - 22222);
  });

  it('supports 6-120 month horizon and compounding DCA investments with monthly/annual rates & goal tracking', () => {
    const rAnnual = computeInvestmentRates('12', 'annual');
    expectClose(rAnnual.effectiveAnnualRatePct, 12.0);
    expectClose(rAnnual.effectiveMonthlyRatePct, 0.95);

    const rMonthly = computeInvestmentRates('1', 'monthly');
    expectClose(rMonthly.effectiveMonthlyRatePct, 1.0);
    expectClose(rMonthly.effectiveAnnualRatePct, 12.68);

    const longLedger = { ...ledger, startingCash: '10000', horizonMonths: 120 };
    const simplePre = { ...prePeriod, actualSpent: '0' };
    const salaryOnly = entries.filter((e) => e.code === 'salary');
    const dcaEntry = {
      id: 'inv-monthly-1',
      ledgerId: longLedger.id,
      code: 'inv_index_fund',
      kind: 'investment' as const,
      name: '沪深300定投',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 200,
      payload: {
        amount: '2000',
        frequency: 'monthly' as const,
        dayOfMonth: 10,
        startMonth: '2027-01',
        endMonth: null,
        initialPrincipal: '20000',
        returnRate: '8',
        returnRatePeriod: 'annual' as const,
        targetAmount: '200000',
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };
    const yearlyEntry = {
      ...dcaEntry,
      id: 'inv-yearly-1',
      code: 'inv_yearly_bond',
      name: '年度储蓄国债',
      payload: {
        amount: '12000',
        frequency: 'yearly' as const,
        dayOfMonth: 15,
        investMonth: 3,
        startMonth: '2027-01',
        endMonth: null,
        initialPrincipal: '0',
        returnRate: '0.3',
        returnRatePeriod: 'monthly' as const,
        targetAmount: '150000',
      },
    };

    const res = calculateCashflow(longLedger, simplePre, [...salaryOnly, dcaEntry, yearlyEntry]);
    expect(res.identityCheck.passed).toBe(true);
    expect(res.monthlyViews).toHaveLength(121);
    const inv = res.summary.investmentSummary!;
    expect(inv.hasInvestments).toBe(true);
    expect(inv.plans).toHaveLength(2);
    expectClose(inv.totalPrincipal, 380000);
    expect(D(inv.totalGain).gt(100000)).toBe(true);
    expect(D(inv.totalEndingBalance).gt(D(inv.totalPrincipal))).toBe(true);
    const plan1 = inv.plans.find((p) => p.entryCode === 'inv_index_fund')!;
    expect(plan1.targetReachedPeriod).not.toBeNull();
    expect(plan1.targetReachedPeriod!).toBeGreaterThan(50);
    expect(plan1.targetReachedPeriod!).toBeLessThan(80);
    expectClose(
      res.summary.finalNetWorth!,
      D(res.summary.finalBalance).plus(D(inv.totalEndingBalance)).toNumber(),
    );
  });

  it('supports multi-stage growth/decline rates for both income and investment across 20-year (240m) horizon', () => {
    const longLedger = { ...ledger, startingCash: '10000', horizonMonths: 252 };
    const simplePre = { ...prePeriod, actualSpent: '0' };

    const multiStageIncome = {
      id: 'inc-staged',
      ledgerId: longLedger.id,
      code: 'salary_staged',
      kind: 'income' as const,
      name: '职业生命周期工资',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 10,
      payload: {
        subKind: 'salary' as const,
        amount: '10000',
        frequency: 'monthly' as const,
        dayOfMonth: 5,
        growthStages: [
          { id: 's1', fromMonth: 1, toMonth: 120, rate: '10', period: 'annual' as const },
          { id: 's2', fromMonth: 121, toMonth: 180, rate: '0', period: 'annual' as const },
          { id: 's3', fromMonth: 181, toMonth: 240, rate: '-10', period: 'annual' as const },
          { id: 's4', fromMonth: 241, toMonth: null, rate: '0', period: 'annual' as const },
        ],
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };

    const multiStageInv = {
      id: 'inv-staged',
      ledgerId: longLedger.id,
      code: 'inv_staged',
      kind: 'investment' as const,
      name: '多阶段基金定投',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 20,
      payload: {
        amount: '0',
        frequency: 'monthly' as const,
        dayOfMonth: 10,
        startMonth: '2027-01',
        endMonth: null,
        initialPrincipal: '100000',
        returnRate: '8',
        returnRatePeriod: 'annual' as const,
        returnStages: [
          { id: 'i1', fromMonth: 1, toMonth: 120, rate: '10', period: 'annual' as const },
          { id: 'i2', fromMonth: 121, toMonth: 180, rate: '0', period: 'annual' as const },
          { id: 'i3', fromMonth: 181, toMonth: 240, rate: '-10', period: 'annual' as const },
          { id: 'i4', fromMonth: 241, toMonth: null, rate: '0', period: 'annual' as const },
        ],
        targetAmount: '250000',
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };

    const res = calculateCashflow(longLedger, simplePre, [multiStageIncome, multiStageInv]);
    expect(res.identityCheck.passed).toBe(true);
    expect(res.monthlyViews).toHaveLength(253);

    // Income checkpoints
    expectClose(res.monthlyViews[1].ownInflowTotal, 10000);
    expectClose(res.monthlyViews[13].ownInflowTotal, 11000);
    expectClose(res.monthlyViews[121].ownInflowTotal, 10000 * Math.pow(1.1, 10));
    expectClose(res.monthlyViews[181].ownInflowTotal, 10000 * Math.pow(1.1, 10));
    expectClose(
      res.monthlyViews[241].ownInflowTotal,
      10000 * Math.pow(1.1, 10) * Math.pow(0.9, 5),
    );
    expectClose(
      res.monthlyViews[252].ownInflowTotal,
      10000 * Math.pow(1.1, 10) * Math.pow(0.9, 5),
    );

    // Investment checkpoints (100k initial, 0 monthly contribution)
    expectClose(res.monthlyViews[120].endingInvestmentBalance, 100000 * Math.pow(1.1, 10));
    expectClose(res.monthlyViews[180].endingInvestmentBalance, 100000 * Math.pow(1.1, 10));
    expectClose(
      res.monthlyViews[240].endingInvestmentBalance,
      100000 * Math.pow(1.1, 10) * Math.pow(0.9, 5),
    );
    expectClose(
      res.monthlyViews[252].endingInvestmentBalance,
      100000 * Math.pow(1.1, 10) * Math.pow(0.9, 5),
    );
    const plan = res.summary.investmentSummary!.plans[0];
    expect(plan.stageCount).toBe(4);
    expect(plan.targetReachedPeriod).toBeGreaterThan(110);
    expect(plan.targetReachedPeriod).toBeLessThanOrEqual(120);
  });

  it('supports recurring expense stages, DCA cash-reserve pause guard, withdrawal cashflow return, and inflation deflation', () => {
    // 1. Inflation deflation math: 100,000 in 10 years at 2.5% inflation -> 100000 / 1.025^10 = 78119.84
    expectClose(deflateByInflation('100000', 120, '2.5'), 100000 / Math.pow(1.025, 10));

    // 2. Recurring multi-stage expense + DCA cash-guard + withdrawal phase
    const testLedger = { ...ledger, startingCash: '2000', horizonMonths: 24 };
    const simplePre = { ...prePeriod, actualSpent: '0' };
    const reserve = {
      id: 'r-1',
      ledgerId: testLedger.id,
      code: 'res_main',
      kind: 'reserve' as const,
      name: '备用金',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 1,
      payload: { amount: '1500', checkFrom: '2027-01-01' },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };
    const stagedRent = {
      id: 'rec-rent',
      ledgerId: testLedger.id,
      code: 'rent_staged',
      kind: 'recurring' as const,
      name: '递增房租',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 10,
      payload: {
        subKind: 'rent' as const,
        amount: '2000',
        dayOfMonth: 5,
        growthStages: [{ id: 'rs1', fromMonth: 1, toMonth: null, rate: '10', period: 'annual' as const }],
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };
    const flatSalary = {
      id: 'inc-sal',
      ledgerId: testLedger.id,
      code: 'sal_flat',
      kind: 'income' as const,
      name: '工资',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 5,
      payload: { subKind: 'salary' as const, amount: '2500', frequency: 'monthly' as const, dayOfMonth: 5 },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };
    const guardedDca = {
      id: 'inv-guard',
      ledgerId: testLedger.id,
      code: 'dca_guard',
      kind: 'investment' as const,
      name: '安全定投+提取',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 20,
      payload: {
        amount: '2000', // Would breach reserve 1500 in early months!
        frequency: 'monthly' as const,
        dayOfMonth: 10,
        startMonth: '2027-01',
        endMonth: null,
        initialPrincipal: '50000',
        returnRate: '0',
        returnRatePeriod: 'annual' as const,
        pauseWhenBelowReserve: true,
        withdrawalMode: 'fixed' as const,
        withdrawalStartMonth: '2028-01', // Month 13 onwards: withdraw 1000/mo back into cash!
        withdrawalAmount: '1000',
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };

    const res = calculateCashflow(testLedger, simplePre, [reserve, flatSalary, stagedRent, guardedDca]);
    expect(res.identityCheck.passed).toBe(true);
    // Rent M1 = 2000, M13 (after 1 year at +10%) = 2200
    expectClose(res.monthlyViews[1].outflowByColumn['out_rent_staged'], 2000);
    expectClose(res.monthlyViews[13].outflowByColumn['out_rent_staged'], 2200);
    // Guarded DCA paused during early low-cash months so cash never dips below 1500!
    expect(D(res.summary.globalMinBalance).gte(1500)).toBe(true);
    const invPlan = res.summary.investmentSummary!.plans[0];
    expect(invPlan.pausedCount).toBeGreaterThan(0);
    // Withdrawal phase M13..M24 (12 months x 1000 = 12,000) returned to cash!
    expectClose(invPlan.totalWithdrawn, 12000);
    expectClose(res.monthlyViews[13].inflowByColumn['in_inv_dca_guard'], 1000);
  });

  it('supports deep 6-type staged planning: tiered DCA + market shock/topup/redeem, quarterly/yearly cadence, liability prepayment, oneoff milestones + price growth, financing settlement, and entry sparkline preview', () => {
    const testLedger = {
      ...ledger,
      startingCash: '100000',
      horizonMonths: 24,
      cashAdvanceConfig: { ...ledger.cashAdvanceConfig, enabled: false },
    };
    const simplePre = { ...prePeriod, actualSpent: '0' };
    const mk = (id: string, kind: any, name: string, payload: any) => ({
      id,
      ledgerId: testLedger.id,
      code: id,
      kind,
      name,
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed' as const,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 10,
      payload,
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    });

    // 1. Income: quarterly bonus (Mar/Jun/Sep/Dec) + tiered salary (Y1 10k -> Y2 15k)
    const salary = mk('sal_tier', 'income', '阶梯工资', {
      subKind: 'salary',
      amount: '10000',
      frequency: 'monthly',
      dayOfMonth: 5,
      amountStages: [
        { id: 'a1', fromMonth: 1, toMonth: 12, mode: 'fixed', amount: '10000' },
        { id: 'a2', fromMonth: 13, toMonth: null, mode: 'fixed', amount: '15000' },
      ],
    });
    const qBonus = mk('q_bonus', 'income', '季度绩效', {
      subKind: 'bonus',
      amount: '6000',
      frequency: 'quarterly',
      payMonth: 3,
      dayOfMonth: 25,
    });
    // 2. Recurring: yearly car insurance in March
    const yrIns = mk('yr_ins', 'recurring', '年度车险', {
      subKind: 'other',
      amount: '4000',
      frequency: 'yearly',
      chargeMonth: 3,
      dayOfMonth: 10,
    });
    // 3. Liability: 12 periods x 2000 = 24000, prepay 10000 in M3 shorten_term -> drops remaining periods!
    const loanInst = mk('inst_prep', 'liability', '分期提前还', {
      monthly: '2000',
      remainingPeriods: 12,
      startMonth: '2027-01',
      dayOfMonth: 10,
      prepayments: [{ id: 'p1', month: '2027-03', amount: '10000', mode: 'shorten_term' }],
    });
    // 4. Oneoff: split milestones (deposit + final) with 0% growth
    const carBuy = mk('car_ms', 'oneoff', '分笔购车', {
      subKind: 'other',
      amount: '30000',
      date: '2027-04-10',
      canUseCreditCard: false,
      useCreditCard: false,
      refundable: false,
      milestones: [
        { id: 'm1', date: '2027-04-10', amount: '10000', label: '定金' },
        { id: 'm2', date: '2027-06-10', amount: '20000', label: '尾款' },
      ],
    });
    // 5. Financing: interest_only 12000 at 12% APR (1%/mo = 120), first 2 months interest-free, settled in M4!
    const bridgeLoan = mk('fin_io', 'financing', '先息后本过桥', {
      principal: '12000',
      periods: 12,
      repaymentMethod: 'interest_only',
      annualInterestRate: '12',
      interestFreeMonths: 2,
      plannedSettlementMonth: '2027-04',
      drawdownDate: '2027-01-05',
      firstPaymentMonth: '2027-01',
      paymentDayOfMonth: 20,
      earlySettlement: { mode: 'linear_principal_waive_interest', penaltyRate: '0' },
    });
    // 6. Investment: tiered contribution (M1-M6: 2000, M7-M12: 5000, M13+: 0 pause) + M6 shock -50% + M7 topup 10000 + M10 redeem 5000
    const tieredInv = mk('inv_tier', 'investment', '阶梯定投', {
      amount: '2000',
      frequency: 'monthly',
      dayOfMonth: 15,
      initialPrincipal: '20000',
      returnRate: '0',
      returnRatePeriod: 'annual',
      contributionStages: [
        { id: 'c1', fromMonth: 1, toMonth: 6, mode: 'fixed', amount: '2000' },
        { id: 'c2', fromMonth: 7, toMonth: 12, mode: 'fixed', amount: '5000' },
        { id: 'c3', fromMonth: 13, toMonth: null, mode: 'fixed', amount: '0' },
      ],
      oneoffEvents: [
        { id: 'e1', month: '2027-06', kind: 'shock', shockPct: '-50', label: '腰斩压测' },
        { id: 'e2', month: '2027-07', kind: 'topup', amount: '10000', label: '抄底加仓' },
        { id: 'e3', month: '2027-10', kind: 'redeem', amount: '5000', label: '部分止盈' },
      ],
    });

    const res = calculateCashflow(testLedger, simplePre, [
      salary,
      qBonus,
      yrIns,
      loanInst,
      carBuy,
      bridgeLoan,
      tieredInv,
    ]);
    expect(res.identityCheck.passed).toBe(true);
    // Salary jumped to 15000 in M13
    expectClose(res.monthlyViews[1].inflowByColumn['in_sal_tier'], 10000);
    expectClose(res.monthlyViews[13].inflowByColumn['in_sal_tier'], 15000);
    // Quarterly bonus fired in M3 & M6, not M2
    expect(res.monthlyViews[2].inflowByColumn['in_q_bonus']).toBeUndefined();
    expectClose(res.monthlyViews[3].inflowByColumn['in_q_bonus'], 6000);
    expectClose(res.monthlyViews[6].inflowByColumn['in_q_bonus'], 6000);
    // Yearly insurance fired in M3 & M15 only
    expectClose(res.monthlyViews[3].outflowByColumn['out_yr_ins'], 4000);
    expectClose(res.monthlyViews[15].outflowByColumn['out_yr_ins'], 4000);
    expect(res.monthlyViews[4].outflowByColumn['out_yr_ins']).toBeUndefined();
    // Liability shortened from 12 periods to 7 periods after 10k prepayment in M3 (24000 total paid cleanly!)
    expect(res.monthlyViews[8].outflowByColumn['out_inst_prep']).toBeUndefined();
    // Oneoff milestones fired in M4 (10k) and M6 (20k)
    expectClose(res.monthlyViews[4].outflowByColumn['out_car_ms'], 10000);
    expectClose(res.monthlyViews[6].outflowByColumn['out_car_ms'], 20000);
    // Financing interest-free M1-M2 (0), M3 interest 120, M4 settled 12000, M5+ = 0
    expect(res.monthlyViews[1].outflowByColumn['out_fin_io']).toBeUndefined();
    expectClose(res.monthlyViews[3].outflowByColumn['out_fin_io'], 120);
    expectClose(res.monthlyViews[4].outflowByColumn['out_fin_io'], 12000);
    expect(res.monthlyViews[5].outflowByColumn['out_fin_io']).toBeUndefined();
    // Investment: before M6 shock (init 20k + 5*2k = 30k) -> shock -50% = 15k + M6 2k = 17k -> M7 +5k +10k topup = 32k -> M8..M12 +25k -5k redeem(M10) = 52k
    expectClose(res.monthlyViews[6].endingInvestmentBalance, 17000);
    expectClose(res.monthlyViews[7].endingInvestmentBalance, 32000);
    expectClose(res.monthlyViews[12].endingInvestmentBalance, 52000);
    expectClose(res.monthlyViews[13].endingInvestmentBalance, 52000); // paused M13+
    // Milestones auto-populated (min_cash, debt_free, loan_settled)
    expect(res.summary.milestones?.some((m) => m.kind === 'loan_settled')).toBe(true);
    expect(res.summary.milestones?.some((m) => m.kind === 'debt_free')).toBe(true);
    // Fast single-entry preview series works cleanly
    const preview = computeEntryPreviewSeries(tieredInv, testLedger, simplePre);
    expect(preview).toHaveLength(24);
    expectClose(preview[11].portfolioValue, 52000);
  });

  it('all 4 consumer life templates build cleanly and pass strict cashflow identity checks', () => {
    for (const tpl of LIFE_TEMPLATES) {
      const bundle = buildLifeTemplate(tpl.id, `tpl-${tpl.id}`);
      expect(Boolean(bundle.ledger.birthDate), `Template ${tpl.id} should define birthDate`).toBe(true);
      const res = calculateCashflow(bundle.ledger, bundle.prePeriod, bundle.entries);
      expect(res.identityCheck.passed, `Template ${tpl.id} failed identity check`).toBe(true);
      expect(res.monthlyViews.length).toBe(tpl.horizonMonths + 1);
      const prob = calculateProbabilityBranches(bundle.ledger, bundle.prePeriod, bundle.entries, {
        baseCalc: res,
      });
      expect(prob.branchCount).toBeGreaterThanOrEqual(1);
      if (tpl.id === 'family_mortgage') {
        expect(prob.hasChoiceBranches).toBe(true);
      }
    }
  });
});
