import { D, Decimal, isNonEmptyDecimal, toExactStr, toMoney2 } from './decimal.js';
import {
  addMonths,
  calculateCashflow,
  computeAgeAtMonthKey,
  makeMonthDate,
  monthDiff,
  parseIsoDate,
  toMonthKey,
} from './engine.js';
import type {
  CalculationResult,
  CreditCardAccount,
  Entry,
  Ledger,
  LiabilityPayload,
  LifeMilestoneGoal,
  PlanGroup,
  PrePeriod,
  RateStage,
  RollingForecastAnchor,
} from './types.js';

// ================= 1. Multi-Credit-Card Exact Statement / Repay Cycle Math =================

/**
 * Resolves the exact repayment month & date for a credit card purchase given the card's
 * statement closing day (`statementDay`) and payment due day (`repayDay`).
 *
 * Examples:
 * - Card A: statementDay = 5, repayDay = 23 (same-month due):
 *   - Spend 2027-01-03 (<= 5) -> billed Jan 5 -> due 2027-01-23
 *   - Spend 2027-01-06 (> 5)  -> billed Feb 5 -> due 2027-02-23 (48 days interest-free!)
 * - Card B: statementDay = 20, repayDay = 8 (next-month due):
 *   - Spend 2027-01-15 (<= 20) -> billed Jan 20 -> due 2027-02-08
 *   - Spend 2027-01-25 (> 20)  -> billed Feb 20 -> due 2027-03-08 (42 days interest-free!)
 */
export function resolveCreditCardRepayDate(
  spendDate: string,
  statementDay: number,
  repayDay: number,
): { statementMonth: string; repayMonth: string; repayDate: string } {
  const { d } = parseIsoDate(spendDate);
  const spendMonth = toMonthKey(spendDate);
  const stmtDay = Math.max(1, Math.min(28, Math.round(statementDay || 5)));
  const dueDay = Math.max(1, Math.min(28, Math.round(repayDay || 23)));

  // If spent after statement closing day, it lands on next month's statement
  const statementMonth = d <= stmtDay ? spendMonth : addMonths(spendMonth, 1);
  // If due day is after statement day, payment is in the same month as statement; otherwise next month
  const repayMonth = dueDay > stmtDay ? statementMonth : addMonths(statementMonth, 1);
  const repayDate = makeMonthDate(repayMonth, dueDay);
  return { statementMonth, repayMonth, repayDate };
}

export function findCreditCard(
  cards: CreditCardAccount[] | undefined,
  cardId: string | null | undefined,
): CreditCardAccount | null {
  if (!cards || cards.length === 0) return null;
  if (cardId) {
    const exact = cards.find((c) => c.id === cardId && c.enabled);
    if (exact) return exact;
  }
  return null;
}

// ================= 2. Pro Mortgage Amortization & Prepayment Comparison =================

export function resolveRateStageAnnualPct(
  baseAnnualPct: string | null | undefined,
  rateStages: RateStage[] | undefined,
  periodIndex1Based: number,
): Decimal {
  if (rateStages && rateStages.length > 0) {
    for (let i = rateStages.length - 1; i >= 0; i--) {
      const st = rateStages[i];
      if (
        periodIndex1Based >= st.fromMonth &&
        (st.toMonth === null || periodIndex1Based <= st.toMonth)
      ) {
        const r = D(st.rate || '0');
        return st.period === 'monthly' ? r.mul(12) : r;
      }
    }
  }
  return D(baseAnnualPct || '0');
}

