import { D, Decimal, toExactStr, toMoney2 } from './decimal.js';
import {
  addMonths,
  calculateCashflow,
  computeAgeAtMonthKey,
  monthDiff,
  normalizeAmountStages,
  toMonthKey,
} from './engine.js';
import { evaluateDecisionSandbox, runMonteCarloAndStressTest } from './decisions.js';
import type {
  AmountStage,
  CalculationResult,
  Entry,
  IncomePayload,
  InvestmentPayload,
  Ledger,
  PrePeriod,
  RecurringPayload,
  WealthGoalTarget,
} from './types.js';

// ================= Helper: Month <-> Period Index =================

export function monthKeyToPeriodIndex(firstMonthKey: string, targetMonthKey: string): number {
  return Math.max(1, monthDiff(firstMonthKey, targetMonthKey) + 1);
}

export function periodIndexToMonthKey(firstMonthKey: string, periodIndex: number): string {
  return addMonths(firstMonthKey, Math.max(0, periodIndex - 1));
}

// ================= 1. Safe Resignation / Career-Break Window Solver =================

export interface ResignationWindowOptions {
  /** Desired job-search / sabbatical gap duration in months (default 3) */
  gapMonths?: number;
  /** Optional lump-sum severance / N+1 payout landed in departure month */
  severanceAmount?: string;
  /** Optional % cut on non-rent recurring living spend during gap (0–80, default 0) */
  cutLivingPct?: number;
  /** Pause DCA/investments during the gap window (default true) */
  pauseInvestments?: boolean;
  /** Max months ahead to scan (defaults to max(horizon, 48), capped at 120) */
  maxScanMonths?: number;
  /** Optional precomputed baseline CalculationResult (reused if horizon covers simHorizon) */
  baseCalc?: CalculationResult;
}

export interface ResignationWindowReport {
  gapMonths: number;
  severanceAmount: string;
  cutLivingPct: number;
  pauseInvestments: boolean;
  /** True if resigning immediately in Period 1 stays solvent (>= 0) through the entire gap */
  canResignNow: boolean;
  /** Lowest cash hit if resigning immediately in Period 1 */
  nowMinCashDuringGap: string;
  /** Extra cash needed today to safely survive `gapMonths` if resigning immediately */
  nowShortfall: string;
  /** Earliest 1-based period index where resigning for `gapMonths` stays >= 0 throughout */
  earliestSafePeriodIndex: number | null;
  earliestSafeMonthKey: string | null;
  earliestSafeAge: number | null;
  /** Cash available at the start of the earliest safe resignation month */
  cashAtDeparture: string | null;
  /** Lowest cash reached during that safe resignation gap */
  minCashDuringSafeGap: string | null;
  /** Earliest period where resigning also stays above explicit emergency reserve (if reserve > 0) */
  earliestReserveSafePeriodIndex: number | null;
  earliestReserveSafeMonthKey: string | null;
  /** Monthly regular salary sum (used to offer 1-click N+1 severance estimate) */
  monthlySalaryEstimate: string;
  /** Estimated monthly fixed burn during Period 1 (rent + living + active debt payments) */
  monthlyBurnNow: string;
}

