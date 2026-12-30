import { describe, expect, it } from 'vitest';
import {
  D,
  buildRollingForecastAnchor,
  calculateCashflow,
  compareMortgagePrepaymentModes,
  comparePlanGroupScenarios,
  evaluateChainedLifeGoals,
  evaluateRetirementPlan,
  resolveCreditCardRepayDate,
  seedRetirementInputFromLedger,
  togglePlanGroupWithExclusivity,
  type Entry,
  type Ledger,
  type PrePeriod,
} from '../index.js';

function makeBaseFixture(): { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } {
  const now = '2026-12-25T00:00:00.000Z';
  const ledger: Ledger = {
    id: 'adv-ledger-1',
    userId: 'u-1',
    name: '进阶测试账本',
    description: '',
    startDate: '2026-12-25',
    birthDate: '1996-06-01',
    startingCash: '50000',
    paydayDay: 5,
    horizonMonths: 24,
    cashAdvanceConfig: {
      enabled: false,
      dailyRate: '0.0005',
      interestDays: 30,
      repayDelayMonths: 2,
      repayDay: 5,
      interestAppliesToWholeCardWhenCashAdvanced: false,
      applyMonths: [],
      sourceLabel: '信用卡取现',
    },
    createdAt: now,
    updatedAt: now,
  };
  const prePeriod: PrePeriod = {
    id: 'adv-pre-1',
    ledgerId: ledger.id,
    startDate: '2026-12-25',
    endDate: '2027-01-05',
    actualSpent: '1000',
    sensitivityValues: [],
    confirmedStatus: 'confirmed',
    notes: '',
    updatedAt: now,
  };
  const entries: Entry[] = [
    {
      id: 'e-sal',
      ledgerId: ledger.id,
      code: 'salary',
      kind: 'income',
      name: '月薪',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 1,
      payload: { subKind: 'salary', amount: '15000', frequency: 'monthly', dayOfMonth: 5 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'e-rent',
      ledgerId: ledger.id,
      code: 'rent',
      kind: 'recurring',
      name: '房租',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 2,
      payload: { subKind: 'rent', amount: '3000', frequency: 'monthly', dayOfMonth: 5 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'e-living',
      ledgerId: ledger.id,
      code: 'living',
      kind: 'recurring',
      name: '生活费',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 3,
      payload: { subKind: 'living', amount: '2500', frequency: 'monthly', dayOfMonth: 5 },
      createdAt: now,
      updatedAt: now,
    },
  ];
  return { ledger, prePeriod, entries };
}

describe('6-Pillar Complex Personal & Household Finance Engines', () => {
  it('1. PlanGroup linked replacements (buy house suppresses rent) & mutually exclusive scenario PK', () => {
    const { ledger, prePeriod, entries } = makeBaseFixture();
    const now = ledger.createdAt;
    const grpBuy = {
      id: 'grp-buy',
      name: '买房方案',
      enabled: true,
      color: 'amber' as const,
      exclusiveSet: 'housing',
      replacesEntryIds: ['e-rent'],
      replacesFromMonth: '2027-04',
      createdAt: now,
    };
    const grpRentInvest = {
      id: 'grp-rent-inv',
      name: '继续租房定投',
      enabled: false,
      color: 'violet' as const,
      exclusiveSet: 'housing',
      createdAt: now,
    };
    ledger.planGroups = [grpBuy, grpRentInvest];
    ledger.fixedAssets = [
      {
        id: 'fa-home',
        name: '自住房',
        category: 'property',
        currentValue: '1200000',
        annualChangePct: '2',
        acquireMonth: '2027-04',
        groupId: 'grp-buy',
        enabled: true,
      },
    ];
    entries.push(
      {
        id: 'e-mortgage',
        ledgerId: ledger.id,
        code: 'mortgage',
        kind: 'liability',
        name: '房贷',
        source: '',
        isActive: true,
        groupId: 'grp-buy',
        confirmedStatus: 'assumed',
        effectiveDate: null,
        endDate: null,
        notes: '',
        sortOrder: 4,
        payload: {
          monthly: '5000',
          remainingPeriods: 360,
          startMonth: '2027-04',
          dayOfMonth: 10,
          principalBalance: '900000',
          annualRatePct: '3.5',
          repaymentMethod: 'equal_installment',
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e-dca',
        ledgerId: ledger.id,
        code: 'dca_rent',
        kind: 'investment',
        name: '宽基定投',
        source: '',
        isActive: true,
        groupId: 'grp-rent-inv',
        confirmedStatus: 'assumed',
        effectiveDate: null,
        endDate: null,
        notes: '',
        sortOrder: 5,
        payload: {
          amount: '5000',
          frequency: 'monthly',
          dayOfMonth: 10,
          returnRate: '7',
          returnRatePeriod: 'annual',
        },
        createdAt: now,
        updatedAt: now,
      },
    );

    // Exclusivity toggle disables rival cleanly
    const flipped = togglePlanGroupWithExclusivity(ledger.planGroups, 'grp-rent-inv', true);
    expect(flipped.find((g) => g.id === 'grp-buy')?.enabled).toBe(false);
    expect(flipped.find((g) => g.id === 'grp-rent-inv')?.enabled).toBe(true);

    // Scenario PK verifies Buy House suppresses Rent from 2027-04 and counts property equity in NetWorth
    const pk = comparePlanGroupScenarios(ledger, prePeriod, entries, 'grp-buy', 'grp-rent-inv');
    expect(pk).not.toBeNull();
    expect(pk!.calcA.identityCheck.passed).toBe(true);
    expect(pk!.calcB.identityCheck.passed).toBe(true);

    // Rent must still fire in 2027-03 (before replacesFromMonth) and STOP in 2027-04 under Scenario A
    const rentInMarA = pk!.calcA.events.filter((e) => e.entryId === 'e-rent' && e.monthKey === '2027-03');
    const rentInAprA = pk!.calcA.events.filter((e) => e.entryId === 'e-rent' && e.monthKey === '2027-04');
    expect(rentInMarA.length).toBe(1);
    expect(rentInAprA.length).toBe(0);

    // Under Scenario B (Rent + DCA), rent continues in 2027-04 and property asset is NOT counted
    const rentInAprB = pk!.calcB.events.filter((e) => e.entryId === 'e-rent' && e.monthKey === '2027-04');
    expect(rentInAprB.length).toBe(1);
    expect(D(pk!.calcA.summary.finalFixedAssetsValue ?? '0').gt(1200000)).toBe(true);
    expect(D(pk!.calcB.summary.finalFixedAssetsValue ?? '0').eq(0)).toBe(true);
  });

  it('2. Rolling Forecast anchor reconciles real balance accurately while preserving strict identity', () => {
    const { ledger, prePeriod, entries } = makeBaseFixture();
    const report = buildRollingForecastAnchor(
      ledger,
      prePeriod,
      entries,
      '72000',
      '2027-03-10',
      '3月发了项目奖金并修了车',
    );
    expect(report.nextAnchor.anchorDate).toBe('2027-03-10');
    expect(D(report.actualCash).eq(72000)).toBe(true);
    expect(D(report.variance).eq(D('72000').minus(D(report.plannedCash)))).toBe(true);

    const rolledLedger: Ledger = { ...ledger, rollingAnchor: report.nextAnchor };
    const calc = calculateCashflow(rolledLedger, prePeriod, entries);
    expect(calc.identityCheck.passed).toBe(true);
    expect(calc.summary.rollingAnchorSummary?.anchorDate).toBe('2027-03-10');

    // Closing cash at end of anchorDate 2027-03-10 MUST equal exact actualCash 72000.00!
    const evsUpToAnchor = calc.events.filter((e) => e.date <= '2027-03-10');
    expect(D(evsUpToAnchor[evsUpToAnchor.length - 1].balanceAfter).toFixed(2)).toBe('72000.00');
  });

  it('3. Chained Multi-Milestone Life Goals compute domino delay when earlier cash_spend deducts cashflow', () => {
    const { ledger, prePeriod, entries } = makeBaseFixture();
    ledger.horizonMonths = 48;
    ledger.lifeGoals = [
      {
        id: 'g-car',
        name: '买车专项款',
        kind: 'cash_spend',
        targetAmount: '60000',
        targetMonth: '2027-08',
        enabled: true,
        deductFromCashflow: true,
        color: 'sky',
      },
      {
        id: 'g-downpay',
        name: '首付目标 20万',
        kind: 'net_worth',
        targetAmount: '200000',
        targetMonth: '2028-06',
        enabled: true,
        color: 'amber',
      },
    ];

    const calc = calculateCashflow(ledger, prePeriod, entries);
    expect(calc.identityCheck.passed).toBe(true);
    const goalEv = calc.events.find((e) => e.entryCode === 'goal_g-car');
    expect(goalEv).toBeDefined();
    expect(D(goalEv!.amount).eq(60000)).toBe(true);

    const chained = evaluateChainedLifeGoals(ledger, prePeriod, entries);
    expect(chained.goals.length).toBe(2);
    expect(D(chained.totalEarmarkedSpend).eq(60000)).toBe(true);
    const downpay = chained.goals.find((g) => g.goal.id === 'g-downpay')!;
    // Spending 60,000 on the car delays reaching 200,000 net worth by ~6 months!
    expect(downpay.dominoDelayMonths).toBeGreaterThanOrEqual(5);
  });

  it('4. Pro Mortgage (LPR rateStages + shorten_term vs reduce_payment + housing fund offset) & auto housing fund', () => {
    const { ledger, prePeriod, entries } = makeBaseFixture();
    const mortgagePayload = {
      monthly: '4500',
      remainingPeriods: 240,
      startMonth: '2027-01',
      dayOfMonth: 10,
      principalBalance: '800000',
      annualRatePct: '3.8',
      repaymentMethod: 'equal_installment' as const,
      rateStages: [
        { id: 'rs-1', fromMonth: 1, toMonth: 12, rate: '3.8', period: 'annual' as const },
        { id: 'rs-2', fromMonth: 13, toMonth: null, rate: '3.1', period: 'annual' as const },
      ],
      housingFundOffsetMonthly: '1500',
      prepayments: [
        { id: 'pp-1', month: '2027-06', amount: '50000', mode: 'shorten_term' as const, label: '年终奖还本' },
      ],
    };

    const cmp = compareMortgagePrepaymentModes(mortgagePayload, '100000');
    expect(cmp).not.toBeNull();
    expect(cmp!.shortenTerm.monthsSaved).toBeGreaterThan(20);
    expect(D(cmp!.shortenTerm.interestSaved).gt(D(cmp!.reducePayment.interestSaved))).toBe(true);

    ledger.liquidityPool = {
      housingFund: {
        enabled: true,
        withdrawableBalance: '20000',
        monthlyAccrual: '1800',
        cadence: 'quarterly',
        maxPerWithdrawal: '4500',
        autoWithdrawToCash: true,
      },
    };
    entries.push({
      id: 'e-pro-mort',
      ledgerId: ledger.id,
      code: 'pro_mortgage',
      kind: 'liability',
      name: '组合房贷',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 4,
      payload: mortgagePayload,
      createdAt: ledger.createdAt,
      updatedAt: ledger.createdAt,
    });

    const calc = calculateCashflow(ledger, prePeriod, entries);
    expect(calc.identityCheck.passed).toBe(true);
    // Mortgage principal amortized down significantly after 24 payments + 50,000 prepayment
    expect(D(calc.summary.finalLiabilityPrincipal ?? '0').lt(720000)).toBe(true);
    expect(D(calc.summary.finalHousingFundBalance ?? '0').gte(0)).toBe(true);
    // LPR rate drop at month 13 lowers regular monthly cash payment
    const m12Pay = calc.events.find((e) => e.entryId === 'e-pro-mort' && e.monthKey === '2027-12');
    const m14Pay = calc.events.find((e) => e.entryId === 'e-pro-mort' && e.monthKey === '2028-02');
    expect(m12Pay && m14Pay).toBeTruthy();
    expect(D(m14Pay!.amount).lt(D(m12Pay!.amount))).toBe(true);
  });

  it('5. Multi-credit-card statement/repay billing cycles, over-limit alerts & locked term deposit maturity', () => {
    // Card A: statement 5, repay 23 -> spend Jan 6 lands on Feb 5 statement -> due Feb 23
    const cycleA = resolveCreditCardRepayDate('2027-01-06', 5, 23);
    expect(cycleA.repayDate).toBe('2027-02-23');
    // Card B: statement 20, repay 8 -> spend Jan 25 lands on Feb 20 statement -> due Mar 8
    const cycleB = resolveCreditCardRepayDate('2027-01-25', 20, 8);
    expect(cycleB.repayDate).toBe('2027-03-08');

    const { ledger, prePeriod, entries } = makeBaseFixture();
    ledger.creditCards = [
      { id: 'cc-cmb', name: '招行卡', statementDay: 5, repayDay: 23, creditLimit: '10000', enabled: true },
    ];
    ledger.liquidityPool = {
      liquidAssets: [
        {
          id: 'dep-1',
          name: '一年期定存',
          amount: '30000',
          haircutPct: 100,
          maturityDate: '2027-06-15',
          autoReleaseToCash: true,
          enabled: true,
        },
      ],
    };
    entries.push({
      id: 'e-macbook',
      ledgerId: ledger.id,
      code: 'macbook',
      kind: 'oneoff',
      name: '工作站电脑',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 4,
      payload: {
        subKind: 'other',
        amount: '15000',
        date: '2027-01-08',
        canUseCreditCard: true,
        useCreditCard: true,
        creditCardId: 'cc-cmb',
        refundable: false,
      },
      createdAt: ledger.createdAt,
      updatedAt: ledger.createdAt,
    });

    const calc = calculateCashflow(ledger, prePeriod, entries);
    expect(calc.identityCheck.passed).toBe(true);

    // Card repay event falls on exact 2027-02-23 and triggers over-limit alert (15000 > 10000)
    const repayEv = calc.events.find((e) => e.entryId === 'e-macbook' && e.flowType === 'repayment');
    expect(repayEv?.date).toBe('2027-02-23');
    expect(calc.summary.creditCardAlerts?.length).toBe(1);
    expect(D(calc.summary.creditCardAlerts![0].overLimitAmount).eq(5000)).toBe(true);

    // Locked term deposit counted in locked value before 2027-06 and auto-released to cash on 2027-06-15!
    expect(D(calc.monthlyViews[2].endingLockedLiquidityValue ?? '0').eq(30000)).toBe(true);
    const matEv = calc.events.find((e) => e.entryCode === 'deposit_dep-1');
    expect(matEv?.date).toBe('2027-06-15');
    expect(D(matEv!.amount).eq(30000)).toBe(true);
    expect(D(calc.monthlyViews[6].endingLockedLiquidityValue ?? '0').eq(0)).toBe(true);
  });

  it('6. Household dual-member partner profile feeds partner pension into Retirement Engine', () => {
    const { ledger, prePeriod, entries } = makeBaseFixture();
    const soloInput = seedRetirementInputFromLedger(ledger, prePeriod, entries, '2026-12-30');
    const soloReport = evaluateRetirementPlan(soloInput);

    ledger.partnerProfile = {
      enabled: true,
      name: '伴侣',
      birthDate: '1998-05-01',
      retireAge: 55,
      pensionStartAge: 58,
      estimatedMonthlyPensionToday: '4000',
    };
    const coupleInput = seedRetirementInputFromLedger(ledger, prePeriod, entries, '2026-12-30');
    expect(coupleInput.partnerEnabled).toBe(true);
    expect(coupleInput.partnerAgeOffset).toBe(-2);
    const coupleReport = evaluateRetirementPlan(coupleInput);

    expect(D(coupleReport.atRetire.sustainableMonthlyToday).gt(D(soloReport.atRetire.sustainableMonthlyToday))).toBe(true);
  });
});