export function computeMortgageMonthlyPayment(
  principal: Decimal,
  annualRatePct: Decimal,
  remainingPeriods: number,
  method: 'equal_installment' | 'equal_principal' = 'equal_installment',
): { payment: Decimal; principalPart: Decimal; interestPart: Decimal } {
  if (principal.lte(0) || remainingPeriods <= 0) {
    return {
      payment: new Decimal(0),
      principalPart: new Decimal(0),
      interestPart: new Decimal(0),
    };
  }
  const r = Decimal.max(0, annualRatePct).div(100).div(12);
  if (method === 'equal_principal') {
    const pPart = remainingPeriods === 1 ? principal : principal.div(remainingPeriods);
    const interest = principal.mul(r);
    return { payment: pPart.plus(interest), principalPart: pPart, interestPart: interest };
  }
  if (r.lte(0)) {
    const pPart = remainingPeriods === 1 ? principal : principal.div(remainingPeriods);
    return { payment: pPart, principalPart: pPart, interestPart: new Decimal(0) };
  }
  const pow = new Decimal(1).plus(r).pow(remainingPeriods);
  const pmt = principal.mul(r).mul(pow).div(pow.minus(1));
  const interest = principal.mul(r);
  const pPart = remainingPeriods === 1 ? principal : Decimal.min(principal, Decimal.max(0, pmt.minus(interest)));
  return { payment: pPart.plus(interest), principalPart: pPart, interestPart: interest };
}

export interface MortgagePrepaymentCompare {
  prepayAmount: string;
  originalRemainingInterest: string;
  shortenTerm: {
    newRemainingPeriods: number;
    monthsSaved: number;
    newMonthlyPayment: string;
    remainingInterest: string;
    interestSaved: string;
  };
  reducePayment: {
    newRemainingPeriods: number;
    newMonthlyPayment: string;
    monthlyReduction: string;
    remainingInterest: string;
    interestSaved: string;
  };
}

/**
 * Exact apples-to-apples comparison of "缩短年限 (shorten_term)" vs "减少月供 (reduce_payment)"
 * for a mortgage/loan entry with `principalBalance` & `annualRatePct`.
 */
export function compareMortgagePrepaymentModes(
  payload: LiabilityPayload,
  prepayAmountStr: string,
): MortgagePrepaymentCompare | null {
  if (!isNonEmptyDecimal(payload.principalBalance) || D(payload.principalBalance).lte(0)) {
    return null;
  }
  const principal = D(payload.principalBalance);
  const periods = Math.max(1, payload.remainingPeriods ?? 0);
  const apr = D(payload.annualRatePct || '0');
  const method = payload.repaymentMethod ?? 'equal_installment';
  const prepay = Decimal.min(principal, Decimal.max(0, D(prepayAmountStr || '0')));
  if (prepay.lte(0)) return null;

  const simTotalInterest = (startP: Decimal, nPeriods: number, fixedPayment?: Decimal) => {
    let rem = startP;
    let totalInt = new Decimal(0);
    let actualPeriods = 0;
    const r = Decimal.max(0, apr).div(100).div(12);
    for (let k = 1; k <= Math.max(1, nPeriods) && rem.gt('0.01'); k++) {
      actualPeriods = k;
      if (fixedPayment && method === 'equal_installment') {
        const interest = rem.mul(r);
        const pPart = Decimal.min(rem, Decimal.max(new Decimal('0.01'), fixedPayment.minus(interest)));
        totalInt = totalInt.plus(interest);
        rem = rem.minus(pPart);
      } else {
        const step = computeMortgageMonthlyPayment(rem, apr, nPeriods - k + 1, method);
        totalInt = totalInt.plus(step.interestPart);
        rem = Decimal.max(0, rem.minus(step.principalPart));
      }
    }
    return { totalInt, actualPeriods };
  };

  const baseStep = computeMortgageMonthlyPayment(principal, apr, periods, method);
  const origSim = simTotalInterest(principal, periods);
  const newPrincipal = Decimal.max(0, principal.minus(prepay));

  // Mode A: Shorten term (keep same monthly payment, solve fewer periods)
  const shortSim =
    newPrincipal.lte('0.01')
      ? { totalInt: new Decimal(0), actualPeriods: 0 }
      : method === 'equal_installment'
        ? simTotalInterest(newPrincipal, periods, baseStep.payment)
        : (() => {
            const origMonthlyPrincipal = principal.div(periods);
            const newN = Math.max(1, Math.ceil(newPrincipal.div(origMonthlyPrincipal).toNumber()));
            return simTotalInterest(newPrincipal, newN);
          })();

  // Mode B: Reduce payment (keep same remaining periods, lower monthly payment)
  const reduceStep = computeMortgageMonthlyPayment(newPrincipal, apr, periods, method);
  const reduceSim =
    newPrincipal.lte('0.01')
      ? { totalInt: new Decimal(0), actualPeriods: 0 }
      : simTotalInterest(newPrincipal, periods);

  return {
    prepayAmount: toMoney2(prepay),
    originalRemainingInterest: toMoney2(origSim.totalInt),
    shortenTerm: {
      newRemainingPeriods: shortSim.actualPeriods,
      monthsSaved: Math.max(0, periods - shortSim.actualPeriods),
      newMonthlyPayment: toMoney2(newPrincipal.lte('0.01') ? new Decimal(0) : baseStep.payment),
      remainingInterest: toMoney2(shortSim.totalInt),
      interestSaved: toMoney2(Decimal.max(0, origSim.totalInt.minus(shortSim.totalInt))),
    },
    reducePayment: {
      newRemainingPeriods: newPrincipal.lte('0.01') ? 0 : periods,
      newMonthlyPayment: toMoney2(reduceStep.payment),
      monthlyReduction: toMoney2(Decimal.max(0, baseStep.payment.minus(reduceStep.payment))),
      remainingInterest: toMoney2(reduceSim.totalInt),
      interestSaved: toMoney2(Decimal.max(0, origSim.totalInt.minus(reduceSim.totalInt))),
    },
  };
}

