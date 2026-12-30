import { D, Decimal, toMoney2 } from './decimal.js';
import { applyPlanGroupFilter, calculateCashflow } from './engine.js';
import { computeAutoKillLine } from './rescue.js';
import type { CalculationResult, Entry, Ledger, PlanGroup, PlanGroupColor, PrePeriod } from './types.js';

export type PlanGroupSafetyVerdict =
  | 'safe'
  | 'caution_reserve'
  | 'below_survival'
  | 'cash_gap';

export interface PlanGroupImpactReport {
  groupId: string;
  groupName: string;
  color: PlanGroupColor;
  enabled: boolean;
  entryCount: number;
  activeEntryCount: number;
  /** Safety verdict when this plan group is included on top of the ledger */
  verdict: PlanGroupSafetyVerdict;
  /** True when cash was >= 0 without this group, yet drops < 0 (actual cashflow gap / "没饭吃") AFTER adding this group! */
  causesNewCashGap: boolean;
  /** True when cash stayed >= active Kill-Line breach floor without this group, yet drops below it AFTER adding this group (strict mode)! */
  causesNewSurvivalDip: boolean;
  /** Informational only: cash stays >= ¥0 (no cash gap), yet post-bills trough is below 1-month survival reference */
  belowSurvivalReference: boolean;
  /** True when reserve stayed intact without this group, yet breaches reserve AFTER adding this group! */
  causesNewReserveBreach: boolean;
  /** True if cash < 0 with this group active */
  breachesCashGapWithGroup: boolean;
  /** Earliest date of cash gap / survival dip / reserve breach caused or present with this group */
  firstRiskDate: string | null;
  /** Shortfall below ¥0 (0.00 if no cash gap) */
  cashGapShortfall: string;
  /** Auto-calculated monthly survival Kill-Line for reference */
  monthlySurvivalFloor: string;
  minCashWithoutGroup: string;
  minCashWithGroup: string;
  minCashDelta: string;
  minAvailWithoutGroup: string;
  minAvailWithGroup: string;
  minAvailDelta: string;
  finalNetWorthDelta: string;
}

export interface AllPlanGroupsAnalysis {
  hasPlanGroups: boolean;
  /** Calculation with ALL plan groups excluded (pure flat base living ledger) */
  pureBaseCalc: CalculationResult | null;
  /** Per-group marginal safety & net-worth impact report */
  perGroup: PlanGroupImpactReport[];
  /** Aggregate safety verdict comparing all currently active/included plan groups vs pure base living ledger */
  combined: {
    includedGroupCount: number;
    verdict: PlanGroupSafetyVerdict;
    causesNewCashGap: boolean;
    causesNewSurvivalDip: boolean;
    belowSurvivalReference: boolean;
    causesNewReserveBreach: boolean;
    firstRiskDate: string | null;
    cashGapShortfall: string;
    monthlySurvivalFloor: string;
    minCashDelta: string;
    minAvailDelta: string;
    finalNetWorthDelta: string;
  } | null;
}

function findFirstDateBelowThreshold(
  calc: CalculationResult,
  threshold: Decimal,
): string | null {
  for (const ev of calc.events) {
    if (D(ev.balanceAfter).lt(threshold.minus('0.005'))) {
      return ev.date;
    }
  }
  return null;
}

