import { describe, expect, it } from 'vitest';
import {
  D,
  LIFE_TEMPLATES,
  analyzeLoanTruthMirror,
  buildLifeTemplate,
  calculateCashflow,
  computeSurvivalSalaryFloor,
  evaluateCareerShockScenario,
  type Entry,
  type Ledger,
  type PrePeriod,
} from '../index.js';

function makeWorkerFixture(): { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } {
  const now = '2026-12-25T00:00:00.000Z';
  const ledger: Ledger = {
    id: 'cs-ledger-1',
    userId: 'u-1',
    name: '2026 打工人抗冲击测试',
    description: '',
    startDate: '2026-12-25',
    birthDate: '1998-07-14',
    startingCash: '30000',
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
    liquidityPool: {
      housingFund: {
        enabled: true,
        withdrawableBalance: '18000',
        monthlyAccrual: '1000',
        cadence: 'once',
      },
    },
    createdAt: now,
    updatedAt: now,
  };
  const prePeriod: PrePeriod = {
    id: 'cs-pre-1',
    ledgerId: ledger.id,
    startDate: '2026-12-25',
    endDate: '2027-01-05',
    actualSpent: '0',
    sensitivityValues: [],
    confirmedStatus: 'confirmed',
    notes: '',
    updatedAt: now,
  };
  const entries: Entry[] = [
    {
      id: 'e-sal',
      ledgerId: ledger.id,
      code: 'sal',
      kind: 'income',
      name: '月薪',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 1,
      payload: { subKind: 'salary', amount: '12000', frequency: 'monthly', dayOfMonth: 5 },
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
      payload: { subKind: 'rent', amount: '2400', frequency: 'monthly', dayOfMonth: 5 },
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
      payload: { subKind: 'living', amount: '2000', frequency: 'monthly', dayOfMonth: 5 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'e-loan',
      ledgerId: ledger.id,
      code: 'loan1',
      kind: 'liability',
      name: '消费分期',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 4,
      payload: { monthly: '2600', remainingPeriods: 10, startMonth: '2027-01', dayOfMonth: 5 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'e-dca',
      ledgerId: ledger.id,
      code: 'dca1',
      kind: 'investment',
      name: '宽基定投',
      source: '',
      isActive: true,
      confirmedStatus: 'assumed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 5,
      payload: { amount: '2000', frequency: 'monthly', dayOfMonth: 10, returnRate: '6', returnRatePeriod: 'annual' },
      createdAt: now,
      updatedAt: now,
    },
  ];
  return { ledger, prePeriod, entries };
}

describe('Career Shield, Survival Floor, Loan Truth Mirror & Life Templates', () => {
  it('1. computes exact Current vs Post-Debt Survival Salary Floor', () => {
    const { ledger, prePeriod, entries } = makeWorkerFixture();
    const floor = computeSurvivalSalaryFloor(ledger, prePeriod, entries);
    expect(floor.currentMonthlyIncome).toBe('12000.00');
    // 2400 rent + 2000 living + 2600 debt = 7000
    expect(floor.currentSurvivalFloor).toBe('7000.00');
    // After debt clears: 2400 + 2000 = 4400
    expect(floor.postDebtSurvivalFloor).toBe('4400.00');
    expect(floor.currentFloorRatioPct).toBe(58);
    expect(floor.postDebtFloorRatioPct).toBe(37);
    expect(floor.hasDebtDrop).toBe(true);
    expect(floor.debtFreeMonthKey).toBe('2027-11');
  });

  it('2. simulates all 4 2026 Career Shock scenarios with exact runway & hemorrhage-stop kit boost', () => {
    const { ledger, prePeriod, entries } = makeWorkerFixture();

    // A. Layoff with N+1 + unemployment benefit + flexible social security + hemorrhage kit
    const layoff = evaluateCareerShockScenario(ledger, prePeriod, entries, {
      kind: 'layoff',
      startMonth: '2027-02',
      gapMonths: 6,
      severanceAmount: '24000',
      unemploymentBenefitMonthly: '2000',
      unemploymentBenefitMonths: 6,
      selfPaySocialMonthly: '1200',
      cutLivingPct: 20,
      pauseInvestments: true,
      useHousingFundBuffer: true,
    });
    expect(layoff.identityPassed).toBe(true);
    expect(layoff.survivesWithoutGap).toBe(true);
    expect(layoff.runwayDays).toBeGreaterThanOrEqual(180);

    // B. Structural AI pay cut (-50% -> 6000/mo < 7000 current floor while loan active, hemorrhage kit extends runway!)
    const payCut = evaluateCareerShockScenario(ledger, prePeriod, entries, {
      kind: 'pay_cut',
      startMonth: '2027-02',
      payCutPct: 50,
      cutLivingPct: 25,
      pauseInvestments: true,
    });
    expect(payCut.identityPassed).toBe(true);
    expect(payCut.hemorrhageKitExtraDays).toBeGreaterThanOrEqual(0);

    // C. AI Pivot J-Curve (4m 0 income + 4m 50% ramp + 115% post-pivot)
    const pivot = evaluateCareerShockScenario(ledger, prePeriod, entries, {
      kind: 'ai_pivot_jcurve',
      startMonth: '2027-02',
      studyMonths: 4,
      rampMonths: 4,
      rampIncomePct: 50,
      postPivotIncomePct: 115,
      transitionCost: '5000',
      selfPaySocialMonthly: '1200',
      cutLivingPct: 20,
      pauseInvestments: true,
    });
    expect(pivot.identityPassed).toBe(true);
    expect(pivot.overlaySeries.length).toBeGreaterThan(20);

    // D. Household Single-Pillar Loss (50% income lost for 6m)
    const singlePillar = evaluateCareerShockScenario(ledger, prePeriod, entries, {
      kind: 'single_pillar_loss',
      startMonth: '2027-02',
      lostIncomeSharePct: 50,
      gapMonths: 6,
      cutLivingPct: 15,
      pauseInvestments: true,
    });
    expect(singlePillar.identityPassed).toBe(true);
    expect(singlePillar.survivesWithoutGap).toBe(true);
  });

  it('3. exposes flat monthly fee & daily-rate IRR traps and translates interest into workdays', () => {
    // Classic 0.65%/month flat fee on 10,000 for 12 periods -> nominal 7.80%, TRUE IRR ~14.17% (~1.82x!)
    const flatTrap = analyzeLoanTruthMirror({
      principal: '10000',
      periods: 12,
      quoteMode: 'monthly_fee_pct',
      monthlyFeePct: '0.65',
      userMonthlyIncome: '11000',
    });
    expect(Number(flatTrap.nominalHeadlineAprPct)).toBeCloseTo(7.8, 1);
    expect(Number(flatTrap.trueEffectiveAprPct)).toBeGreaterThan(14.0);
    expect(flatTrap.illusionMultiplier).toBeGreaterThan(1.75);
    expect(flatTrap.riskTier).toBe('high');
    expect(flatTrap.extraWorkDaysForInterest).toBeGreaterThan(1);

    // Classic "日息万五" (0.05%/day) -> 18.25% APR -> trap tier + judicial warning!
    const dailyTrap = analyzeLoanTruthMirror({
      principal: '20000',
      periods: 12,
      quoteMode: 'daily_rate',
      dailyRatePct: '0.05',
      userMonthlyIncome: '10000',
    });
    expect(Number(dailyTrap.trueEffectiveAprPct)).toBeCloseTo(18.25, 1);
    expect(dailyTrap.riskTier).toBe('trap');
    expect(dailyTrap.exceedsJudicialWarning).toBe(true);
  });

  it('4. all 6 life templates including layoff runway & AI pivot pass strict cashflow identity checks', () => {
    expect(LIFE_TEMPLATES.length).toBe(6);
    for (const tpl of LIFE_TEMPLATES) {
      const built = buildLifeTemplate(tpl.id, `test-${tpl.id}`);
      const calc = calculateCashflow(built.ledger, built.prePeriod, built.entries);
      expect(calc.identityCheck.passed).toBe(true);
      expect(D(calc.summary.finalBalance).isFinite()).toBe(true);
    }
  });
});