// ================= 3. Rolling Forecast & Plan-vs-Actual Variance =================

export interface RollingVarianceReport {
  anchorDate: string;
  plannedCash: string;
  actualCash: string;
  variance: string;
  /** Daily overspend already logged between startDate/lastAnchor and anchorDate */
  loggedDailySpendSinceStart: string;
  /** Remaining unexplained variance (e.g. unlogged expenses, bonuses, price diffs) */
  unexplainedDrift: string;
  /** Updated RollingForecastAnchor object ready to persist on Ledger */
  nextAnchor: RollingForecastAnchor;
}

/**
 * Evaluates predicted cash on `anchorDate` (strictly WITHOUT the new anchor applied yet)
 * and builds an auditable Rolling Forecast Anchor + variance attribution report.
 */
export function buildRollingForecastAnchor(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  actualCashStr: string,
  anchorDate: string,
  note = '',
): RollingVarianceReport {
  // Compute baseline without current anchor (or preserving strictly earlier anchor if any)
  const prevHistory = ledger.rollingAnchor?.history ?? [];
  const baseLedger: Ledger = {
    ...ledger,
    rollingAnchor: null,
  };
  const baseCalc = calculateCashflow(baseLedger, prePeriod, entries);

  // Predicted balance at end of anchorDate
  let planned = D(ledger.startingCash);
  for (const ev of baseCalc.events) {
    if (ev.date <= anchorDate) {
      planned = D(ev.balanceAfter);
    } else {
      break;
    }
  }

  const actual = D(actualCashStr || '0');
  const variance = actual.minus(planned);

  const loggedDaily = (ledger.dailyExpenses ?? [])
    .filter((d) => d.date >= ledger.startDate && d.date <= anchorDate && D(d.amount).gt(0))
    .reduce((s, d) => s.plus(D(d.amount)), new Decimal(0));

  const nextHistory = [
    ...prevHistory.filter((h) => h.date !== anchorDate),
    {
      date: anchorDate,
      actualCash: toMoney2(actual),
      plannedCash: toMoney2(planned),
      variance: toMoney2(variance),
      note: note.trim() || undefined,
    },
  ].sort((a, b) => a.date.localeCompare(b.date));

  const nextAnchor: RollingForecastAnchor = {
    anchorDate,
    actualCash: toMoney2(actual),
    plannedCashAtAnchor: toMoney2(planned),
    variance: toMoney2(variance),
    note: note.trim() || undefined,
    history: nextHistory,
  };

  return {
    anchorDate,
    plannedCash: toMoney2(planned),
    actualCash: toMoney2(actual),
    variance: toMoney2(variance),
    loggedDailySpendSinceStart: toMoney2(loggedDaily),
    unexplainedDrift: toMoney2(variance),
    nextAnchor,
  };
}

// ================= 4. PlanGroup Mutually Exclusive Scenario PK =================