function comparePair(
  withoutCalc: CalculationResult,
  withCalc: CalculationResult,
  breachFloor: Decimal,
  monthlySurvivalFloor: Decimal,
): {
  verdict: PlanGroupSafetyVerdict;
  causesNewCashGap: boolean;
  causesNewSurvivalDip: boolean;
  belowSurvivalReference: boolean;
  causesNewReserveBreach: boolean;
  breachesCashGapWithGroup: boolean;
  firstRiskDate: string | null;
  cashGapShortfall: string;
  minCashDelta: string;
  minAvailDelta: string;
  finalNetWorthDelta: string;
} {
  const withoutAbsMin = D(withoutCalc.summary.absoluteMinBalance);
  const withAbsMin = D(withCalc.summary.absoluteMinBalance);
  const withoutMinCash = D(withoutCalc.summary.globalMinBalance);
  const withMinCash = D(withCalc.summary.globalMinBalance);
  const withoutMinAvail = D(withoutCalc.summary.globalMinAvailableBuffer);
  const withMinAvail = D(withCalc.summary.globalMinAvailableBuffer);

  const withoutHasGap =
    withoutCalc.summary.firstNegativeDate !== null || withoutAbsMin.lt('-0.005');
  const withHasGap =
    withCalc.summary.firstNegativeDate !== null || withAbsMin.lt('-0.005');
  const causesNewCashGap = !withoutHasGap && withHasGap;

  // Strictly honor computeAutoKillLine().breachFloor (¥0 in default auto_survival so already-paid monthly bills never trigger false alarms!)
  const withoutBelowBreach =
    breachFloor.gt('0.01') && withoutMinCash.lt(breachFloor.minus('0.005'));
  const withBelowBreach =
    breachFloor.gt('0.01') && withMinCash.lt(breachFloor.minus('0.005'));
  const causesNewSurvivalDip = !withoutBelowBreach && withBelowBreach;

  // Informational-only reference check (e.g. post-bills trough ¥2,810 >= ¥0 safe, yet < ¥3,700 1-mo survival reference)
  const belowSurvivalReference =
    !withHasGap &&
    monthlySurvivalFloor.gt('0.01') &&
    withMinCash.lt(monthlySurvivalFloor.minus('0.005'));

  const withoutBreachesRes = withoutMinAvail.lt('-0.005');
  const withBreachesRes = withMinAvail.lt('-0.005');
  const causesNewReserveBreach = !withoutBreachesRes && withBreachesRes;

  const minCashDelta = withMinCash.minus(withoutMinCash);
  const minAvailDelta = withMinAvail.minus(withoutMinAvail);
  const withNW = D(withCalc.summary.finalNetWorth ?? withCalc.summary.finalBalance);
  const withoutNW = D(withoutCalc.summary.finalNetWorth ?? withoutCalc.summary.finalBalance);
  const finalNetWorthDelta = withNW.minus(withoutNW);

  const cashGapShortfall = withHasGap
    ? toMoney2(Decimal.max(0, withAbsMin.neg(), withMinCash.neg()))
    : '0.00';

  let verdict: PlanGroupSafetyVerdict = 'safe';
  let firstRiskDate: string | null = null;

  if (withHasGap && (causesNewCashGap || minCashDelta.lt('-0.01'))) {
    verdict = 'cash_gap';
    firstRiskDate =
      withCalc.summary.firstNegativeDate ??
      findFirstDateBelowThreshold(withCalc, new Decimal(0)) ??
      withCalc.summary.absoluteMinDate;
  } else if (withBelowBreach && (causesNewSurvivalDip || minCashDelta.lt('-0.01'))) {
    verdict = 'below_survival';
    firstRiskDate =
      findFirstDateBelowThreshold(withCalc, breachFloor) ??
      withCalc.summary.globalMinDate;
  } else if (withBreachesRes && (causesNewReserveBreach || minAvailDelta.lt('-0.01'))) {
    verdict = 'caution_reserve';
    firstRiskDate = withCalc.summary.globalMinDate;
  }

  return {
    verdict,
    causesNewCashGap,
    causesNewSurvivalDip,
    belowSurvivalReference,
    causesNewReserveBreach,
    breachesCashGapWithGroup: withHasGap,
    firstRiskDate,
    cashGapShortfall,
    minCashDelta: toMoney2(minCashDelta),
    minAvailDelta: toMoney2(minAvailDelta),
    finalNetWorthDelta: toMoney2(finalNetWorthDelta),
  };
}

/**
 * Evaluates the exact day-level marginal safety & wealth impact of a single PlanGroup
 * (comparing the ledger WITHOUT this group vs WITH this group included).
 */
export function evaluatePlanGroupImpact(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  group: PlanGroup,
  options?: {
    withGroupCalc?: CalculationResult;
    excludedOtherGroupIds?: ReadonlySet<string> | string[] | null;
  },
): PlanGroupImpactReport {
  const groupEntries = entries.filter((e) => e.groupId === group.id);
  const activeGroupEntries = groupEntries.filter((e) => e.isActive);

  // Build normalized ledger where THIS group is forced ON for the "with" run and forced OFF for "without"
  const otherExcluded = new Set<string>(options?.excludedOtherGroupIds ?? []);
  otherExcluded.delete(group.id);

  const ledgerWith: Ledger = {
    ...ledger,
    planGroups: (ledger.planGroups ?? []).map((g) =>
      g.id === group.id ? { ...g, enabled: true } : otherExcluded.has(g.id) ? { ...g, enabled: false } : g,
    ),
  };
  const ledgerWithout: Ledger = {
    ...ledger,
    planGroups: (ledger.planGroups ?? []).map((g) =>
      g.id === group.id ? { ...g, enabled: false } : otherExcluded.has(g.id) ? { ...g, enabled: false } : g,
    ),
  };

  const withCalc =
    options?.withGroupCalc ?? calculateCashflow(ledgerWith, prePeriod, entries);
  const withoutCalc =
    activeGroupEntries.length === 0
      ? withCalc
      : calculateCashflow(ledgerWithout, prePeriod, entries);

  const baseEntriesForSurvival = applyPlanGroupFilter(ledgerWithout, entries);
  const autoKill = computeAutoKillLine(
    baseEntriesForSurvival,
    withoutCalc.monthlyViews,
    ledger.liquidityPool,
  );
  const breachFloor = D(autoKill.breachFloor);
  const survivalFloor = D(autoKill.monthlySurvivalOutflow);
  const cmp = comparePair(withoutCalc, withCalc, breachFloor, survivalFloor);

  return {
    groupId: group.id,
    groupName: group.name,
    color: group.color,
    enabled: group.enabled,
    entryCount: groupEntries.length,
    activeEntryCount: activeGroupEntries.length,
    ...cmp,
    monthlySurvivalFloor: toMoney2(survivalFloor),
    minCashWithoutGroup: toMoney2(withoutCalc.summary.globalMinBalance),
    minCashWithGroup: toMoney2(withCalc.summary.globalMinBalance),
    minAvailWithoutGroup: toMoney2(withoutCalc.summary.globalMinAvailableBuffer),
    minAvailWithGroup: toMoney2(withCalc.summary.globalMinAvailableBuffer),
  };
}