export function analyzeResignationWindow(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  options?: ResignationWindowOptions,
): ResignationWindowReport {
  const gapMonths = Math.max(1, Math.min(36, Math.round(options?.gapMonths ?? 3)));
  const severanceAmount = D(options?.severanceAmount || '0').gt(0)
    ? toExactStr(D(options?.severanceAmount || '0'))
    : '0';
  const cutLivingPct = Math.max(0, Math.min(80, Math.round(options?.cutLivingPct ?? 0)));
  const pauseInvestments = options?.pauseInvestments ?? true;

  const firstMonthKey = toMonthKey(prePeriod.endDate);
  const scanLimit = Math.max(
    12,
    Math.min(120, options?.maxScanMonths ?? Math.max(ledger.horizonMonths, 48)),
  );
  const simHorizon = Math.min(144, scanLimit + gapMonths + 2);
  const simLedger: Ledger =
    ledger.horizonMonths >= simHorizon ? ledger : { ...ledger, horizonMonths: simHorizon };

  const baseCalc =
    options?.baseCalc && options.baseCalc.monthlyViews.length > simHorizon
      ? options.baseCalc
      : calculateCashflow(simLedger, prePeriod, entries);
  const disabledGroups = new Set((ledger.planGroups ?? []).filter((g) => !g.enabled).map((g) => g.id));
  const activeEntries = entries.filter(
    (e) => e.isActive && (!e.groupId || !disabledGroups.has(e.groupId)),
  );

  // Estimate current monthly salary (for N+1 reference)
  const monthlySalary = activeEntries
    .filter((e) => e.kind === 'income' && (e.payload as IncomePayload).frequency === 'monthly')
    .reduce((sum, e) => sum.plus(D((e.payload as IncomePayload).amount ?? '0')), new Decimal(0));

  const m1 = baseCalc.monthlyViews[1];
  const monthlyBurnNow = m1 ? D(m1.totalOutflow) : new Decimal(0);
  const reserveFloor = D(baseCalc.summary.reserveAmount ?? '0');

  const testDeparture = (periodIdx: number) => {
    const startMonth = periodIndexToMonthKey(firstMonthKey, periodIdx);
    // Only need simulation through periodIdx + gapMonths + 2 (exact for gap + 2 recovery months, avoids simulating 120-144m per probe!)
    const probeHorizon = Math.min(simHorizon, periodIdx + gapMonths + 2);
    const probeLedger: Ledger =
      simLedger.horizonMonths === probeHorizon
        ? simLedger
        : { ...simLedger, horizonMonths: probeHorizon };
    const verdict = evaluateDecisionSandbox(
      probeLedger,
      prePeriod,
      entries,
      {
        kind: 'career_break',
        title: `离职空窗 ${gapMonths} 个月`,
        startMonth,
        durationMonths: gapMonths,
        incomeRatioPct: 0,
        cutLivingPct,
        severanceAmount,
        pauseInvestments,
      },
      baseCalc,
    );
    // Inspect cash strictly during the gap and immediate 2 recovery months
    const checkEnd = Math.min(verdict.overlaySeries.length - 1, periodIdx + gapMonths + 1);
    let minCash = new Decimal(Infinity);
    for (let i = periodIdx; i <= checkEnd; i++) {
      const c = D(verdict.overlaySeries[i]?.decisionCash ?? '0');
      if (c.lt(minCash)) minCash = c;
    }
    // Also respect intraday deficit inside the gap by checking if firstBreachDateAfter falls in/after startMonth
    const gapStartIso = `${startMonth}-01`;
    const checkEndMonth = periodIndexToMonthKey(firstMonthKey, checkEnd);
    const gapEndIso = `${checkEndMonth}-31`;
    const hitNegativeDuringGap = Boolean(
      verdict.firstBreachDateAfter &&
        verdict.firstBreachDateAfter >= gapStartIso &&
        verdict.firstBreachDateAfter <= gapEndIso,
    );
    // If intraday dipped negative while month-end recovered, reflect that accurately
    const effectiveMinCash =
      hitNegativeDuringGap && minCash.gte(0)
        ? Decimal.min(minCash, D(verdict.minAvailAfter).plus(reserveFloor))
        : minCash;
    const solvent = !hitNegativeDuringGap && effectiveMinCash.gte(0);
    const reserveSafe = solvent && (reserveFloor.lte(0) || effectiveMinCash.gte(reserveFloor));
    const cashBefore = D(baseCalc.monthlyViews[Math.max(0, periodIdx - 1)]?.closingBalance ?? ledger.startingCash);
    return {
      periodIdx,
      startMonth,
      minCash: effectiveMinCash.isFinite() ? effectiveMinCash : new Decimal(0),
      solvent,
      reserveSafe,
      cashBefore,
    };
  };

  // Evaluate Month 1 (resigning right now)
  const nowRes = testDeparture(1);

  // If already solvent in Month 1, earliest safe is Month 1
  let earliestSafe: ReturnType<typeof testDeparture> | null = nowRes.solvent ? nowRes : null;
  let earliestReserveSafe: ReturnType<typeof testDeparture> | null = nowRes.reserveSafe ? nowRes : null;

  // Coarse + fine scan across [2 .. scanLimit] (fast & exact)
  if (!earliestSafe || (reserveFloor.gt(0) && !earliestReserveSafe)) {
    const fineLimit = Math.min(scanLimit, 36);
    for (let m = 2; m <= fineLimit; m++) {
      const r = testDeparture(m);
      if (!earliestSafe && r.solvent) earliestSafe = r;
      if (!earliestReserveSafe && r.reserveSafe) earliestReserveSafe = r;
      if (earliestSafe && (reserveFloor.lte(0) || earliestReserveSafe)) break;
    }

    if (!earliestSafe || (reserveFloor.gt(0) && !earliestReserveSafe)) {
      for (let m = fineLimit + 2; m <= scanLimit; m += 2) {
        const r = testDeparture(m);
        if (!earliestSafe && r.solvent) {
          const prev = testDeparture(m - 1);
          earliestSafe = prev.solvent ? prev : r;
        }
        if (!earliestReserveSafe && r.reserveSafe) {
          const prev = testDeparture(m - 1);
          earliestReserveSafe = prev.reserveSafe ? prev : r;
        }
        if (earliestSafe && (reserveFloor.lte(0) || earliestReserveSafe)) break;
      }
    }
  }

  const nowShortfall = nowRes.solvent ? new Decimal(0) : Decimal.max(new Decimal(0), nowRes.minCash.neg());

  return {
    gapMonths,
    severanceAmount,
    cutLivingPct,
    pauseInvestments,
    canResignNow: nowRes.solvent,
    nowMinCashDuringGap: toMoney2(nowRes.minCash),
    nowShortfall: toMoney2(nowShortfall),
    earliestSafePeriodIndex: earliestSafe?.periodIdx ?? null,
    earliestSafeMonthKey: earliestSafe?.startMonth ?? null,
    earliestSafeAge: earliestSafe
      ? computeAgeAtMonthKey(ledger.birthDate, earliestSafe.startMonth)
      : null,
    cashAtDeparture: earliestSafe ? toMoney2(earliestSafe.cashBefore) : null,
    minCashDuringSafeGap: earliestSafe ? toMoney2(earliestSafe.minCash) : null,
    earliestReserveSafePeriodIndex: earliestReserveSafe?.periodIdx ?? null,
    earliestReserveSafeMonthKey: earliestReserveSafe?.startMonth ?? null,
    monthlySalaryEstimate: toMoney2(monthlySalary),
    monthlyBurnNow: toMoney2(monthlyBurnNow),
  };
}

// ================= 2. Permanent Salary Shift / Policy Deduction Impact =================

export interface SalaryShiftImpactReport {
  effectiveMonthKey: string;
  fromMonth: number;
  deltaMonthly: string;
  newMonthlyAmount: string;
  minAvailDelta: string;
  finalNetWorthDelta: string;
  firstNegativeDateAfter: string | null;
  triggersNewCashGap: boolean;
}

export function evaluateSalaryShiftImpact(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  entryId: string,
  deltaMonthly: string,
  effectiveMonthKey: string,
): SalaryShiftImpactReport | null {
  const target = entries.find((e) => e.id === entryId && e.kind === 'income');
  if (!target) return null;
  const p = target.payload as IncomePayload;
  const baseAmt = D(p.amount ?? '0');
  const delta = D(deltaMonthly || '0');
  const newAmt = Decimal.max(new Decimal(0), baseAmt.plus(delta));
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  const fromMonth = monthKeyToPeriodIndex(firstMonthKey, effectiveMonthKey);

  const baseCalc = calculateCashflow(ledger, prePeriod, entries);
  const existingStages = normalizeAmountStages(p.amountStages, p.growthStages);
  const nextStages: AmountStage[] = [
    ...existingStages.filter((s) => s.fromMonth < fromMonth),
    {
      id: `shift_${fromMonth}`,
      fromMonth,
      toMonth: null,
      mode: 'fixed',
      amount: toExactStr(newAmt),
      label: delta.lt(0) ? '政策/降薪变动' : '调薪变动',
    },
  ];
  const nextEntries = entries.map((e) =>
    e.id === entryId
      ? {
          ...e,
          payload: {
            ...p,
            amountStages: nextStages,
            growthStages: undefined,
          },
        }
      : e,
  );
  const shiftCalc = calculateCashflow(ledger, prePeriod, nextEntries);
  const baseMin = D(baseCalc.summary.globalMinAvailableBuffer);
  const shiftMin = D(shiftCalc.summary.globalMinAvailableBuffer);
  const baseNw = D(baseCalc.summary.finalNetWorth ?? baseCalc.summary.finalBalance);
  const shiftNw = D(shiftCalc.summary.finalNetWorth ?? shiftCalc.summary.finalBalance);

  return {
    effectiveMonthKey,
    fromMonth,
    deltaMonthly: toMoney2(delta),
    newMonthlyAmount: toMoney2(newAmt),
    minAvailDelta: toMoney2(shiftMin.minus(baseMin)),
    finalNetWorthDelta: toMoney2(shiftNw.minus(baseNw)),
    firstNegativeDateAfter: shiftCalc.summary.firstNegativeDate,
    triggersNewCashGap:
      baseCalc.summary.firstNegativeDate === null && shiftCalc.summary.firstNegativeDate !== null,
  };
}

