import { D, Decimal, toExactStr, toMoney2 } from './decimal.js';
import {
  addMonths,
  calculateEarlySettlement,
  computeFinancingEffectiveAprPct,
  computeFinancingMonthlyPayment,
  computeMonthlyDailyBudgetSummary,
  diffDays,
  isEntryEffectivelyActive,
  isLivingBudgetEntry,
} from './engine.js';
import { computeAutoKillLine } from './rescue.js';
import type {
  CalculationResult,
  DailyExpenseCategory,
  DailyExpenseItem,
  Entry,
  FinancingPayload,
  IncomePayload,
  Ledger,
  LiabilityPayload,
  PrePeriod,
} from './types.js';

// ==================== 1. Ledger Health Self-Audit Radar ====================

export type LedgerHealthSeverity = 'info' | 'warning' | 'critical';

export type LedgerHealthActionKind =
  | 'merge_cash_income'
  | 'set_survival_reserve'
  | 'fill_pre_period_spend'
  | 'apply_debt_payoff'
  | 'open_baseline_settings';

export interface LedgerHealthIssue {
  id: string;
  code:
    | 'starting_cash_as_income'
    | 'zero_reserve_floor'
    | 'unbudgeted_pre_period'
    | 'high_interest_early_payoff'
    | 'long_horizon_missing_birthdate'
    | 'long_horizon_missing_yearly_or_inflation';
  severity: LedgerHealthSeverity;
  title: string;
  detail: string;
  actionLabel?: string;
  actionKind?: LedgerHealthActionKind;
  /** Structured payload consumed by UI 1-click fixes */
  actionPayload?: {
    entryId?: string;
    amount?: string;
    targetMonthKey?: string;
  };
}

export interface LedgerHealthReport {
  score: number; // 0..100
  status: 'healthy' | 'attention' | 'warning';
  issues: LedgerHealthIssue[];
}

// ==================== 2. High-Interest Debt Payoff Roadmap ====================

export interface DebtRoadmapItem {
  entryId: string;
  name: string;
  kind: 'financing' | 'liability';
  institution?: string;
  monthlyPayment: string;
  remainingPeriods: number;
  remainingBalance: string;
  effectiveAprPct: string | null;
  totalRemainingInterest: string;
  isHighInterest: boolean;
  /** Earliest month where paying off early keeps reserve intact (financing only) */
  earliestSafePayoffMonth: string | null;
  earliestSafePayoffAmount: string | null;
  earliestSafeInterestSaved: string | null;
  earliestSafeMonthsSaved: number | null;
  earliestSafeMinAvailAfter: string | null;
  alreadyPlannedSettlementMonth: string | null;
}

export interface DebtPayoffRoadmapReport {
  hasDebts: boolean;
  totalMonthlyDebtPayment: string;
  totalRemainingDebt: string;
  highestAprPct: string | null;
  highInterestCount: number;
  totalPotentialInterestSaved: string;
  items: DebtRoadmapItem[];
}

// ==================== 3. Daily Expenses Monthly Review & Calibration ====================

export interface DailyCategoryStat {
  category: DailyExpenseCategory;
  amount: string;
  pct: number;
  count: number;
}

export interface DailyMonthReview {
  monthKey: string;
  totalSpent: string;
  cashSpent: string;
  creditCardSpent: string;
  budgetMonthly: string;
  diffVsBudget: string; // positive = overspent, negative = under budget
  itemCount: number;
  categories: DailyCategoryStat[];
}

export interface DailyExpensesReviewReport {
  hasLogs: boolean;
  totalItems: number;
  months: DailyMonthReview[];
  currentLivingBudget: string;
  recentAvgMonthlySpend: string;
  /** Non-null when recent real spending differs materially from configured living budget */
  suggestedLivingBudget: string | null;
  calibrationDirection: 'up' | 'down' | 'aligned';
  /** ID of the primary living recurring entry if present, for 1-click budget calibration */
  primaryLivingEntryId: string | null;
}

const ALL_CATEGORIES: DailyExpenseCategory[] = [
  'food',
  'transport',
  'shopping',
  'entertainment',
  'medical',
  'other',
];

/**
 * Analyzes all active debts (financing + liability), ranks by Avalanche priority (highest APR first),
 * and solves the earliest reserve-safe early settlement month for high-interest financing items.
 */
