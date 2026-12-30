import { describe, expect, it } from 'vitest';
import {
  D,
  analyzeResignationWindow,
  createSeedBundle,
  evaluateSalaryShiftImpact,
  resolveWealthGoalTargetMonth,
  solveWealthGoalPacing,
  type IncomePayload,
} from '../index.js';

describe('Wealth Planner (Safe Resignation Window, Permanent Salary Shifts & Target-Age Wealth Goal Pacing)', () => {
  it('finds earliest safe resignation month for a 3-month gap and moves it earlier with N+1 severance', () => {
    const seed = createSeedBundle('wp-resign', 'u1');
    const cleanLedger = {
      ...seed.ledger,
      birthDate: '1998-07-14',
      cashAdvanceConfig: { ...seed.ledger.cashAdvanceConfig, enabled: false },
    };

    const bare = analyzeResignationWindow(cleanLedger, seed.prePeriod, seed.entries, {
      gapMonths: 3,
      severanceAmount: '0',
      cutLivingPct: 0,
      pauseInvestments: true,
    });
    expect(bare.canResignNow).toBe(false);
    expect(D(bare.nowShortfall).gt(0)).toBe(true);
    expect(bare.earliestSafePeriodIndex).not.toBeNull();
    expect(bare.earliestSafeMonthKey).not.toBeNull();
    expect(bare.earliestSafeAge).toBeGreaterThanOrEqual(28);
    expect(D(bare.minCashDuringSafeGap ?? '-1').gte(0)).toBe(true);

    // With 2 months N+1 severance + 20% living cut, safe resignation window arrives earlier or equal
    const withN1 = analyzeResignationWindow(cleanLedger, seed.prePeriod, seed.entries, {
      gapMonths: 3,
      severanceAmount: '25000',
      cutLivingPct: 20,
      pauseInvestments: true,
    });
    expect(withN1.earliestSafePeriodIndex).not.toBeNull();
    expect(withN1.earliestSafePeriodIndex!).toBeLessThanOrEqual(bare.earliestSafePeriodIndex!);
  });

  it('quantifies permanent policy/social-security salary deductions from an effective YYYY-MM without altering prior months', () => {
    const seed = createSeedBundle('wp-salary', 'u1');
    const cleanLedger = {
      ...seed.ledger,
      cashAdvanceConfig: { ...seed.ledger.cashAdvanceConfig, enabled: false },
    };
    const salaryEntry = seed.entries.find(
      (e) => e.kind === 'income' && (e.payload as IncomePayload).frequency === 'monthly',
    )!;
    const baseAmt = D((salaryEntry.payload as IncomePayload).amount ?? '0');

    const impact = evaluateSalaryShiftImpact(
      cleanLedger,
      seed.prePeriod,
      seed.entries,
      salaryEntry.id,
      '-500',
      '2027-07',
    );
    expect(impact).not.toBeNull();
    expect(impact!.fromMonth).toBe(7);
    expect(D(impact!.newMonthlyAmount).toNumber()).toBeCloseTo(baseAmt.minus(500).toNumber(), 2);
    // Remaining 20 months of a 26-month horizon losing 500/mo reduces net worth by ~10,000
    expect(D(impact!.finalNetWorthDelta).lt(-9000)).toBe(true);
  });

  it('resolves exact target age to YYYY-MM and reverse-solves safe, debt-aware investment pacing for a mid-term wealth goal', () => {
    const seed = createSeedBundle('wp-goal', 'u1');
    const cleanLedger = {
      ...seed.ledger,
      birthDate: '1998-07-14',
      horizonMonths: 24,
      cashAdvanceConfig: { ...seed.ledger.cashAdvanceConfig, enabled: false },
    };

    const resolved = resolveWealthGoalTargetMonth(cleanLedger, seed.prePeriod, {
      targetNetWorth: '600000',
      targetAge: 35,
    });
    expect(resolved.targetMonthKey).toBe('2033-07');
    expect(resolved.targetAge).toBe(35);
    expect(resolved.withinCurrentHorizon).toBe(false);

    const report = solveWealthGoalPacing(cleanLedger, seed.prePeriod, seed.entries, {
      targetNetWorth: '600000',
      targetAge: 35,
    });
    expect(D(report.projectedNetWorth).gt(0)).toBe(true);
    expect(report.stagedDcaLever.phases.length).toBeGreaterThanOrEqual(1);
    expect(report.stagedDcaLever.safeCashflow).toBe(true);
    expect(report.surplusLever.safeCashflow).toBe(true);
    expect(report.surplusLever.recommendedSurplusPct).toBeGreaterThan(0);
    expect(report.surplusLever.recommendedSurplusPct).toBeLessThanOrEqual(100);
    expect(D(report.savingsBoostLever.extraMonthlyNeeded).gte(0)).toBe(true);

    // Math ceiling breakdown & CFO bottleneck diagnosis & verified combo recipes
    expect(D(report.ceilingBreakdown.totalOwnInflow).gt(0)).toBe(true);
    expect(D(report.ceilingBreakdown.totalCoreLiving).gt(0)).toBe(true);
    expect(report.ceilingBreakdown.postDebtSavingsRatePct).toBeGreaterThan(0);
    expect(['on_track', 'income_ceiling', 'idle_cash', 'spending_heavy', 'mixed']).toContain(
      report.bottleneck.kind,
    );

    // Aggressive 700k at 35yo triggers income_ceiling or combo recipes that actually reach >= 700k!
    const aggressive = solveWealthGoalPacing(cleanLedger, seed.prePeriod, seed.entries, {
      targetNetWorth: '900000',
      targetAge: 35,
    });
    expect(aggressive.onTrack).toBe(false);
    expect(aggressive.comboRecipes.jobHopCombo).not.toBeNull();
    expect(aggressive.comboRecipes.jobHopCombo!.achievable).toBe(true);
    expect(D(aggressive.comboRecipes.jobHopCombo!.resultingNetWorth).gte(900000)).toBe(true);
    expect(aggressive.comboRecipes.annualRaiseCombo).not.toBeNull();
    expect(aggressive.comboRecipes.annualRaiseCombo!.achievable).toBe(true);
    expect(D(aggressive.comboRecipes.annualRaiseCombo!.resultingNetWorth).gte(900000)).toBe(true);
  });
});