// ================= 3. Target-Age × Target-Net-Worth Investment Pacing Reverse-Solver =================

export interface ResolvedWealthGoalPoint {
  targetNetWorth: string;
  targetMonthKey: string;
  targetPeriodIndex: number;
  targetAge: number | null;
  withinCurrentHorizon: boolean;
}

export function resolveWealthGoalTargetMonth(
  ledger: Ledger,
  prePeriod: PrePeriod,
  goal: WealthGoalTarget,
): ResolvedWealthGoalPoint {
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  let targetMonthKey = goal.targetMonth || '';

  if (goal.targetAge && goal.targetAge > 0 && ledger.birthDate) {
    const bm = ledger.birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (bm) {
      const targetYear = Number(bm[1]) + Math.round(goal.targetAge);
      targetMonthKey = `${targetYear}-${bm[2]}`;
    }
  }
  if (!/^\d{4}-\d{2}$/.test(targetMonthKey)) {
    targetMonthKey = addMonths(firstMonthKey, Math.max(ledger.horizonMonths - 1, 59));
  }
  // Ensure target month is at least Period 1
  if (targetMonthKey < firstMonthKey) {
    targetMonthKey = firstMonthKey;
  }

  const targetPeriodIndex = Math.min(600, monthKeyToPeriodIndex(firstMonthKey, targetMonthKey));
  const resolvedMonthKey = periodIndexToMonthKey(firstMonthKey, targetPeriodIndex);
  const resolvedAge =
    computeAgeAtMonthKey(ledger.birthDate, resolvedMonthKey) ?? goal.targetAge ?? null;

  return {
    targetNetWorth: toMoney2(D(goal.targetNetWorth || '0')),
    targetMonthKey: resolvedMonthKey,
    targetPeriodIndex,
    targetAge: resolvedAge,
    withinCurrentHorizon: targetPeriodIndex <= ledger.horizonMonths,
  };
}

export interface StagedDcaPhaseSummary {
  fromMonth: number;
  toMonth: number | null;
  fromMonthKey: string;
  toMonthKey: string | null;
  monthlyAmount: string;
  label: string;
}

export interface WealthGoalCeilingBreakdown {
  horizonMonthsToTarget: number;
  totalOwnInflow: string;
  totalDebtRepayment: string;
  totalCoreLiving: string;
  totalSpecialOutflows: string;
  purePrincipalCeiling: string;
  postDebtSavingsRatePct: number;
}

export interface WealthGoalBottleneckDiagnosis {
  kind: 'on_track' | 'income_ceiling' | 'idle_cash' | 'spending_heavy' | 'mixed';
  /** Short badge label, e.g. '收入天花板' */
  badge: string;
  /** Concise 1-sentence strategic CFO verdict */
  summary: string;
}

export interface WealthGoalComboRecipes {
  /** Combo 1: One-step job-hop / promotion salary jump + balanced 6% DCA (85% surplus) */
  jobHopCombo: {
    primarySalaryEntryId: string;
    primarySalaryName: string;
    currentMonthlySalary: string;
    requiredMonthlySalary: string;
    raisePct: number;
    shiftStartMonthKey: string;
    shiftFromMonth: number;
    surplusPct: number;
    returnRatePct: string;
    resultingNetWorth: string;
    achievable: boolean;
  } | null;
  /** Combo 2: Sustained annual % raise (or side income) + steady compounding */
  annualRaiseCombo: {
    primarySalaryEntryId: string;
    primarySalaryName: string;
    requiredAnnualRaisePct: string;
    extraMonthlySideIncome: string;
    shiftStartMonthKey: string;
    shiftFromMonth: number;
    surplusPct: number;
    returnRatePct: string;
    resultingNetWorth: string;
    achievable: boolean;
  } | null;
  /** Combo 3: Keep current income & pace, trade a little time instead of over-stretching */
  timeHorizonCombo: {
    naturalReachPeriodIndex: number;
    naturalReachMonthKey: string;
    naturalReachAge: number | null;
    delayMonths: number;
  } | null;
}

export interface WealthGoalPacingReport {
  resolved: ResolvedWealthGoalPoint;
  /** Baseline projected net worth / cash / investments at target month */
  projectedNetWorth: string;
  projectedCash: string;
  projectedInvestments: string;
  /** Positive means shortfall to target; <= 0 means already on track or ahead */
  gapAmount: string;
  onTrack: boolean;
  /** Exact math-ceiling cashflow breakdown up to target month */
  ceilingBreakdown: WealthGoalCeilingBreakdown;
  /** Strategic CFO bottleneck diagnosis */
  bottleneck: WealthGoalBottleneckDiagnosis;
  /** Verified multi-lever actionable combo paths that actually reach the goal */
  comboRecipes: WealthGoalComboRecipes;
  /** Earliest period where baseline trajectory naturally reaches targetNetWorth (scanning up to +15y) */
  naturalReachPeriodIndex: number | null;
  naturalReachMonthKey: string | null;
  naturalReachAge: number | null;
  /** Primary active investment entry ID if found, else null (will create a new plan entry in 投资规划) */
  primaryInvestmentEntryId: string | null;
  primaryInvestmentName: string | null;
  currentReturnRatePct: string;
  /** Lever 1: Surplus percentage pacing (e.g. bump 70% -> 95% surplus investing) */
  surplusLever: {
    currentSurplusPct: number | null;
    recommendedSurplusPct: number;
    resultingNetWorth: string;
    solvesGoal: boolean;
    safeCashflow: boolean;
    startMonthKey: string;
  };
  /** Lever 2: Debt-aware multi-stage monthly DCA schedule (guaranteed no cash deficit) */
  stagedDcaLever: {
    phases: StagedDcaPhaseSummary[];
    stages: AmountStage[];
    resultingNetWorth: string;
    solvesGoal: boolean;
    safeCashflow: boolean;
  };
  /** Lever 3: Required annual return rate % keeping current/safe contributions */
  returnRateLever: {
    requiredAnnualReturnPct: string | null;
    currentAnnualReturnPct: string;
    achievableWithin20Pct: boolean;
    riskTier: 'conservative' | 'balanced' | 'growth' | 'aggressive';
    winRatePct: number | null;
  };
  /** Lever 4: Extra monthly savings (raise or expense trim) needed at current return rate */
  savingsBoostLever: {
    extraMonthlyNeeded: string;
    requiredAnnualRaisePct: string | null;
    resultingNetWorth: string;
    startMonthKey: string;
  };
}