export interface PlanGroupScenarioComparison {
  groupA: {
    id: string;
    name: string;
    minAvail: string;
    minCash: string;
    finalCash: string;
    finalNetWorth: string;
    hitsZero: boolean;
    firstNegativeDate: string | null;
    debtFreeMonth: string | null;
  };
  groupB: {
    id: string;
    name: string;
    minAvail: string;
    minCash: string;
    finalCash: string;
    finalNetWorth: string;
    hitsZero: boolean;
    firstNegativeDate: string | null;
    debtFreeMonth: string | null;
  };
  /** Delta = Group A minus Group B */
  deltaAminusB: {
    minAvail: string;
    finalCash: string;
    finalNetWorth: string;
  };
  calcA: CalculationResult;
  calcB: CalculationResult;
}

/**
 * Pure helper to toggle a PlanGroup while automatically disabling rival PlanGroups
 * sharing the same `exclusiveSet`!
 */
export function togglePlanGroupWithExclusivity(
  planGroups: PlanGroup[],
  groupId: string,
  nextEnabled: boolean,
): PlanGroup[] {
  const target = planGroups.find((g) => g.id === groupId);
  const exSet = target?.exclusiveSet?.trim() || null;
  return planGroups.map((g) => {
    if (g.id === groupId) return { ...g, enabled: nextEnabled };
    if (nextEnabled && exSet && g.exclusiveSet?.trim() === exSet) {
      return { ...g, enabled: false };
    }
    return g;
  });
}

/**
 * Parallel-universe PK between two PlanGroups (e.g. "广州买房" vs "继续租房+全力定投"):
 * runs exact full-ledger cashflow with ONLY Group A active vs ONLY Group B active
 * (keeping any unrelated enabled PlanGroups active in both, and applying each group's `replacesEntryIds` & linked `fixedAssets`!).
 */
export function comparePlanGroupScenarios(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  groupIdA: string,
  groupIdB: string,
): PlanGroupScenarioComparison | null {
  const groups = ledger.planGroups ?? [];
  const gA = groups.find((g) => g.id === groupIdA);
  const gB = groups.find((g) => g.id === groupIdB);
  if (!gA || !gB) return null;

  const makeLedgerWith = (onId: string, offId: string): Ledger => {
    const onGroup = groups.find((g) => g.id === onId);
    const onExSet = onGroup?.exclusiveSet?.trim() || null;
    return {
      ...ledger,
      planGroups: groups.map((g) => {
        if (g.id === onId) return { ...g, enabled: true };
        if (g.id === offId) return { ...g, enabled: false };
        if (onExSet && g.exclusiveSet?.trim() === onExSet) return { ...g, enabled: false };
        return g;
      }),
    };
  };

  const calcA = calculateCashflow(makeLedgerWith(groupIdA, groupIdB), prePeriod, entries);
  const calcB = calculateCashflow(makeLedgerWith(groupIdB, groupIdA), prePeriod, entries);

  const extract = (g: PlanGroup, c: CalculationResult) => {
    const dfMs = (c.summary.milestones ?? []).find((m) => m.kind === 'debt_free');
    return {
      id: g.id,
      name: g.name,
      minAvail: toMoney2(c.summary.globalMinAvailableBuffer),
      minCash: toMoney2(c.summary.globalMinBalance),
      finalCash: toMoney2(c.summary.finalBalance),
      finalNetWorth: toMoney2(c.summary.finalNetWorth ?? c.summary.finalBalance),
      hitsZero: c.summary.firstNegativeDate !== null || D(c.summary.absoluteMinBalance).lt('-0.005'),
      firstNegativeDate: c.summary.firstNegativeDate,
      debtFreeMonth: dfMs ? dfMs.monthKey : null,
    };
  };

  const resA = extract(gA, calcA);
  const resB = extract(gB, calcB);

  return {
    groupA: resA,
    groupB: resB,
    deltaAminusB: {
      minAvail: toMoney2(D(resA.minAvail).minus(D(resB.minAvail))),
      finalCash: toMoney2(D(resA.finalCash).minus(D(resB.finalCash))),
      finalNetWorth: toMoney2(D(resA.finalNetWorth).minus(D(resB.finalNetWorth))),
    },
    calcA,
    calcB,
  };
}

