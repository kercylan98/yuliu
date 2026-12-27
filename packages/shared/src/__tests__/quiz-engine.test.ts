import { describe, expect, it } from 'vitest';
import {
  buildLedgerFromQuiz,
  calculateCashflow,
  evaluateFateCard,
  recommendNextMilestone,
} from '../index.js';

describe('Viral 30s Fate Quiz Engine', () => {
  const fixedDate = new Date('2026-12-27T00:00:00Z');

  it('detects tightrope bankruptcy countdown & rescue levers when spending exceeds income', () => {
    const bundle = buildLedgerFromQuiz(
      {
        currentCash: '12000',
        monthlyIncome: '10000',
        monthlyExpense: '8500',
        debtMonthly: '3500',
        debtMonthsLeft: 18,
        goalMode: 'baseline',
      },
      { baseDate: fixedDate },
    );

    const calc = calculateCashflow(bundle.ledger, bundle.prePeriod, bundle.entries);
    expect(calc.identityCheck.passed).toBe(true);

    const report = evaluateFateCard(bundle.ledger, bundle.prePeriod, bundle.entries);
    expect(report.reef.willGoNegative).toBe(true);
    expect(report.reef.firstNegativeDate).not.toBeNull();
    expect(report.reef.daysUntilNegative).not.toBeNull();
    expect(report.reef.daysUntilNegative!).toBeGreaterThan(0);
    expect(report.reef.daysUntilNegative!).toBeLessThan(365);
    expect(report.archetypeId).toBe('tightrope');
    expect(report.primaryCard).toBe('reef');
    expect(Number(report.reef.monthlyFixToSurvive)).toBeGreaterThan(0);
    expect(Number(report.reef.lumpSumBufferToSurvive)).toBeGreaterThan(0);
    expect(report.freedom.hasDebt).toBe(true);
    expect(report.freedom.monthlyReleased).toBe('3500.00');
  });

  it('computes asset leap countdown, compounding investment curve & fortress/snowball archetype', () => {
    const bundle = buildLedgerFromQuiz(
      {
        currentCash: '80000',
        monthlyIncome: '22000',
        monthlyExpense: '8000',
        debtMonthly: '0',
        debtMonthsLeft: 0,
        goalMode: 'invest',
        investMonthly: '6000',
        investAprPct: '8',
        targetNetWorth: '500000',
      },
      { baseDate: fixedDate },
    );

    const calc = calculateCashflow(bundle.ledger, bundle.prePeriod, bundle.entries);
    expect(calc.identityCheck.passed).toBe(true);

    const report = evaluateFateCard(bundle.ledger, bundle.prePeriod, bundle.entries, {
      targetNetWorth: '500000',
    });

    expect(report.reef.willGoNegative).toBe(false);
    expect(report.leap.reachedWithinHorizon).toBe(true);
    expect(report.leap.targetNetWorth).toBe('500000.00');
    expect(report.leap.monthsUntilLeap).toBeGreaterThan(18);
    expect(report.leap.monthsUntilLeap).toBeLessThan(40);
    expect(report.leap.leapDate).not.toBeNull();
    expect(report.runway.runwayDays).toBeGreaterThanOrEqual(270);
    expect(['fortress', 'snowball']).toContain(report.archetypeId);
    expect(report.primaryCard).toBe('leap');
    expect(report.curvePoints.length).toBeGreaterThanOrEqual(10);
  });

  it('detects debt freedom countdown and phoenix rebound cleanly', () => {
    const bundle = buildLedgerFromQuiz(
      {
        currentCash: '25000',
        monthlyIncome: '16000',
        monthlyExpense: '7000',
        debtMonthly: '5500',
        debtMonthsLeft: 12,
        goalMode: 'baseline',
      },
      { baseDate: fixedDate },
    );

    const report = evaluateFateCard(bundle.ledger, bundle.prePeriod, bundle.entries);
    expect(report.reef.willGoNegative).toBe(false);
    expect(report.freedom.hasDebt).toBe(true);
    expect(report.freedom.monthsUntilFreedom).toBeGreaterThanOrEqual(11);
    expect(report.freedom.monthsUntilFreedom).toBeLessThanOrEqual(14);
    expect(report.freedom.freeCashflowBoostPct).toBeGreaterThan(100);
    expect(report.archetypeId).toBe('phoenix');
    expect(report.primaryCard).toBe('freedom');
  });

  it('recommends sensible aspirational next milestones across wealth tiers', () => {
    expect(recommendNextMilestone(5_000).amount).toBe(100_000);
    expect(recommendNextMilestone(85_000).amount).toBe(300_000);
    expect(recommendNextMilestone(250_000).amount).toBe(500_000);
    expect(recommendNextMilestone(450_000).amount).toBe(1_000_000);
    expect(recommendNextMilestone(1_200_000).amount).toBe(3_000_000);
  });
});