export function solveWealthGoalPacing(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  goal: WealthGoalTarget,
): WealthGoalPacingReport {
  const resolved = resolveWealthGoalTargetMonth(ledger, prePeriod, goal);
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  const targetVal = D(resolved.targetNetWorth);
  const simHorizon = Math.min(600, Math.max(ledger.horizonMonths, resolved.targetPeriodIndex));
  const simLedger: Ledger =
    ledger.horizonMonths >= simHorizon ? ledger : { ...ledger, horizonMonths: simHorizon };

  const baseCalc = calculateCashflow(simLedger, prePeriod, entries);
  const targetMv =
    baseCalc.monthlyViews[resolved.targetPeriodIndex] ??
    baseCalc.monthlyViews[baseCalc.monthlyViews.length - 1];
  const projectedNw = D(targetMv?.endingNetWorth ?? targetMv?.closingBalance ?? '0');
  const projectedCash = D(targetMv?.closingBalance ?? '0');
  const projectedInv = D(targetMv?.endingInvestmentBalance ?? '0');
  const gap = targetVal.minus(projectedNw);
  const onTrack = gap.lte(0);

  // Find natural reach period (extend scan up to +180 months if not reached yet)
  let naturalReachPeriodIndex: number | null = null;
  for (const mv of baseCalc.monthlyViews) {
    if (mv.periodIndex > 0 && D(mv.endingNetWorth ?? mv.closingBalance).gte(targetVal)) {
      naturalReachPeriodIndex = mv.periodIndex;
      break;
    }
  }
  if (naturalReachPeriodIndex === null && simHorizon < 600) {
    const extHorizon = Math.min(600, resolved.targetPeriodIndex + 180);
    const extCalc = calculateCashflow(
      { ...simLedger, horizonMonths: extHorizon },
      prePeriod,
      entries,
    );
    for (const mv of extCalc.monthlyViews) {
      if (mv.periodIndex > 0 && D(mv.endingNetWorth ?? mv.closingBalance).gte(targetVal)) {
        naturalReachPeriodIndex = mv.periodIndex;
        break;
      }
    }
  }
  const naturalReachMonthKey =
    naturalReachPeriodIndex !== null
      ? periodIndexToMonthKey(firstMonthKey, naturalReachPeriodIndex)
      : null;
  const naturalReachAge =
    naturalReachMonthKey !== null
      ? computeAgeAtMonthKey(ledger.birthDate, naturalReachMonthKey)
      : null;

  const disabledGroups = new Set((ledger.planGroups ?? []).filter((g) => !g.enabled).map((g) => g.id));
  const activeInvEntries = entries.filter(
    (e) =>
      e.isActive &&
      e.kind === 'investment' &&
      (!e.groupId || !disabledGroups.has(e.groupId)) &&
      ((e.payload as InvestmentPayload).assetCategory ?? 'general') === 'general',
  );
  const primaryInv = activeInvEntries[0] ?? null;
  const primaryInvPayload = primaryInv ? (primaryInv.payload as InvestmentPayload) : null;
  const currentReturnRate = primaryInvPayload
    ? D(primaryInvPayload.returnRate || '4')
    : new Decimal(4);

  // Identify safe start month (after global tightest cash point or first debt-free relief)
  const debtFreeMs = (baseCalc.summary.milestones ?? []).find((m) => m.kind === 'debt_free');
  const firstReliefTp = baseCalc.summary.turningPoints[0] ?? null;
  const safeStartPeriod = primaryInvPayload?.startMonth
    ? monthKeyToPeriodIndex(firstMonthKey, primaryInvPayload.startMonth)
    : firstReliefTp
      ? Math.min(resolved.targetPeriodIndex, firstReliefTp.periodIndex)
      : Math.min(resolved.targetPeriodIndex, Math.max(1, baseCalc.summary.globalMinPeriodIndex + 1));
  const safeStartMonthKey = periodIndexToMonthKey(firstMonthKey, safeStartPeriod);

  const cloneWithInvestment = (
    updater: (payload: InvestmentPayload) => InvestmentPayload,
    overrideReturn?: string,
  ): Entry[] => {
    if (primaryInv && primaryInvPayload) {
      return entries.map((e) =>
        e.id === primaryInv.id
          ? {
              ...e,
              payload: updater({
                ...primaryInvPayload,
                ...(overrideReturn !== undefined ? { returnRate: overrideReturn, returnStages: undefined } : {}),
              }),
            }
          : e,
      );
    }
    const synthPayload = updater({
      amount: '0',
      initialPrincipal: '0',
      contributionMode: 'surplus_pct',
      surplusPct: '70',
      frequency: 'monthly',
      dayOfMonth: ledger.paydayDay,
      returnRate: overrideReturn ?? toExactStr(currentReturnRate),
      returnRatePeriod: 'annual',
      startMonth: safeStartMonthKey,
      endMonth: null,
      pauseWhenBelowReserve: true,
      assetCategory: 'general',
    });
    const now = new Date().toISOString();
    return [
      ...entries,
      {
        id: '__goal_synth_inv__',
        ledgerId: ledger.id,
        code: 'goal_synth_inv',
        kind: 'investment',
        name: '目标定投计划',
        source: '目标反推',
        isActive: true,
        confirmedStatus: 'assumed',
        branchMode: 'certain',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: '',
        sortOrder: 950,
        payload: synthPayload,
        createdAt: now,
        updatedAt: now,
      },
    ];
  };

  const evalTarget = (testEntries: Entry[]) => {
    const c = calculateCashflow(simLedger, prePeriod, testEntries);
    const mv = c.monthlyViews[resolved.targetPeriodIndex] ?? c.monthlyViews[c.monthlyViews.length - 1];
    const nw = D(mv?.endingNetWorth ?? mv?.closingBalance ?? '0');
    const safe =
      c.summary.firstNegativeDate === null ||
      (baseCalc.summary.firstNegativeDate !== null &&
        D(c.summary.globalMinBalance).gte(D(baseCalc.summary.globalMinBalance)));
    return { nw, safe, calc: c };
  };

  // --- Lever 1: Surplus Percentage Pacing ---
  const currentSurplusPct =
    primaryInvPayload?.contributionMode === 'surplus_pct'
      ? Math.round(D(primaryInvPayload.surplusPct || '0').toNumber())
      : null;

  const evalSurplus = (pct: number) =>
    evalTarget(
      cloneWithInvestment((p) => ({
        ...p,
        contributionMode: 'surplus_pct',
        surplusPct: String(pct),
        contributionStages: undefined,
        startMonth: p.startMonth ?? safeStartMonthKey,
        pauseWhenBelowReserve: true,
      })),
    );

  const maxSurplusTest = evalSurplus(100);
  let recSurplusPct = 100;
  let recSurplusRes = maxSurplusTest;
  if (maxSurplusTest.nw.gte(targetVal)) {
    let lo = currentSurplusPct ?? 10;
    let hi = 100;
    for (let it = 0; it < 7; it++) {
      const mid = Math.round((lo + hi) / 2);
      const r = evalSurplus(mid);
      if (r.nw.gte(targetVal)) {
        recSurplusPct = mid;
        recSurplusRes = r;
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
  }

  // --- Lever 2: Debt-Aware Multi-Stage Monthly DCA Schedule ---
  // Partition horizon into up to 3 natural cashflow phases (debt-heavy -> mid-relief -> debt-free)
  const p1End = firstReliefTp && firstReliefTp.periodIndex > 1 && firstReliefTp.periodIndex < resolved.targetPeriodIndex
    ? firstReliefTp.periodIndex - 1
    : 0;
  const p2End =
    debtFreeMs &&
    debtFreeMs.periodIndex > p1End + 1 &&
    debtFreeMs.periodIndex < resolved.targetPeriodIndex
      ? debtFreeMs.periodIndex
      : 0;

  // Measure average positive free monthly cashflow (ownNetCashflow BEFORE existing investment outflow) in each phase
  const pureNoInvEntries = primaryInv
    ? entries.filter((e) => e.id !== primaryInv.id)
    : entries;
  const pureNoInvCalc = calculateCashflow(simLedger, prePeriod, pureNoInvEntries);

  const phaseBounds: Array<{ from: number; to: number | null; label: string }> = [];
  if (p1End > 0) {
    phaseBounds.push({ from: 1, to: p1End, label: '清债高压期' });
    if (p2End > p1End) {
      phaseBounds.push({ from: p1End + 1, to: p2End, label: '减负爬坡期' });
      phaseBounds.push({ from: p2End + 1, to: null, label: '无债冲刺期' });
    } else {
      phaseBounds.push({ from: p1End + 1, to: null, label: '清债后冲刺期' });
    }
  } else if (p2End > 0) {
    phaseBounds.push({ from: 1, to: p2End, label: '分期过渡期' });
    phaseBounds.push({ from: p2End + 1, to: null, label: '无债冲刺期' });
  } else {
    phaseBounds.push({ from: 1, to: null, label: '全程定投期' });
  }

  const phaseCaps = phaseBounds.map((pb) => {
    const endM = Math.min(resolved.targetPeriodIndex, pb.to ?? resolved.targetPeriodIndex);
    let totalPos = new Decimal(0);
    let cnt = 0;
    for (let m = pb.from; m <= endM; m++) {
      const mv = pureNoInvCalc.monthlyViews[m];
      if (!mv) continue;
      const net = D(mv.ownNetCashflow);
      if (net.gt(0)) totalPos = totalPos.plus(net);
      cnt += 1;
    }
    const avg = cnt > 0 ? totalPos.div(cnt) : new Decimal(0);
    // Keep 15% cash cushion on average monthly net surplus; 0 in heavy debt phase if tight
    const safeCap =
      pb.label === '清债高压期' && avg.lt(1500)
        ? new Decimal(0)
        : Decimal.max(new Decimal(0), avg.mul('0.85').div(100).floor().mul(100));
    return safeCap;
  });

  const buildStagedDca = (scale: number): { stages: AmountStage[]; phases: StagedDcaPhaseSummary[] } => {
    const stages: AmountStage[] = [];
    const phases: StagedDcaPhaseSummary[] = [];
    phaseBounds.forEach((pb, i) => {
      const amt = phaseCaps[i].mul(scale).div(100).round().mul(100);
      stages.push({
        id: `goal_stg_${i + 1}`,
        fromMonth: pb.from,
        toMonth: pb.to,
        mode: 'fixed',
        amount: toExactStr(amt),
        label: pb.label,
      });
      phases.push({
        fromMonth: pb.from,
        toMonth: pb.to,
        fromMonthKey: periodIndexToMonthKey(firstMonthKey, pb.from),
        toMonthKey: pb.to !== null ? periodIndexToMonthKey(firstMonthKey, pb.to) : null,
        monthlyAmount: toMoney2(amt),
        label: pb.label,
      });
    });
    return { stages, phases };
  };

  const evalStaged = (scale: number) => {
    const built = buildStagedDca(scale);
    const res = evalTarget(
      cloneWithInvestment((p) => ({
        ...p,
        contributionMode: 'fixed',
        amount: built.stages[0]?.amount ?? '0',
        contributionStages: built.stages,
        startMonth: firstMonthKey,
        pauseWhenBelowReserve: true,
      })),
    );
    return { ...built, ...res };
  };

  let bestStaged = evalStaged(1.0);
  if (bestStaged.nw.gte(targetVal) && bestStaged.safe) {
    // Binary search lowest comfortable scale in [0.1, 1.0] that still achieves targetVal safely
    let lo = 0.1;
    let hi = 1.0;
    for (let it = 0; it < 7; it++) {
      const mid = (lo + hi) / 2;
      const r = evalStaged(mid);
      if (r.nw.gte(targetVal) && r.safe) {
        bestStaged = r;
        hi = mid;
      } else {
        lo = mid;
      }
    }
  } else if (!bestStaged.safe) {
    // Dial down until guaranteed cashflow-safe
    let lo = 0;
    let hi = 1.0;
    for (let it = 0; it < 6; it++) {
      const mid = (lo + hi) / 2;
      const r = evalStaged(mid);
      if (r.safe) {
        bestStaged = r;
        lo = mid;
      } else {
        hi = mid;
      }
    }
  }

  // --- Lever 3: Required Annual Return Rate % ---
  const evalReturn = (apr: number) => {
    const testEntries =
      primaryInv && primaryInvPayload
        ? cloneWithInvestment((p) => p, apr.toFixed(2))
        : cloneWithInvestment(
            (p) => ({
              ...p,
              contributionMode: 'surplus_pct',
              surplusPct: '80',
              startMonth: safeStartMonthKey,
              pauseWhenBelowReserve: true,
            }),
            apr.toFixed(2),
          );
    return evalTarget(testEntries);
  };

  let reqApr: number | null = null;
  if (onTrack) {
    reqApr = currentReturnRate.toNumber();
  } else {
    const at20 = evalReturn(20);
    if (at20.nw.gte(targetVal)) {
      let lo = Math.max(0, currentReturnRate.toNumber());
      let hi = 20;
      for (let it = 0; it < 8; it++) {
        const mid = (lo + hi) / 2;
        if (evalReturn(mid).nw.gte(targetVal)) {
          reqApr = mid;
          hi = mid;
        } else {
          lo = mid;
        }
      }
    }
  }

  const riskTier: WealthGoalPacingReport['returnRateLever']['riskTier'] =
    reqApr === null || reqApr > 12
      ? 'aggressive'
      : reqApr > 8
        ? 'growth'
        : reqApr > 4.5
          ? 'balanced'
          : 'conservative';

  // Quick 200-path win-rate estimate at the required (or current) return rate
  let winRatePct: number | null = null;
  if (reqApr !== null && reqApr <= 20) {
    const vol = riskTier === 'conservative' ? 4 : riskTier === 'balanced' ? 12 : riskTier === 'growth' ? 18 : 24;
    const mcEntries =
      primaryInv && primaryInvPayload
        ? cloneWithInvestment((p) => p, reqApr.toFixed(2))
        : cloneWithInvestment(
            (p) => ({
              ...p,
              contributionMode: 'surplus_pct',
              surplusPct: '80',
              startMonth: safeStartMonthKey,
              pauseWhenBelowReserve: true,
            }),
            reqApr.toFixed(2),
          );
    const mc = runMonteCarloAndStressTest(simLedger, prePeriod, mcEntries, {
      simulations: 200,
      annualVolatilityPct: vol,
      skipStressChecks: true,
    });
    const pt = mc.monteCarlo.series[resolved.targetPeriodIndex] ?? mc.monteCarlo.series[mc.monteCarlo.series.length - 1];
    if (pt) {
      const p10 = D(pt.p10NetWorth);
      const p50 = D(pt.p50NetWorth);
      const p90 = D(pt.p90NetWorth);
      if (p10.gte(targetVal)) winRatePct = 92;
      else if (p50.gte(targetVal)) {
        const frac = p50.minus(p10).gt(0) ? targetVal.minus(p10).div(p50.minus(p10)).toNumber() : 0.5;
        winRatePct = Math.round(90 - frac * 40);
      } else if (p90.gte(targetVal)) {
        const frac = p90.minus(p50).gt(0) ? targetVal.minus(p50).div(p90.minus(p50)).toNumber() : 0.5;
        winRatePct = Math.round(50 - frac * 40);
      } else {
        winRatePct = 8;
      }
    }
  }

  // --- Lever 4: Extra Monthly Savings / Annual Raise ---
  const remainingMonths = Math.max(1, resolved.targetPeriodIndex - safeStartPeriod + 1);
  const rMonth = currentReturnRate.div(100).div(12);
  const fvFactor = rMonth.gt(0)
    ? new Decimal(1).plus(rMonth).pow(remainingMonths).minus(1).div(rMonth)
    : new Decimal(remainingMonths);
  const extraMonthlyNeeded = onTrack
    ? new Decimal(0)
    : Decimal.max(new Decimal(0), gap.div(fvFactor).div(50).ceil().mul(50));

  // Estimate equivalent annual raise % on active monthly salary
  const activeMonthlySalaryEntries = entries
    .filter(
      (e) =>
        e.isActive &&
        e.kind === 'income' &&
        (!e.groupId || !disabledGroups.has(e.groupId)) &&
        (e.payload as IncomePayload).frequency === 'monthly' &&
        D((e.payload as IncomePayload).amount ?? '0').gt(0),
    )
    .sort((a, b) => D((b.payload as IncomePayload).amount ?? '0').minus(D((a.payload as IncomePayload).amount ?? '0')).toNumber());

  const primarySalaryEntry = activeMonthlySalaryEntries[0] ?? null;
  const monthlySalary = activeMonthlySalaryEntries.reduce(
    (sum, e) => sum.plus(D((e.payload as IncomePayload).amount ?? '0')),
    new Decimal(0),
  );

  let reqAnnualRaisePct: string | null = null;
  if (!onTrack && monthlySalary.gt(0)) {
    const years = Math.max(1, remainingMonths / 12);
    // Approximate compounding raise needed so average extra monthly salary over the horizon covers extraMonthlyNeeded
    const avgRatio = extraMonthlyNeeded.div(monthlySalary).toNumber();
    const estAnnualPct = (Math.pow(1 + avgRatio * 1.85, 1 / years) - 1) * 100;
    if (estAnnualPct > 0 && estAnnualPct <= 35) {
      reqAnnualRaisePct = estAnnualPct.toFixed(1);
    }
  }

  // --- Exact Math-Ceiling Breakdown across [0 .. targetPeriodIndex] (using pureNoInvCalc so DCA isn't counted as spending!) ---
  const entryById = new Map(entries.map((e) => [e.id, e]));
  let sumOwnInflow = new Decimal(0);
  let sumFinInflow = new Decimal(0);
  let sumDebtOutflow = new Decimal(0);
  let sumCoreLiving = new Decimal(0);
  let sumNonInvOutflow = new Decimal(0);

  for (const ev of pureNoInvCalc.events) {
    if (ev.periodIndex > resolved.targetPeriodIndex) continue;
    const amt = D(ev.amount);
    if (ev.flowType === 'own_inflow') {
      sumOwnInflow = sumOwnInflow.plus(amt);
      continue;
    }
    if (ev.flowType === 'financing_inflow') {
      sumFinInflow = sumFinInflow.plus(amt);
      continue;
    }
    if (ev.tags.includes('investment') || ev.tags.includes('dca')) continue;
    sumNonInvOutflow = sumNonInvOutflow.plus(amt);

    const isDebtEv =
      ev.flowType === 'repayment' ||
      ev.tags.includes('installment') ||
      ev.tags.includes('loan_payment') ||
      ev.tags.includes('loan_settlement');
    if (isDebtEv) {
      sumDebtOutflow = sumDebtOutflow.plus(amt);
      continue;
    }
    const src = ev.entryId ? entryById.get(ev.entryId) : null;
    const isCoreLivingEv =
      ev.tags.includes('pre_period') ||
      ev.tags.includes('daily_overspend') ||
      Boolean(
        src &&
          src.kind === 'recurring' &&
          ((src.payload as RecurringPayload).frequency ?? 'monthly') === 'monthly' &&
          ['rent', 'living', 'commute'].includes((src.payload as RecurringPayload).subKind),
      );
    if (isCoreLivingEv) {
      sumCoreLiving = sumCoreLiving.plus(amt);
    }
  }

  const pureTargetMv =
    pureNoInvCalc.monthlyViews[resolved.targetPeriodIndex] ??
    pureNoInvCalc.monthlyViews[pureNoInvCalc.monthlyViews.length - 1];
  const pureTargetEndDebt = D(pureTargetMv?.endingFinancingDebt ?? '0');
  const netDebtRepayment = Decimal.max(
    new Decimal(0),
    sumDebtOutflow.minus(sumFinInflow).plus(pureTargetEndDebt),
  );
  const totalSpecialOutflows = Decimal.max(
    new Decimal(0),
    sumNonInvOutflow.minus(sumDebtOutflow).minus(sumCoreLiving),
  );
  const purePrincipalCeiling = D(pureTargetMv?.endingNetWorth ?? pureTargetMv?.closingBalance ?? '0');

  // Measure post-debt steady savings rate (using post-debt months or second half of horizon)
  const steadyStart =
    debtFreeMs && debtFreeMs.periodIndex < resolved.targetPeriodIndex
      ? debtFreeMs.periodIndex + 1
      : Math.max(1, Math.floor(resolved.targetPeriodIndex / 2));
  let steadyIn = new Decimal(0);
  let steadyNet = new Decimal(0);
  for (let m = steadyStart; m <= resolved.targetPeriodIndex; m++) {
    const mv = pureNoInvCalc.monthlyViews[m];
    if (!mv) continue;
    steadyIn = steadyIn.plus(D(mv.ownInflowTotal));
    steadyNet = steadyNet.plus(D(mv.ownNetCashflow));
  }
  const postDebtSavingsRatePct = steadyIn.gt(0)
    ? Math.max(0, Math.min(99, Math.round(steadyNet.div(steadyIn).mul(100).toNumber())))
    : 0;

  const ceilingBreakdown: WealthGoalCeilingBreakdown = {
    horizonMonthsToTarget: resolved.targetPeriodIndex,
    totalOwnInflow: toMoney2(sumOwnInflow),
    totalDebtRepayment: toMoney2(netDebtRepayment),
    totalCoreLiving: toMoney2(sumCoreLiving),
    totalSpecialOutflows: toMoney2(totalSpecialOutflows),
    purePrincipalCeiling: toMoney2(purePrincipalCeiling),
    postDebtSavingsRatePct,
  };

  // --- Strategic CFO Bottleneck Diagnosis ---
  const singleLeverSolves = recSurplusRes.nw.gte(targetVal) || bestStaged.nw.gte(targetVal);
  let bottleneck: WealthGoalBottleneckDiagnosis;
  if (onTrack) {
    bottleneck = {
      kind: 'on_track',
      badge: '节奏已达标',
      summary: `当前收支与投资节奏已足够达标（稳态储蓄率约 ${postDebtSavingsRatePct}%），保持纪律并守住应急底线即可`,
    };
  } else if (singleLeverSolves) {
    bottleneck = {
      kind: 'idle_cash',
      badge: '资金利用率可提升',
      summary: `你的收入底子足够达标，只需提高清债后的结余定投比例（或启用阶梯定投）即可在不断流前提下冲线`,
    };
  } else if (postDebtSavingsRatePct >= 50) {
    bottleneck = {
      kind: 'income_ceiling',
      badge: '收入天花板',
      summary: `你的节流已接近极限（清债后储蓄率约 ${postDebtSavingsRatePct}%），单靠省钱或定投比例已触顶——破局主力杠杆是提升收入（跳槽/涨薪/副业），或放宽达成岁数`,
    };
  } else if (postDebtSavingsRatePct < 35) {
    bottleneck = {
      kind: 'spending_heavy',
      badge: '开支占比偏高',
      summary: `当前稳态储蓄率约 ${postDebtSavingsRatePct}%，建议同步优化非刚性开支、提高定投比例并结合涨薪加速冲线`,
    };
  } else {
    bottleneck = {
      kind: 'mixed',
      badge: '收入与定投双杠杆',
      summary: `单靠调定投比例尚有缺口（稳态储蓄率 ${postDebtSavingsRatePct}%），建议结合下方「涨薪 + 均衡定投」组合方案同步推进`,
    };
  }

  // --- Verified Multi-Lever Executable Combo Recipes (tested via real calculateCashflow!) ---
  const comboShiftPeriod = safeStartPeriod;
  const comboShiftMonthKey = safeStartMonthKey;

  const applyComboEntries = (
    salaryStage: AmountStage,
    surplusPct: number,
    aprStr: string,
  ): Entry[] => {
    const withInv = cloneWithInvestment(
      (p) => ({
        ...p,
        contributionMode: 'surplus_pct',
        surplusPct: String(surplusPct),
        contributionStages: undefined,
        startMonth: p.startMonth ?? comboShiftMonthKey,
        pauseWhenBelowReserve: true,
      }),
      aprStr,
    );
    if (!primarySalaryEntry) return withInv;
    return withInv.map((e) => {
      if (e.id !== primarySalaryEntry.id) return e;
      const ip = e.payload as IncomePayload;
      const existing = normalizeAmountStages(ip.amountStages, ip.growthStages).filter(
        (st) => st.fromMonth < comboShiftPeriod,
      );
      return {
        ...e,
        payload: {
          ...ip,
          amountStages: [...existing, salaryStage],
          growthStages: undefined,
        },
      };
    });
  };

  // Combo 1: Job-hop / Promotion step raise + 85% surplus at 6.0% balanced APR
  let jobHopCombo: WealthGoalComboRecipes['jobHopCombo'] = null;
  if (!onTrack && primarySalaryEntry) {
    const curSal = D((primarySalaryEntry.payload as IncomePayload).amount ?? '0');
    const comboSurplus = Math.max(85, currentSurplusPct ?? 85);
    const comboApr = Math.max(6, currentReturnRate.toNumber()).toFixed(1);
    const evalSalaryStep = (salAmt: number) =>
      evalTarget(
        applyComboEntries(
          {
            id: 'combo_sal_step',
            fromMonth: comboShiftPeriod,
            toMonth: null,
            mode: 'fixed',
            amount: salAmt.toFixed(0),
            label: '目标调薪计划',
          },
          comboSurplus,
          comboApr,
        ),
      );
    const loStart = Math.ceil(curSal.toNumber() / 500) * 500;
    const hiCap = Math.max(loStart + 5000, Math.ceil(curSal.mul(3).toNumber() / 500) * 500);
    const atCap = evalSalaryStep(hiCap);
    let solvedSal = hiCap;
    let solvedRes = atCap;
    if (atCap.nw.gte(targetVal)) {
      let lo = loStart;
      let hi = hiCap;
      for (let it = 0; it < 7; it++) {
        const mid = Math.ceil((lo + hi) / 2 / 500) * 500;
        const r = evalSalaryStep(mid);
        if (r.nw.gte(targetVal)) {
          solvedSal = mid;
          solvedRes = r;
          hi = mid;
        } else {
          lo = mid + 500;
        }
        if (lo >= hi) break;
      }
    }
    const raisePct = curSal.gt(0)
      ? Math.max(0, Math.round(((solvedSal - curSal.toNumber()) / curSal.toNumber()) * 100))
      : 0;
    jobHopCombo = {
      primarySalaryEntryId: primarySalaryEntry.id,
      primarySalaryName: primarySalaryEntry.name,
      currentMonthlySalary: toMoney2(curSal),
      requiredMonthlySalary: toMoney2(D(solvedSal)),
      raisePct,
      shiftStartMonthKey: comboShiftMonthKey,
      shiftFromMonth: comboShiftPeriod,
      surplusPct: comboSurplus,
      returnRatePct: comboApr,
      resultingNetWorth: toMoney2(solvedRes.nw),
      achievable: solvedRes.nw.gte(targetVal),
    };
  }

  // Combo 2: Sustained annual % raise + steady current return rate (or >=4%) + 85% surplus
  let annualRaiseCombo: WealthGoalComboRecipes['annualRaiseCombo'] = null;
  if (!onTrack && primarySalaryEntry) {
    const comboSurplus = Math.max(85, currentSurplusPct ?? 85);
    const steadyApr = currentReturnRate.toDecimalPlaces(1).toFixed(1);
    const evalAnnualRate = (pct: number) =>
      evalTarget(
        applyComboEntries(
          {
            id: 'combo_sal_rate',
            fromMonth: comboShiftPeriod,
            toMonth: null,
            mode: 'rate',
            rate: pct.toFixed(1),
            period: 'annual',
            label: '年度涨薪计划',
          },
          comboSurplus,
          steadyApr,
        ),
      );
    const atMaxRate = evalAnnualRate(25);
    let solvedRate = 25;
    let solvedRes = atMaxRate;
    if (atMaxRate.nw.gte(targetVal)) {
      let lo = 1;
      let hi = 25;
      for (let it = 0; it < 7; it++) {
        const mid = Math.round(((lo + hi) / 2) * 2) / 2; // 0.5% steps
        const r = evalAnnualRate(mid);
        if (r.nw.gte(targetVal)) {
          solvedRate = mid;
          solvedRes = r;
          hi = mid;
        } else {
          lo = mid + 0.5;
        }
        if (lo >= hi) break;
      }
    }
    annualRaiseCombo = {
      primarySalaryEntryId: primarySalaryEntry.id,
      primarySalaryName: primarySalaryEntry.name,
      requiredAnnualRaisePct: solvedRate.toFixed(1),
      extraMonthlySideIncome: toMoney2(extraMonthlyNeeded),
      shiftStartMonthKey: comboShiftMonthKey,
      shiftFromMonth: comboShiftPeriod,
      surplusPct: comboSurplus,
      returnRatePct: steadyApr,
      resultingNetWorth: toMoney2(solvedRes.nw),
      achievable: solvedRes.nw.gte(targetVal),
    };
  }

  // Combo 3: Trade time instead of over-stretching income
  const timeHorizonCombo: WealthGoalComboRecipes['timeHorizonCombo'] =
    !onTrack &&
    naturalReachPeriodIndex !== null &&
    naturalReachMonthKey !== null &&
    naturalReachPeriodIndex > resolved.targetPeriodIndex
      ? {
          naturalReachPeriodIndex,
          naturalReachMonthKey,
          naturalReachAge,
          delayMonths: naturalReachPeriodIndex - resolved.targetPeriodIndex,
        }
      : null;

  return {
    resolved,
    projectedNetWorth: toMoney2(projectedNw),
    projectedCash: toMoney2(projectedCash),
    projectedInvestments: toMoney2(projectedInv),
    gapAmount: toMoney2(gap),
    onTrack,
    ceilingBreakdown,
    bottleneck,
    comboRecipes: {
      jobHopCombo,
      annualRaiseCombo,
      timeHorizonCombo,
    },
    naturalReachPeriodIndex,
    naturalReachMonthKey,
    naturalReachAge,
    primaryInvestmentEntryId: primaryInv?.id ?? null,
    primaryInvestmentName: primaryInv?.name ?? null,
    currentReturnRatePct: currentReturnRate.toDecimalPlaces(2).toFixed(1),
    surplusLever: {
      currentSurplusPct,
      recommendedSurplusPct: recSurplusPct,
      resultingNetWorth: toMoney2(recSurplusRes.nw),
      solvesGoal: recSurplusRes.nw.gte(targetVal),
      safeCashflow: recSurplusRes.safe,
      startMonthKey: primaryInvPayload?.startMonth ?? safeStartMonthKey,
    },
    stagedDcaLever: {
      phases: bestStaged.phases,
      stages: bestStaged.stages,
      resultingNetWorth: toMoney2(bestStaged.nw),
      solvesGoal: bestStaged.nw.gte(targetVal),
      safeCashflow: bestStaged.safe,
    },
    returnRateLever: {
      requiredAnnualReturnPct: reqApr !== null ? reqApr.toFixed(1) : null,
      currentAnnualReturnPct: currentReturnRate.toDecimalPlaces(1).toFixed(1),
      achievableWithin20Pct: reqApr !== null && reqApr <= 20,
      riskTier,
      winRatePct,
    },
    savingsBoostLever: {
      extraMonthlyNeeded: toMoney2(extraMonthlyNeeded),
      requiredAnnualRaisePct: reqAnnualRaisePct,
      resultingNetWorth: toMoney2(projectedNw.plus(extraMonthlyNeeded.mul(fvFactor))),
      startMonthKey: safeStartMonthKey,
    },
  };
}