// ================= 5. Chained Multi-Milestone Life Goals (Domino Effect Engine) =================

export interface EvaluatedLifeGoalItem {
  goal: LifeMilestoneGoal;
  targetMonthKey: string;
  targetPeriodIndex: number;
  targetAge: number | null;
  /** Projected metric (net worth or cash) at targetMonthKey INCLUDING all prior cash_spend domino deductions */
  projectedAtTarget: string;
  /** Gap = max(0, targetAmount - projectedAtTarget) */
  shortfall: string;
  achievedOnTime: boolean;
  /** Natural month/age when metric reaches targetAmount (after prior domino deductions) */
  naturalReachMonthKey: string | null;
  naturalReachAge: number | null;
  /** Delay in months caused specifically by earlier cash_spend goals deducting cashflow */
  dominoDelayMonths: number;
  /** True if deducting this cash_spend goal causes liquid cash to drop below 0 */
  triggersCashGap: boolean;
}

export interface ChainedLifeGoalsReport {
  goals: EvaluatedLifeGoalItem[];
  anyCashGap: boolean;
  firstCashGapDate: string | null;
  /** Cumulative earmarked spend across enabled cash_spend goals with deductFromCashflow */
  totalEarmarkedSpend: string;
}

export function resolveLifeGoalMonth(
  ledger: Ledger,
  prePeriod: PrePeriod,
  goal: LifeMilestoneGoal,
): { targetMonthKey: string; targetPeriodIndex: number; targetAge: number | null } {
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  if (goal.targetAge && ledger.birthDate) {
    const birthYm = ledger.birthDate.slice(0, 7);
    const [by, bm] = birthYm.split('-').map(Number);
    if (Number.isFinite(by) && Number.isFinite(bm)) {
      const targetYm = `${String(by + Math.round(goal.targetAge)).padStart(4, '0')}-${String(bm).padStart(2, '0')}`;
      const periodIdx = Math.max(1, monthDiff(firstMonthKey, targetYm) + 1);
      return {
        targetMonthKey: targetYm,
        targetPeriodIndex: periodIdx,
        targetAge: Math.round(goal.targetAge),
      };
    }
  }
  const fallbackYm =
    goal.targetMonth && /^\d{4}-\d{2}$/.test(goal.targetMonth)
      ? goal.targetMonth
      : addMonths(firstMonthKey, Math.max(11, Math.min(ledger.horizonMonths - 1, 59)));
  const periodIdx = Math.max(1, monthDiff(firstMonthKey, fallbackYm) + 1);
  return {
    targetMonthKey: fallbackYm,
    targetPeriodIndex: periodIdx,
    targetAge: computeAgeAtMonthKey(ledger.birthDate, fallbackYm, ledger.startDate),
  };
}

/**
 * Evaluates all enabled chained life milestone goals chronologically, computing:
 * - exact baseline attainment (without domino spend) vs domino attainment (with prior cash_spend goals deducted)
 * - delay in months caused by earlier big life goals (e.g. buying car / wedding pushing back downpayment)
 */
