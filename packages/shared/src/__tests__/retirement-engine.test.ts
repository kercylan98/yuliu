import { describe, expect, it } from 'vitest';
import {
  createSeedBundle,
  calculateCashflow,
  computeAgeFromBirthDate,
  computeLedgerGlobalSnapshot,
  createDefaultRetirementInput,
  evaluateRetirementPlan,
  getCnDivisorMonths,
  seedRetirementInputFromLedger,
  type Entry,
} from '../index.js';

describe('Retirement & Early-FIRE Planning Engine', () => {
  it('supports ultra-early retirement (age 30) with long 30-year pension bridge gap & flags shortfalls accurately', () => {
    const input = createDefaultRetirementInput();
    input.currentAge = 26;
    input.retireAge = 30;
    input.pensionStartAge = 60;
    input.lifeExpectancy = 90;
    input.currentAssets = '120000';
    input.monthlySavings = '6000';
    input.targetMonthlyPensionToday = '6500';
    input.cnPaidYearsNow = 3;
    input.cnMinContribYears = 20;
    input.cnSelfPayBridgeToMinYears = true;

    const report = evaluateRetirementPlan(input, 2026);
    expect(report.yearsToRetire).toBe(4);
    expect(report.bridgeYears).toBe(30);
    expect(report.pension.selfPaidBridgeYears).toBe(13); // 3 + 4 work = 7, needs 13 more self-paid
    expect(report.pension.meetsMinYears).toBe(true);
    expect(report.survival.survivesToLifeExpectancy).toBe(false);
    expect(report.survival.status).toBe('depletes_early');
    expect(report.survival.depletionAge).not.toBeNull();
    expect(report.survival.depletionAge!).toBeGreaterThan(30);
    expect(report.survival.depletionAge!).toBeLessThan(60);

    // Reverse solver finds concrete levers
    expect(report.reversePlan.isAlreadyOnTrack).toBe(false);
    expect(Number(report.reversePlan.requiredAssetsAtRetireReal)).toBeGreaterThan(
      Number(report.atRetire.assetsAtRetireReal),
    );
    expect(Number(report.reversePlan.requiredMonthlySavings)).toBeGreaterThan(6000);
    expect(report.reversePlan.earliestSafeRetireAge).not.toBeNull();
    expect(report.reversePlan.earliestSafeRetireAge!).toBeGreaterThan(30);
    expect(report.reversePlan.bridgeSideIncomeToCloseGapToday).not.toBeNull();
    expect(Number(report.reversePlan.fireReductionBySideIncomeReal)).toBeGreaterThan(100_000);
  });

  it('correctly models perpetual-growth FIRE when portfolio passive returns exceed living spend', () => {
    const input = createDefaultRetirementInput();
    input.currentAge = 32;
    input.retireAge = 45;
    input.pensionStartAge = 63;
    input.lifeExpectancy = 90;
    input.currentAssets = '1200000';
    input.monthlySavings = '12000';
    input.preRetireReturnPct = '7.5';
    input.postRetireReturnPct = '6.5';
    input.inflationPct = '2.5';
    input.targetMonthlyPensionToday = '8000';
    input.pensionMode = 'direct';
    input.directMonthlyPensionToday = '4000';

    const report = evaluateRetirementPlan(input, 2026);
    expect(report.survival.survivesToLifeExpectancy).toBe(true);
    expect(report.survival.status).toBe('perpetual_growth');
    expect(report.survival.depletionAge).toBeNull();
    expect(Number(report.survival.endAssetsReal)).toBeGreaterThan(
      Number(report.atRetire.assetsAtRetireReal),
    );
    expect(report.survival.postWorkGrowthYears).toBeGreaterThan(30);
    expect(Number(report.atRetire.sustainableMonthlyToday)).toBeGreaterThan(8000);
    expect(report.reversePlan.isAlreadyOnTrack).toBe(true);
    expect(report.survival.monteCarlo.survivalRatePct).toBeGreaterThanOrEqual(85);
  });

  it('honestly returns 0 monthly public pension if early retiree stops paying before minimum years', () => {
    const input = createDefaultRetirementInput();
    input.currentAge = 28;
    input.retireAge = 32;
    input.pensionStartAge = 60;
    input.cnPaidYearsNow = 4;
    input.cnMinContribYears = 20;
    input.cnSelfPayBridgeToMinYears = false;

    const report = evaluateRetirementPlan(input, 2026);
    expect(report.pension.totalPaidYearsAtClaim).toBe(8);
    expect(report.pension.meetsMinYears).toBe(false);
    expect(report.pension.estimatedMonthlyToday).toBe('0.00');
  });

  it('computes accurate China divisor months across statutory claim ages', () => {
    expect(getCnDivisorMonths(55)).toBe(170);
    expect(getCnDivisorMonths(60)).toBe(139);
    expect(getCnDivisorMonths(63)).toBe(117);
    expect(getCnDivisorMonths(65)).toBe(101);
  });

  it('auto-derives exact currentAge from ledger.birthDate and clamps retireAge cleanly', () => {
    expect(computeAgeFromBirthDate('1998-06-15', '2026-12-29')).toBe(28);
    expect(computeAgeFromBirthDate('1998-12-30', '2026-12-29')).toBe(27);
    expect(computeAgeFromBirthDate('1998-12-29', '2026-12-29')).toBe(28);
    expect(computeAgeFromBirthDate('invalid', '2026-12-29')).toBeNull();

    const seed = createSeedBundle('birth-test', 'u1');
    seed.ledger.birthDate = '1993-04-10';
    seed.ledger.retirementProfile = { currentAge: 22 }; // stale manual age should be overridden by birthDate
    const seeded = seedRetirementInputFromLedger(
      seed.ledger,
      seed.prePeriod,
      seed.entries,
      '2026-12-29',
    );
    expect(seeded.currentAge).toBe(33);

    // Older user (age 48) without explicit retireAge gets sensible retireAge > currentAge
    seed.ledger.birthDate = '1978-03-01';
    seed.ledger.retirementProfile = undefined;
    const seededOlder = seedRetirementInputFromLedger(
      seed.ledger,
      seed.prePeriod,
      seed.entries,
      '2026-12-29',
    );
    expect(seededOlder.currentAge).toBe(48);
    expect(seededOlder.retireAge).toBeGreaterThan(48);
  });

  it('tracks ledger pension entries on MonthlyView and auto-feeds global retirement snapshot', () => {
    const seed = createSeedBundle();
    const pensionEntry: Entry = {
      id: 'ent-pension-1',
      ledgerId: seed.ledger.id,
      code: 'inv_pension',
      kind: 'investment',
      name: '职工社保与个人养老金',
      source: '社保中心',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 99,
      payload: {
        assetCategory: 'pension',
        amount: '1000',
        frequency: 'monthly',
        dayOfMonth: 15,
        initialPrincipal: '48000',
        returnRate: '4',
        returnRatePeriod: 'annual',
      },
      createdAt: seed.ledger.createdAt,
      updatedAt: seed.ledger.updatedAt,
    };
    const entries = [...seed.entries, pensionEntry];
    const calc = calculateCashflow(seed.ledger, seed.prePeriod, entries);
    expect(calc.summary.investmentSummary?.hasPensionEntries).toBe(true);
    expect(Number(calc.summary.investmentSummary?.totalPensionEndingBalance)).toBeGreaterThan(48000);
    expect(Number(calc.monthlyViews[calc.monthlyViews.length - 1].endingPensionBalance)).toBeGreaterThan(48000);

    const seeded = seedRetirementInputFromLedger(seed.ledger, seed.prePeriod, entries);
    expect(seeded.cnPersonalAccountNow).toBe('48000');
    expect(seeded.cnMonthlyPersonalContrib).toBe('1000');

    const snap = computeLedgerGlobalSnapshot(
      seed.ledger,
      seed.prePeriod,
      entries,
      calc.monthlyViews,
      calc.summary.globalMinBalance,
      calc.summary.firstNegativeDate,
    );
    expect(snap.hasPensionEntries).toBe(true);
    expect(snap.stressSeries.length).toBe(calc.monthlyViews.length);
  });
});