export function analyzeDebtPayoffRoadmap(
  ledger: Ledger,
  _prePeriod: PrePeriod,
  entries: Entry[],
  calc: CalculationResult,
): DebtPayoffRoadmapReport {
  const activeEntries = entries.filter((e) => isEntryEffectivelyActive(e, ledger));
  const items: DebtRoadmapItem[] = [];
  let totalMonthly = new Decimal(0);
  let totalRemaining = new Decimal(0);
  let highestApr: Decimal | null = null;
  let potentialInterestSaved = new Decimal(0);

  const monthKeys = calc.monthlyViews
    .filter((mv) => mv.periodIndex >= 1)
    .map((mv) => mv.monthKey);

  for (const entry of activeEntries) {
    if (entry.kind === 'financing') {
      const p = entry.payload as FinancingPayload;
      const principal = D(p.principal ?? '0');
      const periods = Math.max(0, p.periods ?? 0);
      if (principal.lte(0) || periods <= 0) continue;

      const mp = computeFinancingMonthlyPayment(p);
      const effAprStr = computeFinancingEffectiveAprPct(p);
      const effApr = effAprStr !== null ? D(effAprStr) : new Decimal(0);
      const totalRepay = mp.mul(periods);
      const totalInterest = Decimal.max(new Decimal(0), totalRepay.minus(principal));
      const isHighInterest = effApr.gte(10);

      totalMonthly = totalMonthly.plus(mp);
      totalRemaining = totalRemaining.plus(principal);
      if (effApr.gt(0) && (highestApr === null || effApr.gt(highestApr))) {
        highestApr = effApr;
      }

      let earliestSafePayoffMonth: string | null = null;
      let earliestSafePayoffAmount: string | null = null;
      let earliestSafeInterestSaved: string | null = null;
      let earliestSafeMonthsSaved: number | null = null;
      let earliestSafeMinAvailAfter: string | null = null;

      // Scan future months to find the earliest reserve-safe payoff month that saves real interest
      if (!p.plannedSettlementMonth && effApr.gt(0) && monthKeys.length > 1) {
        const scanEndIdx = Math.min(monthKeys.length - 1, Math.max(periods + 3, 24));
        for (let idx = 1; idx <= scanEndIdx; idx++) {
          const ym = monthKeys[idx];
          if (p.firstPaymentMonth && ym <= p.firstPaymentMonth) continue;
          const q = calculateEarlySettlement(calc, entries, entry.id, ym);
          if (
            q &&
            q.feasibleWithoutBreachingReserve &&
            q.feasibleWithoutNegative &&
            D(q.savedInterest).gt('20') &&
            D(q.remainingPrincipal).gt('100')
          ) {
            earliestSafePayoffMonth = ym;
            earliestSafePayoffAmount = q.totalPayoffNeeded;
            earliestSafeInterestSaved = q.savedInterest;
            earliestSafeMonthsSaved = q.periodsRemaining;
            earliestSafeMinAvailAfter = q.availableBufferAfterSettlement;
            potentialInterestSaved = potentialInterestSaved.plus(D(q.savedInterest));
            break;
          }
        }
      }

      items.push({
        entryId: entry.id,
        name: entry.name,
        kind: 'financing',
        monthlyPayment: toExactStr(mp.toDecimalPlaces(2)),
        remainingPeriods: periods,
        remainingBalance: toExactStr(principal.toDecimalPlaces(2)),
        effectiveAprPct: effAprStr,
        totalRemainingInterest: toExactStr(totalInterest.toDecimalPlaces(2)),
        isHighInterest,
        earliestSafePayoffMonth,
        earliestSafePayoffAmount,
        earliestSafeInterestSaved,
        earliestSafeMonthsSaved,
        earliestSafeMinAvailAfter,
        alreadyPlannedSettlementMonth: p.plannedSettlementMonth ?? null,
      });
    } else if (entry.kind === 'liability') {
      const p = entry.payload as LiabilityPayload;
      const monthly = D(p.monthly ?? '0');
      const rem = Math.max(0, p.remainingPeriods ?? 0);
      if (monthly.lte(0) || rem <= 0) continue;
      const totalBal = monthly.mul(rem);
      totalMonthly = totalMonthly.plus(monthly);
      totalRemaining = totalRemaining.plus(totalBal);

      items.push({
        entryId: entry.id,
        name: entry.name,
        kind: 'liability',
        institution: p.institution,
        monthlyPayment: toExactStr(monthly.toDecimalPlaces(2)),
        remainingPeriods: rem,
        remainingBalance: toExactStr(totalBal.toDecimalPlaces(2)),
        effectiveAprPct: null,
        totalRemainingInterest: '0.00',
        isHighInterest: false,
        earliestSafePayoffMonth: null,
        earliestSafePayoffAmount: null,
        earliestSafeInterestSaved: null,
        earliestSafeMonthsSaved: null,
        earliestSafeMinAvailAfter: null,
        alreadyPlannedSettlementMonth: null,
      });
    }
  }

  // Avalanche ordering: high-APR financing first, then shortest remaining periods (Snowball tie-breaker)
  items.sort((a, b) => {
    const aprA = a.effectiveAprPct ? D(a.effectiveAprPct).toNumber() : -1;
    const aprB = b.effectiveAprPct ? D(b.effectiveAprPct).toNumber() : -1;
    if (aprA !== aprB) return aprB - aprA;
    if (a.remainingPeriods !== b.remainingPeriods) return a.remainingPeriods - b.remainingPeriods;
    return D(b.monthlyPayment).comparedTo(D(a.monthlyPayment));
  });

  return {
    hasDebts: items.length > 0,
    totalMonthlyDebtPayment: toExactStr(totalMonthly.toDecimalPlaces(2)),
    totalRemainingDebt: toExactStr(totalRemaining.toDecimalPlaces(2)),
    highestAprPct: highestApr ? highestApr.toDecimalPlaces(2).toFixed(2) : null,
    highInterestCount: items.filter((i) => i.isHighInterest).length,
    totalPotentialInterestSaved: toExactStr(potentialInterestSaved.toDecimalPlaces(2)),
    items,
  };
}