/**
 * Evaluates all PlanGroups on a Ledger plus the pure flat Base Living Ledger curve
 * (for dashed baseline comparison & Kill-Line safety alerts in Overview & Ledger views).
 */
export function evaluateAllPlanGroupsImpact(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  options?: {
    excludedGroupIds?: ReadonlySet<string> | string[] | null;
    currentCalc?: CalculationResult;
  },
): AllPlanGroupsAnalysis {
  const groups = ledger.planGroups ?? [];
  if (groups.length === 0) {
    return {
      hasPlanGroups: false,
      pureBaseCalc: null,
      perGroup: [],
      combined: null,
    };
  }

  const excludedSet = new Set<string>(options?.excludedGroupIds ?? []);
  const allGroupIds = groups.map((g) => g.id);

  // Pure flat base ledger (ALL plan groups turned off)
  const pureBaseLedger: Ledger = {
    ...ledger,
    planGroups: groups.map((g) => ({ ...g, enabled: false })),
  };
  const pureBaseCalc = calculateCashflow(pureBaseLedger, prePeriod, entries);

  // Active ledger respecting each group's enabled flag AND view-level exclusions
  const activeLedger: Ledger = {
    ...ledger,
    planGroups: groups.map((g) => ({
      ...g,
      enabled: g.enabled && !excludedSet.has(g.id),
    })),
  };
  const activeGroups = (activeLedger.planGroups ?? []).filter((g) => g.enabled);
  const hasAnyActiveGroupedEntry = entries.some(
    (e) => e.isActive && e.groupId && activeGroups.some((g) => g.id === e.groupId),
  );
  const activeCalc =
    options?.currentCalc ??
    (hasAnyActiveGroupedEntry
      ? calculateCashflow(activeLedger, prePeriod, entries)
      : pureBaseCalc);

  const perGroup = groups.map((grp) => {
    const isIncludedInActive = grp.enabled && !excludedSet.has(grp.id);
    return evaluatePlanGroupImpact(ledger, prePeriod, entries, grp, {
      withGroupCalc: isIncludedInActive ? activeCalc : undefined,
      excludedOtherGroupIds: excludedSet,
    });
  });

  const baseEntriesOnly = applyPlanGroupFilter(pureBaseLedger, entries, allGroupIds);
  const baseKill = computeAutoKillLine(
    baseEntriesOnly,
    pureBaseCalc.monthlyViews,
    ledger.liquidityPool,
  );
  const breachFloor = D(baseKill.breachFloor);
  const survivalFloor = D(baseKill.monthlySurvivalOutflow);
  const combinedCmp = comparePair(pureBaseCalc, activeCalc, breachFloor, survivalFloor);

  return {
    hasPlanGroups: true,
    pureBaseCalc,
    perGroup,
    combined: {
      includedGroupCount: activeGroups.length,
      verdict: hasAnyActiveGroupedEntry ? combinedCmp.verdict : 'safe',
      causesNewCashGap: hasAnyActiveGroupedEntry ? combinedCmp.causesNewCashGap : false,
      causesNewSurvivalDip: hasAnyActiveGroupedEntry ? combinedCmp.causesNewSurvivalDip : false,
      belowSurvivalReference: hasAnyActiveGroupedEntry ? combinedCmp.belowSurvivalReference : false,
      causesNewReserveBreach: hasAnyActiveGroupedEntry ? combinedCmp.causesNewReserveBreach : false,
      firstRiskDate: hasAnyActiveGroupedEntry ? combinedCmp.firstRiskDate : null,
      cashGapShortfall: hasAnyActiveGroupedEntry ? combinedCmp.cashGapShortfall : '0.00',
      monthlySurvivalFloor: toMoney2(survivalFloor),
      minCashDelta: combinedCmp.minCashDelta,
      minAvailDelta: combinedCmp.minAvailDelta,
      finalNetWorthDelta: combinedCmp.finalNetWorthDelta,
    },
  };
}