export function evaluateChainedLifeGoals(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
): ChainedLifeGoalsReport {
  const enabledGoals = (ledger.lifeGoals ?? []).filter((g) => g.enabled && D(g.targetAmount).gt(0));
  if (enabledGoals.length === 0) {
    return {
      goals: [],
      anyCashGap: false,
      firstCashGapDate: null,
      totalEarmarkedSpend: '0.00',
    };
  }

  const resolvedList = enabledGoals
    .map((g) => ({
      goal: g,
      ...resolveLifeGoalMonth(ledger, prePeriod, g),
    }))
    .sort((a, b) => a.targetPeriodIndex - b.targetPeriodIndex);

  const maxTargetPeriod = Math.max(
    ledger.horizonMonths,
    ...resolvedList.map((r) => r.targetPeriodIndex + 36),
  );
  const simHorizon = Math.min(600, Math.max(24, maxTargetPeriod));

  // 1. Baseline WITHOUT any lifeGoals cash deductions
  const baselineCalc = calculateCashflow(
    { ...ledger, horizonMonths: simHorizon, lifeGoals: [] },
    prePeriod,
    entries,
  );
  // 2. Domino run WITH all enabled cash_spend deductFromCashflow goals active
  const dominoCalc = calculateCashflow(
    { ...ledger, horizonMonths: simHorizon },
    prePeriod,
    entries,
  );

  const findReachPeriod = (
    calc: CalculationResult,
    kind: LifeMilestoneGoal['kind'],
    targetAmt: Decimal,
    addBackAmount: Decimal,
    atOrAfterPeriod: number,
  ): number | null => {
    for (const mv of calc.monthlyViews) {
      if (mv.periodIndex === 0) continue;
      let val =
        kind === 'cash_spend'
          ? D(mv.closingBalance)
          : D(mv.endingNetWorth ?? mv.closingBalance);
      // If this goal itself deducted cash at atOrAfterPeriod, measure pre-deduction readiness
      if (addBackAmount.gt(0) && mv.periodIndex >= atOrAfterPeriod) {
        val = val.plus(addBackAmount);
      }
      if (val.gte(targetAmt)) return mv.periodIndex;
    }
    return null;
  };

  let totalEarmarked = new Decimal(0);
  const evaluated: EvaluatedLifeGoalItem[] = resolvedList.map((item) => {
    const targetAmt = D(item.goal.targetAmount);
    const selfDeducts = item.goal.kind === 'cash_spend' && Boolean(item.goal.deductFromCashflow);
    if (selfDeducts) totalEarmarked = totalEarmarked.plus(targetAmt);

    const mvDom =
      dominoCalc.monthlyViews[item.targetPeriodIndex] ??
      dominoCalc.monthlyViews[dominoCalc.monthlyViews.length - 1];
    let projected =
      item.goal.kind === 'cash_spend'
        ? D(mvDom?.closingBalance ?? '0')
        : D(mvDom?.endingNetWorth ?? mvDom?.closingBalance ?? '0');
    // For a cash_spend goal that already deducted itself at targetPeriodIndex, readiness = cash BEFORE deducting itself
    if (selfDeducts && mvDom && mvDom.periodIndex === item.targetPeriodIndex) {
      projected = projected.plus(targetAmt);
    }

    const shortfall = Decimal.max(0, targetAmt.minus(projected));
    const achievedOnTime = shortfall.lte('0.01');

    const baseReachP = findReachPeriod(
      baselineCalc,
      item.goal.kind,
      targetAmt,
      new Decimal(0),
      item.targetPeriodIndex,
    );
    const domReachP = findReachPeriod(
      dominoCalc,
      item.goal.kind,
      targetAmt,
      selfDeducts ? targetAmt : new Decimal(0),
      item.targetPeriodIndex,
    );

    const naturalReachMonthKey =
      domReachP !== null ? (dominoCalc.monthlyViews[domReachP]?.monthKey ?? null) : null;
    const naturalReachAge = naturalReachMonthKey
      ? computeAgeAtMonthKey(ledger.birthDate, naturalReachMonthKey, ledger.startDate)
      : null;

    const dominoDelayMonths =
      baseReachP !== null && domReachP !== null
        ? Math.max(0, domReachP - baseReachP)
        : baseReachP !== null && domReachP === null
          ? Math.max(1, simHorizon - baseReachP)
          : 0;

    // Check if the month this cash_spend goal fires drops liquid cash below 0
    const triggersCashGap =
      selfDeducts && mvDom
        ? D(mvDom.minIntradayBalance).lt('-0.005') || D(mvDom.closingBalance).lt('-0.005')
        : false;

    return {
      goal: item.goal,
      targetMonthKey: item.targetMonthKey,
      targetPeriodIndex: item.targetPeriodIndex,
      targetAge: item.targetAge,
      projectedAtTarget: toMoney2(projected),
      shortfall: toMoney2(shortfall),
      achievedOnTime,
      naturalReachMonthKey,
      naturalReachAge,
      dominoDelayMonths,
      triggersCashGap,
    };
  });

  return {
    goals: evaluated,
    anyCashGap: dominoCalc.summary.firstNegativeDate !== null,
    firstCashGapDate: dominoCalc.summary.firstNegativeDate,
    totalEarmarkedSpend: toMoney2(totalEarmarked),
  };
}