/**
 * Built-in Ledger Health Self-Audit Radar: catches real modeling mistakes & missed optimizations
 * and provides safe 1-click fixes directly in the Ledger view.
 */
export function auditLedgerHealth(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  calc: CalculationResult,
  precomputedDebt?: DebtPayoffRoadmapReport,
): LedgerHealthReport {
  const issues: LedgerHealthIssue[] = [];
  const activeEntries = entries.filter((e) => isEntryEffectivelyActive(e, ledger));
  const nonReserveCount = activeEntries.filter((e) => e.kind !== 'reserve').length;

  // Empty ledger needs no audit noise
  if (nonReserveCount === 0) {
    return { score: 100, status: 'healthy', issues: [] };
  }

  // 1. Check startingCash === 0 while a one-off income is named like Cash/Balance inside pre-period
  if (D(ledger.startingCash || '0').lte(0)) {
    const cashLikeIncome = activeEntries.find((e) => {
      if (e.kind !== 'income') return false;
      const p = e.payload as IncomePayload;
      return (
        p.frequency === 'once' &&
        D(p.amount || '0').gt(0) &&
        Boolean(p.date && p.date >= prePeriod.startDate && p.date <= prePeriod.endDate) &&
        /现金|活期|余额|存款|本金|手头|cash|balance|savings/i.test(e.name)
      );
    });
    if (cashLikeIncome) {
      const amt = D((cashLikeIncome.payload as IncomePayload).amount ?? '0').toFixed(2);
      issues.push({
        id: 'audit-starting-cash-as-income',
        code: 'starting_cash_as_income',
        severity: 'warning',
        title: `检测到「${cashLikeIncome.name}」录为收入，而起算现金为 ¥0`,
        detail: `建议把 ¥${toMoney2(D(amt))} 合并到顶部「起算现金」基准中，避免核对余额和统计收入时混淆`,
        actionLabel: '一键合并至起算现金',
        actionKind: 'merge_cash_income',
        actionPayload: { entryId: cashLikeIncome.id, amount: amt },
      });
    }
  }

  // 2. Check emergency reserve === 0 while monthly survival floor > 0
  const autoKill = computeAutoKillLine(activeEntries, calc.monthlyViews, ledger.liquidityPool);
  const reserveAmt = D(calc.summary.reserveAmount || '0');
  const survivalFloor = D(autoKill.killLineAmount || '0');
  if (reserveAmt.lte(0) && survivalFloor.gt(0)) {
    const suggested = survivalFloor.toDecimalPlaces(0).toFixed(0);
    issues.push({
      id: 'audit-zero-reserve',
      code: 'zero_reserve_floor',
      severity: 'warning',
      title: '尚未设置应急备用金安全垫',
      detail: `按你当前每月基本生存开支（房租+生活费）测算，建议至少锁定 ¥${toMoney2(D(suggested))} 作为预警底线`,
      actionLabel: `一键设为 ¥${toMoney2(D(suggested))}`,
      actionKind: 'set_survival_reserve',
      actionPayload: { amount: suggested },
    });
  }

  // 3. Check unbudgeted pre-period (>= 4 days left with actualSpent === 0)
  const preDays = diffDays(prePeriod.startDate, prePeriod.endDate);
  if (preDays >= 4 && D(prePeriod.actualSpent || '0').lte(0)) {
    const livingSum = activeEntries
      .filter((e) => isLivingBudgetEntry(e))
      .reduce((s, e) => s.plus(D((e.payload as { amount?: string | null }).amount ?? '0')), new Decimal(0));
    const dailyRef = livingSum.gt(0) ? livingSum.div(30) : new Decimal(50);
    const estPre = dailyRef.mul(Math.min(preDays, 15)).div(10).toDecimalPlaces(0).mul(10);
    const safeEst = Decimal.max(new Decimal(100), estPre).toFixed(0);
    issues.push({
      id: 'audit-unbudgeted-pre-period',
      code: 'unbudgeted_pre_period',
      severity: 'info',
      title: `过渡期（${preDays} 天）尚未预留日常花销`,
      detail: `发薪前这 ${preDays} 天的零散吃饭通勤若未预留，每记一笔日常消费都会直接压低起算余额`,
      actionLabel: `预留 ¥${safeEst}`,
      actionKind: 'fill_pre_period_spend',
      actionPayload: { amount: safeEst },
    });
  }

  // 4. High-interest financing with safe early-settlement opportunity
  const debtRoadmap = precomputedDebt ?? analyzeDebtPayoffRoadmap(ledger, prePeriod, entries, calc);
  const topHighDebt = debtRoadmap.items.find(
    (d) => d.isHighInterest && d.earliestSafePayoffMonth && d.earliestSafeInterestSaved,
  );
  if (topHighDebt) {
    issues.push({
      id: `audit-high-debt-${topHighDebt.entryId}`,
      code: 'high_interest_early_payoff',
      severity: 'warning',
      title: `高息负债「${topHighDebt.name}」(${topHighDebt.effectiveAprPct}%) 可提前结清省息`,
      detail: `最早可在 ${topHighDebt.earliestSafePayoffMonth} 一次性结清（需付 ¥${toMoney2(D(topHighDebt.earliestSafePayoffAmount!))}），预计省息 ¥${toMoney2(D(topHighDebt.earliestSafeInterestSaved!))} 且不破底线`,
      actionLabel: `设为 ${topHighDebt.earliestSafePayoffMonth} 提前结清`,
      actionKind: 'apply_debt_payoff',
      actionPayload: {
        entryId: topHighDebt.entryId,
        targetMonthKey: topHighDebt.earliestSafePayoffMonth!,
      },
    });
  }

  // 5. Long-horizon (>= 5 years) missing birthDate
  if (ledger.horizonMonths >= 60 && !ledger.birthDate) {
    issues.push({
      id: 'audit-long-horizon-birthdate',
      code: 'long_horizon_missing_birthdate',
      severity: 'info',
      title: `已推演 ${Math.round(ledger.horizonMonths / 12)} 年，建议补充出生日期`,
      detail: '填上出生年月日后，主图会自动按真实年龄标注「可安全停工岁数」与养老金领取节点',
      actionLabel: '去基准设置填写',
      actionKind: 'open_baseline_settings',
    });
  }

  let penalty = 0;
  for (const iss of issues) {
    penalty += iss.severity === 'critical' ? 28 : iss.severity === 'warning' ? 16 : 6;
  }
  const score = Math.max(35, 100 - penalty);
  const status = issues.some((i) => i.severity === 'critical')
    ? 'warning'
    : issues.some((i) => i.severity === 'warning')
      ? 'attention'
      : 'healthy';

  return { score, status, issues };
}

/**
 * Aggregates historical daily expenses by month and category, and recommends
 * calibrating the ledger's monthly living budget when real spending drifts materially.
 */
export function summarizeDailyExpensesHistory(
  ledger: Ledger,
  entries: Entry[],
  referenceDate: string,
): DailyExpensesReviewReport {
  const logs: DailyExpenseItem[] = (ledger.dailyExpenses ?? []).filter((d) => D(d.amount).gt(0));
  const currentMonthKey = referenceDate.slice(0, 7);
  const curBudgetSummary = computeMonthlyDailyBudgetSummary(
    ledger,
    entries,
    currentMonthKey,
    referenceDate,
  );
  const currentLivingBudget = D(curBudgetSummary.budgetMonthly || '0');

  const primaryLiving =
    entries.find((e) => e.isActive && e.kind === 'recurring' && (e.payload as { subKind?: string }).subKind === 'living') ??
    entries.find((e) => isLivingBudgetEntry(e)) ??
    null;

  if (logs.length === 0) {
    return {
      hasLogs: false,
      totalItems: 0,
      months: [],
      currentLivingBudget: toExactStr(currentLivingBudget.toDecimalPlaces(2)),
      recentAvgMonthlySpend: '0.00',
      suggestedLivingBudget: null,
      calibrationDirection: 'aligned',
      primaryLivingEntryId: primaryLiving?.id ?? null,
    };
  }

  const byMonth = new Map<string, DailyExpenseItem[]>();
  for (const item of logs) {
    const mk = item.date.slice(0, 7);
    const list = byMonth.get(mk) ?? [];
    list.push(item);
    byMonth.set(mk, list);
  }

  const sortedMonthKeys = Array.from(byMonth.keys()).sort((a, b) => b.localeCompare(a));
  const months: DailyMonthReview[] = sortedMonthKeys.map((mk) => {
    const items = byMonth.get(mk) ?? [];
    let total = new Decimal(0);
    let cash = new Decimal(0);
    let card = new Decimal(0);
    const catTotals = new Map<DailyExpenseCategory, { amt: Decimal; count: number }>();

    for (const it of items) {
      const a = D(it.amount);
      total = total.plus(a);
      if (it.payMethod === 'credit_card') card = card.plus(a);
      else cash = cash.plus(a);
      const prev = catTotals.get(it.category) ?? { amt: new Decimal(0), count: 0 };
      catTotals.set(it.category, { amt: prev.amt.plus(a), count: prev.count + 1 });
    }

    const categories: DailyCategoryStat[] = ALL_CATEGORIES.map((cat) => {
      const st = catTotals.get(cat);
      const amt = st ? st.amt : new Decimal(0);
      const pct = total.gt(0) ? Math.round(amt.div(total).mul(100).toNumber()) : 0;
      return {
        category: cat,
        amount: toExactStr(amt.toDecimalPlaces(2)),
        pct,
        count: st?.count ?? 0,
      };
    })
      .filter((c) => c.count > 0)
      .sort((a, b) => D(b.amount).comparedTo(D(a.amount)));

    const diff = total.minus(currentLivingBudget);
    return {
      monthKey: mk,
      totalSpent: toExactStr(total.toDecimalPlaces(2)),
      cashSpent: toExactStr(cash.toDecimalPlaces(2)),
      creditCardSpent: toExactStr(card.toDecimalPlaces(2)),
      budgetMonthly: toExactStr(currentLivingBudget.toDecimalPlaces(2)),
      diffVsBudget: toExactStr(diff.toDecimalPlaces(2)),
      itemCount: items.length,
      categories,
    };
  });

  // Compute average over up to 3 most recent months (if current month is still partial and older completed months exist, prefer completed months for calibration!)
  const completedMonths = months.filter((m) => m.monthKey < currentMonthKey).slice(0, 3);
  const sampleMonths = completedMonths.length > 0 ? completedMonths : months.slice(0, 3);
  const avgSpend = sampleMonths
    .reduce((s, m) => s.plus(D(m.totalSpent)), new Decimal(0))
    .div(Math.max(1, sampleMonths.length));

  // Round suggested budget neatly to nearest ¥50
  const roundedSuggested = avgSpend.div(50).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).mul(50);
  let suggestedLivingBudget: string | null = null;
  let calibrationDirection: 'up' | 'down' | 'aligned' = 'aligned';

  if (avgSpend.gt(0) && (completedMonths.length > 0 || avgSpend.gt(currentLivingBudget))) {
    const absDiff = avgSpend.minus(currentLivingBudget).abs();
    const pctDiff = currentLivingBudget.gt(0)
      ? absDiff.div(currentLivingBudget).toNumber()
      : 1;
    if (roundedSuggested.gt(0) && (absDiff.gte(150) || pctDiff >= 0.12)) {
      if (avgSpend.gt(currentLivingBudget)) {
        suggestedLivingBudget = roundedSuggested.toFixed(0);
        calibrationDirection = 'up';
      } else if (completedMonths.length >= 2) {
        // Only suggest lowering budget after >= 2 completed months consistently under budget
        suggestedLivingBudget = roundedSuggested.toFixed(0);
        calibrationDirection = 'down';
      }
    }
  }

  return {
    hasLogs: true,
    totalItems: logs.length,
    months,
    currentLivingBudget: toExactStr(currentLivingBudget.toDecimalPlaces(2)),
    recentAvgMonthlySpend: toExactStr(avgSpend.toDecimalPlaces(2)),
    suggestedLivingBudget,
    calibrationDirection,
    primaryLivingEntryId: primaryLiving?.id ?? null,
  };
}

// Re-export helper alias used by UI
export { addMonths };
