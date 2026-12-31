import { D, Decimal, isNonEmptyDecimal, toExactStr, toMoney2 } from './decimal.js';
import type {
  AmountStage,
  AssumptionItem,
  AssumptionsSummary,
  CalculationResult,
  CashDipPoint,
  CashEvent,
  ChangeDiffItem,
  ChangeSummary,
  ChartMilestone,
  CheckpointMetrics,
  CreditCardAccount,
  CreditCardCycleAlert,
  DailyExpenseItem,
  DayViewResponse,
  DecisionComparison,
  EarlySettlementQuote,
  Entry,
  EntryBranchMode,
  EntryPreviewPoint,
  FinancingPayload,
  IdentityCheckPeriodResult,
  IdentityCheckReport,
  IncomePayload,
  InvestmentPayload,
  InvestmentPlanSummary,
  InvestmentPortfolioSummary,
  Ledger,
  LiabilityPayload,
  MonthlyColumnMeta,
  MonthlyView,
  OneoffPayload,
  PrePeriod,
  ProbabilityBranch,
  ProbabilityBranchReport,
  ProbabilityFactor,
  RateStage,
  RecurringPayload,
  ReservePayload,
  RunSummary,
  Scenario,
  ScenarioCompareItem,
  ScenarioOverrides,
  SensitivityPoint,
  SensitivityResult,
  TurningPoint,
  ExpectedMonthlyPoint,
} from './types.js';

// ================= Date Utilities (UTC-safe, pure YYYY-MM-DD) =================

export function parseIsoDate(dateStr: string): { y: number; m: number; d: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { y, m, d };
}

export function formatIsoDate(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addDays(dateStr: string, delta: number): string {
  const { y, m, d } = parseIsoDate(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return formatIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(startDate: string, endDate: string): number {
  const a = parseIsoDate(startDate);
  const b = parseIsoDate(endDate);
  const ta = Date.UTC(a.y, a.m - 1, a.d);
  const tb = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((tb - ta) / 86400000);
}

export function toMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function addMonths(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${String(ny).padStart(4, '0')}-${String(nm).padStart(2, '0')}`;
}

export function monthDiff(startMonthKey: string, targetMonthKey: string): number {
  const [sy, sm] = startMonthKey.split('-').map(Number);
  const [ty, tm] = targetMonthKey.split('-').map(Number);
  return (ty - sy) * 12 + (tm - sm);
}

export function makeMonthDate(monthKey: string, dayOfMonth: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const clamped = Math.max(1, Math.min(dayOfMonth, daysInMonth(y, m)));
  return formatIsoDate(y, m, clamped);
}

export function endOfMonthDate(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return formatIsoDate(y, m, daysInMonth(y, m));
}

function isWithinDateRange(
  date: string,
  effectiveDate: string | null | undefined,
  endDate: string | null | undefined,
): boolean {
  if (effectiveDate && date < effectiveDate) return false;
  if (endDate && date > endDate) return false;
  return true;
}

// ================= Stable Deterministic Hash =================

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

/**
 * Returns true if an entry is active AND not belonging to a disabled or excluded PlanGroup.
 */
export function isEntryEffectivelyActive(
  entry: Entry,
  ledger: Pick<Ledger, 'planGroups'>,
  excludedGroupIds?: ReadonlySet<string> | string[] | null,
): boolean {
  if (!entry.isActive) return false;
  if (!entry.groupId) return true;
  if (excludedGroupIds) {
    const ex =
      excludedGroupIds instanceof Set ? excludedGroupIds : new Set(excludedGroupIds);
    if (ex.has(entry.groupId)) return false;
  }
  const grp = (ledger.planGroups ?? []).find((g) => g.id === entry.groupId);
  if (grp && !grp.enabled) return false;
  return true;
}

/**
 * Resolves exact repayment month/date from a credit card's statementDay & repayDay.
 */
function calcCardRepayCycle(
  spendDate: string,
  statementDay: number,
  repayDay: number,
): { repayMonth: string; repayDate: string } {
  const { d } = parseIsoDate(spendDate);
  const spendMonth = toMonthKey(spendDate);
  const stmtDay = Math.max(1, Math.min(28, Math.round(statementDay || 5)));
  const dueDay = Math.max(1, Math.min(28, Math.round(repayDay || 23)));
  const statementMonth = d <= stmtDay ? spendMonth : addMonths(spendMonth, 1);
  const repayMonth = dueDay > stmtDay ? statementMonth : addMonths(statementMonth, 1);
  return { repayMonth, repayDate: makeMonthDate(repayMonth, dueDay) };
}

function resolveEarliestGroupStartMonth(groupId: string, entries: Entry[]): string | null {
  let earliest: string | null = null;
  for (const e of entries) {
    if (!e.isActive || e.groupId !== groupId) continue;
    let candidate: string | null = null;
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      candidate = p.startMonth ?? (p.date ? toMonthKey(p.date) : null);
    } else if (e.kind === 'recurring') {
      candidate = (e.payload as RecurringPayload).startMonth ?? null;
    } else if (e.kind === 'liability') {
      candidate = (e.payload as LiabilityPayload).startMonth ?? null;
    } else if (e.kind === 'oneoff') {
      const p = e.payload as OneoffPayload;
      candidate = p.date ? toMonthKey(p.date) : null;
    } else if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      candidate = p.firstPaymentMonth || (p.drawdownDate ? toMonthKey(p.drawdownDate) : null);
    } else if (e.kind === 'investment') {
      candidate = (e.payload as InvestmentPayload).startMonth ?? null;
    }
    if (!candidate && e.effectiveDate) candidate = toMonthKey(e.effectiveDate);
    if (candidate && (!earliest || candidate < earliest)) {
      earliest = candidate;
    }
  }
  return earliest;
}

/**
 * Returns a new entries array where entries belonging to disabled or view-excluded PlanGroups
 * are marked `isActive: false`, AND any base entries targeted by an ACTIVE PlanGroup's
 * `replacesEntryIds` are automatically suppressed from `replacesFromMonth` onwards (non-destructive).
 */
export function applyPlanGroupFilter(
  ledger: Pick<Ledger, 'planGroups'>,
  entries: Entry[],
  excludedGroupIds?: ReadonlySet<string> | string[] | null,
): Entry[] {
  const groups = ledger.planGroups ?? [];
  const disabledSet = new Set<string>(groups.filter((g) => !g.enabled).map((g) => g.id));
  if (excludedGroupIds) {
    for (const id of excludedGroupIds) disabledSet.add(id);
  }

  // Collect linked entry replacements from currently ACTIVE (enabled & not excluded) PlanGroups
  const replaceCutoffByEntryId = new Map<string, string | null>(); // null = immediate full suppress
  for (const g of groups) {
    if (disabledSet.has(g.id)) continue;
    if (!g.replacesEntryIds || g.replacesEntryIds.length === 0) continue;
    const cutoffMonth =
      g.replacesFromMonth && /^\d{4}-\d{2}$/.test(g.replacesFromMonth)
        ? g.replacesFromMonth
        : resolveEarliestGroupStartMonth(g.id, entries);
    for (const targetId of g.replacesEntryIds) {
      if (!replaceCutoffByEntryId.has(targetId)) {
        replaceCutoffByEntryId.set(targetId, cutoffMonth);
      } else {
        const prev = replaceCutoffByEntryId.get(targetId) ?? null;
        if (prev === null || cutoffMonth === null) {
          replaceCutoffByEntryId.set(targetId, null);
        } else if (cutoffMonth < prev) {
          replaceCutoffByEntryId.set(targetId, cutoffMonth);
        }
      }
    }
  }

  if (disabledSet.size === 0 && replaceCutoffByEntryId.size === 0) return entries;

  return entries.map((e) => {
    if (e.isActive && e.groupId && disabledSet.has(e.groupId)) {
      return { ...e, isActive: false };
    }
    if (e.isActive && replaceCutoffByEntryId.has(e.id)) {
      const cutoffMonth = replaceCutoffByEntryId.get(e.id) ?? null;
      if (cutoffMonth === null) {
        return { ...e, isActive: false };
      }
      const cutoffEndDate = addDays(`${cutoffMonth}-01`, -1);
      const nextEndDate =
        e.endDate && e.endDate < cutoffEndDate ? e.endDate : cutoffEndDate;
      const prevMonth = addMonths(cutoffMonth, -1);
      if (e.kind === 'recurring' || e.kind === 'income' || e.kind === 'investment') {
        const p = e.payload as RecurringPayload | IncomePayload | InvestmentPayload;
        const nextEndMonth = p.endMonth && p.endMonth < prevMonth ? p.endMonth : prevMonth;
        return {
          ...e,
          endDate: nextEndDate,
          payload: { ...p, endMonth: nextEndMonth } as Entry['payload'],
        };
      }
      return { ...e, endDate: nextEndDate };
    }
    return e;
  });
}

export function computeParamsHash(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
): string {
  const normalized = canonicalize({
    ledger: {
      startDate: ledger.startDate,
      startingCash: D(ledger.startingCash).toFixed(),
      paydayDay: ledger.paydayDay,
      horizonMonths: ledger.horizonMonths,
      cashAdvanceConfig: ledger.cashAdvanceConfig,
      planGroups: (ledger.planGroups ?? []).map((g) => ({
        id: g.id,
        enabled: g.enabled,
        exclusiveSet: g.exclusiveSet ?? null,
        replacesEntryIds: g.replacesEntryIds ?? [],
        replacesFromMonth: g.replacesFromMonth ?? null,
      })),
      rollingAnchor: ledger.rollingAnchor ?? null,
      lifeGoals: ledger.lifeGoals ?? [],
      fixedAssets: ledger.fixedAssets ?? [],
      creditCards: ledger.creditCards ?? [],
      liquidityPool: ledger.liquidityPool
        ? {
            housingFund: ledger.liquidityPool.housingFund ?? null,
            liquidAssets: ledger.liquidityPool.liquidAssets ?? [],
          }
        : null,
    },
    prePeriod: {
      startDate: prePeriod.startDate,
      endDate: prePeriod.endDate,
      actualSpent: prePeriod.actualSpent === null ? null : D(prePeriod.actualSpent).toFixed(),
      confirmedStatus: prePeriod.confirmedStatus,
    },
    entries: [...entries]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code))
      .map((e) => ({
        code: e.code,
        kind: e.kind,
        name: e.name,
        isActive: e.isActive,
        groupId: e.groupId ?? null,
        confirmedStatus: e.confirmedStatus,
        effectiveDate: e.effectiveDate,
        endDate: e.endDate,
        payload: e.payload,
      })),
  });

  const str = JSON.stringify(normalized);
  // Dual 64-bit FNV-1a-like hash in pure JS BigInt (browser + Node identical, zero crypto deps)
  let h1 = 0xcbf29ce484222325n;
  let h2 = 0x84222325cbf29ce4n;
  const p1 = 0x100000001b3n;
  const p2 = 0x100000001b5n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < str.length; i++) {
    const ch = BigInt(str.charCodeAt(i));
    h1 = ((h1 ^ ch) * p1) & mask;
    h2 = ((h2 ^ (ch + BigInt(i & 255))) * p2) & mask;
  }
  return `${h1.toString(16).padStart(16, '0')}${h2.toString(16).padStart(16, '0')}`;
}

// ================= Scenario Application =================

export function applyScenarioOverrides(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  overrides?: ScenarioOverrides | null,
): { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } {
  if (!overrides) {
    return {
      ledger: structuredClone(baseLedger),
      prePeriod: structuredClone(basePrePeriod),
      entries: structuredClone(baseEntries),
    };
  }

  const ledger: Ledger = structuredClone(baseLedger);
  if (overrides.ledgerOverrides) {
    const { cashAdvanceConfigPatch, ...rest } = overrides.ledgerOverrides;
    Object.assign(ledger, rest);
    if (cashAdvanceConfigPatch) {
      ledger.cashAdvanceConfig = {
        ...ledger.cashAdvanceConfig,
        ...cashAdvanceConfigPatch,
      };
    }
  }

  const prePeriod: PrePeriod = structuredClone(basePrePeriod);
  if (overrides.prePeriodOverrides) {
    Object.assign(prePeriod, overrides.prePeriodOverrides);
  }

  const entries: Entry[] = structuredClone(baseEntries);
  if (overrides.entryOverrides) {
    for (const ov of overrides.entryOverrides) {
      const target = entries.find(
        (e) =>
          (ov.entryId && e.id === ov.entryId) ||
          (ov.entryCode && e.code === ov.entryCode),
      );
      if (!target) continue;
      if (ov.name !== undefined) target.name = ov.name;
      if (ov.isActive !== undefined) target.isActive = ov.isActive;
      if (ov.confirmedStatus !== undefined) target.confirmedStatus = ov.confirmedStatus;
      if (ov.branchMode !== undefined) target.branchMode = ov.branchMode;
      if (ov.probability !== undefined) target.probability = ov.probability;
      if (ov.altAmount !== undefined) target.altAmount = ov.altAmount;
      if (ov.effectiveDate !== undefined) target.effectiveDate = ov.effectiveDate;
      if (ov.endDate !== undefined) target.endDate = ov.endDate;
      if (ov.notes !== undefined) target.notes = ov.notes;
      if (ov.payloadPatch) {
        target.payload = {
          ...(target.payload as unknown as Record<string, unknown>),
          ...ov.payloadPatch,
        } as unknown as Entry['payload'];
      }
    }
  }

  if (overrides.addedEntries) {
    overrides.addedEntries.forEach((added, idx) => {
      entries.push({
        ...structuredClone(added),
        id: added.id || `scenario-added-${idx}-${added.code}`,
        ledgerId: ledger.id,
        createdAt: ledger.updatedAt,
        updatedAt: ledger.updatedAt,
      });
    });
  }

  return { ledger, prePeriod, entries };
}

// ================= Financing Exact Helpers =================

export function computeFinancingEffectiveAprPct(payload: FinancingPayload): string | null {
  const principal = D(payload.principal);
  const periods = payload.periods ?? 0;
  if (principal.lte(0) || periods <= 0) return null;
  const hasOverride = isNonEmptyDecimal(payload.monthlyPaymentOverride);
  const hasPerYuan =
    isNonEmptyDecimal(payload.ratePerYuanNumerator) &&
    isNonEmptyDecimal(payload.ratePerYuanDenominator) &&
    D(payload.ratePerYuanDenominator).gt(0);
  if (hasOverride || hasPerYuan) {
    const mp = computeFinancingMonthlyPayment(payload);
    const zeroIntMp = principal.div(periods);
    if (mp.lte(zeroIntMp.plus('0.005'))) return '0.00';
    const monthlyIrr = solveMonthlyIrr(principal, mp, periods);
    return monthlyIrr.mul(12).mul(100).toDecimalPlaces(2).toFixed(2);
  }
  if (isNonEmptyDecimal(payload.annualInterestRate)) {
    return D(payload.annualInterestRate).toDecimalPlaces(2).toFixed(2);
  }
  return '0.00';
}

export function computeFinancingMonthlyPayment(payload: FinancingPayload): Decimal {
  const principal = D(payload.principal);
  if (principal.lte(0)) return new Decimal(0);
  if (isNonEmptyDecimal(payload.monthlyPaymentOverride)) {
    return D(payload.monthlyPaymentOverride);
  }
  if (
    isNonEmptyDecimal(payload.ratePerYuanNumerator) &&
    isNonEmptyDecimal(payload.ratePerYuanDenominator) &&
    D(payload.ratePerYuanDenominator).gt(0)
  ) {
    return principal
      .mul(D(payload.ratePerYuanNumerator))
      .div(D(payload.ratePerYuanDenominator));
  }
  const periods = payload.periods ?? 0;
  if (periods <= 0) return new Decimal(0);
  if (isNonEmptyDecimal(payload.annualInterestRate) && D(payload.annualInterestRate).gt(0)) {
    const r = D(payload.annualInterestRate).div(100).div(12);
    const method = payload.repaymentMethod ?? 'equal_installment';
    if (method === 'interest_only') {
      return principal.mul(r);
    }
    if (method === 'equal_principal') {
      return principal.div(periods).plus(principal.mul(r));
    }
    // Standard equal installment (PMT)
    const pow = new Decimal(1).plus(r).pow(periods);
    return principal.mul(r).mul(pow).div(pow.minus(1));
  }
  return principal.div(periods);
}

/**
 * Exact period-k payment & principal breakdown for financing entries supporting:
 * - equal_installment (including exact ratePerYuanNumerator/Denominator & PMT)
 * - equal_principal (declining payment)
 * - interest_only (interest each month, principal on final period)
 * - initial interestFreeMonths
 */
function computeFinancingPeriodPayment(
  payload: FinancingPayload,
  k: number,
  periods: number,
  principal: Decimal,
  principalRemaining: Decimal,
): { payment: Decimal; principalPart: Decimal; interestPart: Decimal } {
  const method = payload.repaymentMethod ?? 'equal_installment';
  const freeMonths = Math.max(0, payload.interestFreeMonths ?? 0);
  const isFree = k <= freeMonths;
  const hasExplicitLegacyRate =
    isNonEmptyDecimal(payload.monthlyPaymentOverride) ||
    (isNonEmptyDecimal(payload.ratePerYuanNumerator) &&
      isNonEmptyDecimal(payload.ratePerYuanDenominator) &&
      D(payload.ratePerYuanDenominator).gt(0));

  // Preserve 100% exact legacy/Section-9 behavior when using equal_installment with explicit per-yuan rate or override
  if (method === 'equal_installment' && hasExplicitLegacyRate && freeMonths === 0) {
    const mp = computeFinancingMonthlyPayment(payload);
    const pPart = k === periods ? principalRemaining : principal.div(periods);
    const interest = Decimal.max(0, mp.minus(pPart));
    return { payment: mp, principalPart: pPart, interestPart: interest };
  }

  const apr = isNonEmptyDecimal(payload.annualInterestRate)
    ? D(payload.annualInterestRate).div(100)
    : new Decimal(0);
  const r = apr.div(12);

  if (method === 'equal_principal') {
    const pPart = k === periods ? principalRemaining : principal.div(periods);
    const interest = isFree ? new Decimal(0) : principalRemaining.mul(r);
    return { payment: pPart.plus(interest), principalPart: pPart, interestPart: interest };
  }

  if (method === 'interest_only') {
    const interest = isFree ? new Decimal(0) : principalRemaining.mul(r);
    const pPart = k === periods ? principalRemaining : new Decimal(0);
    return { payment: pPart.plus(interest), principalPart: pPart, interestPart: interest };
  }

  // equal_installment with optional interest-free months or APR
  if (isFree) {
    const pPart = k === periods ? principalRemaining : principal.div(periods);
    return { payment: pPart, principalPart: pPart, interestPart: new Decimal(0) };
  }
  if (hasExplicitLegacyRate) {
    const mp = computeFinancingMonthlyPayment(payload);
    const pPart = k === periods ? principalRemaining : principal.div(periods);
    return { payment: mp, principalPart: pPart, interestPart: Decimal.max(0, mp.minus(pPart)) };
  }
  if (r.gt(0)) {
    const remPeriods = Math.max(1, periods - k + 1);
    const pow = new Decimal(1).plus(r).pow(remPeriods);
    const mp = principalRemaining.mul(r).mul(pow).div(pow.minus(1));
    const interest = principalRemaining.mul(r);
    const pPart = k === periods ? principalRemaining : Decimal.max(0, mp.minus(interest));
    return { payment: pPart.plus(interest), principalPart: pPart, interestPart: interest };
  }
  const pPart = k === periods ? principalRemaining : principal.div(periods);
  return { payment: pPart, principalPart: pPart, interestPart: new Decimal(0) };
}

export function normalizeAmountStages(
  amountStages?: AmountStage[],
  legacyGrowthStages?: RateStage[],
  adjustWithInflation?: boolean,
  inflationRateAnnual?: string,
): AmountStage[] {
  if (amountStages && amountStages.length > 0) return amountStages;
  if (legacyGrowthStages && legacyGrowthStages.length > 0) {
    return legacyGrowthStages.map((s) => ({
      id: s.id,
      fromMonth: s.fromMonth,
      toMonth: s.toMonth,
      mode: 'rate' as const,
      rate: s.rate,
      period: s.period,
      label: s.label,
    }));
  }
  if (adjustWithInflation) {
    return [
      {
        id: 'auto-inflation',
        fromMonth: 1,
        toMonth: null,
        mode: 'rate',
        rate: inflationRateAnnual && isNonEmptyDecimal(inflationRateAnnual) ? inflationRateAnnual : '2.5',
        period: 'annual',
        label: '通胀联动',
      },
    ];
  }
  return [];
}

function findActiveAmountStage(stages: AmountStage[], monthIndex: number): AmountStage | null {
  let matched: AmountStage | null = null;
  for (const s of stages) {
    if (monthIndex >= s.fromMonth && (s.toMonth === null || monthIndex <= s.toMonth)) {
      if (!matched || s.fromMonth >= matched.fromMonth) {
        matched = s;
      }
    }
  }
  return matched;
}

/**
 * Steps a running amount to `periodIndex` (1-based) under unified AmountStage rules.
 * - 'fixed': snaps cleanly to exact amount (0 = pause)
 * - 'rate': compounds by monthly/annual rate (exact backward compatibility with RateStage)
 */
export function stepAmountForPeriod(
  curr: Decimal,
  baseAmount: Decimal,
  stages: AmountStage[],
  periodIndex: number,
): Decimal {
  if (stages.length === 0) return baseAmount;
  const active = findActiveAmountStage(stages, periodIndex);

  if (periodIndex <= 1) {
    if (active && active.mode === 'fixed') {
      const fixed = D(active.amount ?? '0');
      return fixed.lt(0) ? new Decimal(0) : fixed;
    }
    return baseAmount;
  }

  // If current month is governed by a fixed-amount stage, snap to that exact amount
  if (active && active.mode === 'fixed') {
    const fixed = D(active.amount ?? '0');
    return fixed.lt(0) ? new Decimal(0) : fixed;
  }

  // Otherwise check transition from periodIndex - 1 -> periodIndex
  const prevStage = findActiveAmountStage(stages, periodIndex - 1);
  if (prevStage && prevStage.mode === 'rate') {
    const stepRate = computeInvestmentRates(prevStage.rate ?? '0', prevStage.period ?? 'annual').monthlyRate;
    if (!stepRate.isZero()) {
      const next = curr.mul(new Decimal(1).plus(stepRate));
      return next.lt(0) ? new Decimal(0) : next;
    }
    return curr;
  }

  // If entering a rate stage immediately after a fixed stage, hold on its first month then compound thereafter
  if (active && active.mode === 'rate' && periodIndex > active.fromMonth) {
    const stepRate = computeInvestmentRates(active.rate ?? '0', active.period ?? 'annual').monthlyRate;
    if (!stepRate.isZero()) {
      const next = curr.mul(new Decimal(1).plus(stepRate));
      return next.lt(0) ? new Decimal(0) : next;
    }
  }

  return curr;
}

export function formatAmountStagesSummary(
  amountStages?: AmountStage[],
  legacyGrowthStages?: RateStage[],
): string | null {
  const stages = normalizeAmountStages(amountStages, legacyGrowthStages);
  if (stages.length === 0) return null;
  const sorted = [...stages].sort((a, b) => a.fromMonth - b.fromMonth);
  return sorted
    .map((s) => {
      if (s.mode === 'fixed') {
        const amt = D(s.amount ?? '0');
        return amt.isZero() ? '暂停(¥0)' : `¥${toMoney2(amt)}`;
      }
      const n = D(s.rate ?? '0');
      const sign = n.gt(0) ? '+' : '';
      return `${sign}${n.toDecimalPlaces(2).toString()}%${s.period === 'monthly' ? '/月' : '/年'}`;
    })
    .join(' → ');
}

function doesCadenceMatchMonth(
  frequency: 'monthly' | 'quarterly' | 'yearly' | undefined,
  monthOfYear: number,
  anchorMonth: number,
): boolean {
  const freq = frequency ?? 'monthly';
  if (freq === 'monthly') return true;
  if (freq === 'yearly') return monthOfYear === Math.max(1, Math.min(12, anchorMonth));
  // quarterly: fires every 3 months anchored to 1..3 (or any 1..12 mod 3)
  const mod = ((monthOfYear - anchorMonth) % 3 + 3) % 3;
  return mod === 0;
}

export function scaleAmountByPriceGrowth(
  baseAmount: Decimal,
  startDate: string,
  eventDate: string,
  priceGrowthAnnual?: string | null,
): Decimal {
  if (!isNonEmptyDecimal(priceGrowthAnnual)) return baseAmount;
  const rate = D(priceGrowthAnnual).div(100);
  if (rate.isZero() || rate.lte(-1)) return baseAmount;
  const days = diffDays(startDate, eventDate);
  if (days <= 0) return baseAmount;
  const years = new Decimal(days).div(365);
  return baseAmount.mul(new Decimal(1).plus(rate).pow(years));
}

export function getEffectiveRecurringAmount(payload: RecurringPayload): Decimal {
  if (payload.tierMode === 'high' && isNonEmptyDecimal(payload.highTierAmount)) {
    return D(payload.highTierAmount);
  }
  if (payload.tierMode === 'low' && isNonEmptyDecimal(payload.lowTierAmount)) {
    return D(payload.lowTierAmount);
  }
  return D(payload.amount);
}

/**
 * Exact Decimal compound conversion between monthly and annualized return rates.
 * Input `returnRate` is a percentage string (e.g. '8' for 8% annual or '0.65' for 0.65% monthly).
 */
export interface MonthlyDailyBudgetSummary {
  mode: 'pre_period' | 'monthly';
  monthKey: string;
  periodStart: string;
  periodEndInclusive: string;
  paydayStartDate: string | null;
  regularMonthlyBudget: string;
  budgetMonthly: string;
  hasExplicitLivingBudget: boolean;
  spentThisMonth: string;
  cashSpentThisMonth: string;
  creditCardSpentThisMonth: string;
  remaining: string;
  overspend: string;
  cashOverspend: string;
  creditCardOverspend: string;
  usedPct: number;
  daysInMonth: number;
  daysRemaining: number;
  dailyAllowance: string;
  todaySpent: string;
  monthItems: DailyExpenseItem[];
}

export function isLivingBudgetEntry(entry: Entry): boolean {
  if (!entry.isActive || entry.kind !== 'recurring') return false;
  const p = entry.payload as RecurringPayload;
  // Only MONTHLY recurring entries belong to the monthly daily-spending budget pool;
  // annual/quarterly items (e.g. gifts, holiday travel) must never inflate the monthly food/commute pool.
  if (p.frequency && p.frequency !== 'monthly') return false;
  if (p.subKind === 'living' || p.subKind === 'commute') return true;
  if (p.subKind === 'other' && /生活|餐饮|吃饭|日常|通勤|杂费|groceries|dining|living/i.test(entry.name)) {
    return true;
  }
  return false;
}

export function computeMonthlyDailyBudgetSummary(
  ledger: Ledger,
  entries: Entry[],
  targetMonthKey: string,
  referenceDate: string,
  prePeriod?: PrePeriod | null,
): MonthlyDailyBudgetSummary {
  const [yrStr, moStr] = targetMonthKey.split('-');
  const yr = Number(yrStr) || 2026;
  const mo = Number(moStr) || 1;
  const calendarDaysInMonth = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
  const monthStart = `${targetMonthKey}-01`;
  const monthEnd = `${targetMonthKey}-${String(calendarDaysInMonth).padStart(2, '0')}`;

  const disabledGroupIds = new Set(
    (ledger.planGroups ?? []).filter((g) => !g.enabled).map((g) => g.id),
  );

  // Compute the formal monthly living budget pool (monthly living/commute entries or explicit override)
  let regularBudget = new Decimal(0);
  let hasRegularBudget = false;
  if (isNonEmptyDecimal(ledger.dailyBudgetMonthlyOverride) && D(ledger.dailyBudgetMonthlyOverride).gt(0)) {
    regularBudget = D(ledger.dailyBudgetMonthlyOverride);
    hasRegularBudget = true;
  } else {
    for (const e of entries) {
      if (e.groupId && disabledGroupIds.has(e.groupId)) continue;
      if (!isLivingBudgetEntry(e)) continue;
      const p = e.payload as RecurringPayload;
      const amt = getEffectiveRecurringAmount(p);
      if (amt.gt(0)) {
        regularBudget = regularBudget.plus(amt);
        hasRegularBudget = true;
      }
    }
  }

  // Detect whether referenceDate is currently inside the pre-payday transition period (过渡期)
  const inPrePeriod = Boolean(
    prePeriod &&
      referenceDate >= prePeriod.startDate &&
      referenceDate < prePeriod.endDate,
  );

  const allItems = ledger.dailyExpenses ?? [];
  let mode: 'pre_period' | 'monthly' = 'monthly';
  let periodStart = monthStart;
  let periodEndInclusive = monthEnd;
  let budget = regularBudget;
  let hasExplicitLivingBudget = hasRegularBudget;
  let daysInMonth = calendarDaysInMonth;
  let daysRemaining = calendarDaysInMonth;
  let monthItems: DailyExpenseItem[];

  if (inPrePeriod && prePeriod) {
    mode = 'pre_period';
    periodStart = prePeriod.startDate;
    periodEndInclusive = addDays(prePeriod.endDate, -1);
    budget = D(prePeriod.actualSpent || '0');
    hasExplicitLivingBudget = budget.gt(0);
    daysInMonth = Math.max(1, diffDays(prePeriod.startDate, prePeriod.endDate));
    daysRemaining = Math.max(1, diffDays(referenceDate, prePeriod.endDate));
    monthItems = allItems
      .filter((item) => item.date >= prePeriod.startDate && item.date < prePeriod.endDate && D(item.amount).gt(0))
      .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)));
  } else {
    // Formal month: if prePeriod ends inside this month (e.g. 2027-01-05), exclude Jan 1-4 so they are never double-counted
    if (prePeriod && targetMonthKey === toMonthKey(prePeriod.endDate) && prePeriod.endDate > monthStart) {
      periodStart = prePeriod.endDate;
    }
    if (referenceDate >= periodStart && referenceDate <= monthEnd) {
      daysRemaining = Math.max(1, diffDays(referenceDate, addDays(monthEnd, 1)));
    } else if (referenceDate > monthEnd) {
      daysRemaining = 1;
    } else {
      daysRemaining = Math.max(1, diffDays(periodStart, addDays(monthEnd, 1)));
    }
    monthItems = allItems
      .filter((item) => item.date >= periodStart && item.date <= monthEnd && D(item.amount).gt(0))
      .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)));
  }

  const spent = monthItems.reduce((sum, it) => sum.plus(D(it.amount)), new Decimal(0));
  const cashSpent = monthItems
    .filter((it) => (it.payMethod ?? 'cash') !== 'credit_card')
    .reduce((sum, it) => sum.plus(D(it.amount)), new Decimal(0));
  const cardSpent = monthItems
    .filter((it) => it.payMethod === 'credit_card')
    .reduce((sum, it) => sum.plus(D(it.amount)), new Decimal(0));
  const todaySpent = allItems
    .filter((item) => item.date === referenceDate && D(item.amount).gt(0))
    .reduce((sum, it) => sum.plus(D(it.amount)), new Decimal(0));

  const remaining = budget.minus(spent);
  const overspend = remaining.lt(0) ? remaining.abs() : new Decimal(0);
  const cashOverspend = Decimal.max(new Decimal(0), cashSpent.minus(budget));
  const creditCardOverspend = Decimal.max(new Decimal(0), overspend.minus(cashOverspend));
  const usedPct = budget.gt(0)
    ? Math.round(spent.div(budget).mul(100).toNumber())
    : spent.gt(0)
      ? 100
      : 0;
  const dailyAllowance = remaining.gt(0)
    ? remaining.div(daysRemaining)
    : new Decimal(0);

  return {
    mode,
    monthKey: targetMonthKey,
    periodStart,
    periodEndInclusive,
    paydayStartDate: prePeriod?.endDate ?? null,
    regularMonthlyBudget: toMoney2(regularBudget),
    budgetMonthly: toMoney2(budget),
    hasExplicitLivingBudget,
    spentThisMonth: toMoney2(spent),
    cashSpentThisMonth: toMoney2(cashSpent),
    creditCardSpentThisMonth: toMoney2(cardSpent),
    remaining: toMoney2(remaining),
    overspend: toMoney2(overspend),
    cashOverspend: toMoney2(cashOverspend),
    creditCardOverspend: toMoney2(creditCardOverspend),
    usedPct,
    daysInMonth,
    daysRemaining,
    dailyAllowance: toMoney2(dailyAllowance),
    todaySpent: toMoney2(todaySpent),
    monthItems,
  };
}

/**
 * Computes exact completed age (周岁) on `targetDate` ('YYYY-MM-DD') from `birthDate` ('YYYY-MM-DD').
 * Returns null if birthDate is missing or malformed (never guesses an inaccurate age).
 */
export function computeAgeAtDate(
  birthDate: string | null | undefined,
  targetDate: string | null | undefined,
): number | null {
  if (!birthDate || !targetDate) return null;
  const bm = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const tm = targetDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!bm || !tm) return null;
  const by = Number(bm[1]);
  const bmo = Number(bm[2]);
  const bd = Number(bm[3]);
  const ty = Number(tm[1]);
  const tmo = Number(tm[2]);
  const td = Number(tm[3]);
  if (!Number.isFinite(by) || !Number.isFinite(ty)) return null;
  let age = ty - by;
  if (tmo < bmo || (tmo === bmo && td < bd)) {
    age -= 1;
  }
  return Math.max(0, age);
}

/**
 * Computes exact completed age (周岁) for a MonthlyView's `monthKey` ('PRE' or 'YYYY-MM').
 * Evaluates at end-of-month so a birthday occurring in that month reflects the new age.
 */
export function computeAgeAtMonthKey(
  birthDate: string | null | undefined,
  monthKey: string,
  fallbackDate?: string | null,
): number | null {
  if (!birthDate) return null;
  if (monthKey === 'PRE') {
    return computeAgeAtDate(birthDate, fallbackDate ?? null);
  }
  const mm = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (!mm) return computeAgeAtDate(birthDate, fallbackDate ?? null);
  const yr = Number(mm[1]);
  const mo = Number(mm[2]);
  const lastDay = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
  return computeAgeAtDate(
    birthDate,
    `${mm[1]}-${mm[2]}-${String(lastDay).padStart(2, '0')}`,
  );
}

/**
 * Formats a MonthlyView header label with age when birthDate is set, e.g.:
 * "第 108 月 (2035-12)" -> "第 108 月 (2035-12 · 37岁)"
 * "过渡期 (12-25–01-04)" -> "过渡期 (12-25–01-04 · 28岁)"
 */
export function formatPeriodLabelWithAge(
  label: string,
  monthKey: string,
  birthDate?: string | null,
  fallbackDate?: string | null,
): string {
  const age = computeAgeAtMonthKey(birthDate, monthKey, fallbackDate);
  if (age === null) return label;
  if (label.endsWith(')')) {
    return `${label.slice(0, -1)} · ${age}岁)`;
  }
  return `${label} (${age}岁)`;
}

export function resolveInvestmentCategory(
  name: string,
  payload?: Partial<InvestmentPayload> | null,
): 'general' | 'pension' | 'provident_fund' {
  if (payload?.assetCategory) return payload.assetCategory;
  if (/养老|社保|退休金|年金|pension/i.test(name)) return 'pension';
  if (/公积金|provident|housing\s*fund/i.test(name)) return 'provident_fund';
  return 'general';
}

const _investmentRatesCache = new Map<
  string,
  {
    monthlyRate: Decimal;
    annualRate: Decimal;
    effectiveMonthlyRatePct: string;
    effectiveAnnualRatePct: string;
  }
>();

export function computeInvestmentRates(
  returnRate: string | number | null | undefined,
  period: 'annual' | 'monthly',
): {
  monthlyRate: Decimal;
  annualRate: Decimal;
  effectiveMonthlyRatePct: string;
  effectiveAnnualRatePct: string;
} {
  const cacheKey = `${period}::${returnRate ?? '0'}`;
  const cached = _investmentRatesCache.get(cacheKey);
  if (cached) return cached;

  const rawPct = D(returnRate ?? '0');
  const clampedPct = rawPct.lt(-95) ? new Decimal(-95) : rawPct;
  const r = clampedPct.div(100);
  const one = new Decimal(1);

  let result: {
    monthlyRate: Decimal;
    annualRate: Decimal;
    effectiveMonthlyRatePct: string;
    effectiveAnnualRatePct: string;
  };
  if (period === 'monthly') {
    const monthlyRate = r;
    const annualRate = one.plus(monthlyRate).pow(12).minus(one);
    result = {
      monthlyRate,
      annualRate,
      effectiveMonthlyRatePct: monthlyRate.mul(100).toDecimalPlaces(2).toFixed(2),
      effectiveAnnualRatePct: annualRate.mul(100).toDecimalPlaces(2).toFixed(2),
    };
  } else {
    const annualRate = r;
    const base = one.plus(annualRate);
    const monthlyRate = base.gt(0)
      ? base.pow(one.div(12)).minus(one)
      : new Decimal(0);
    result = {
      monthlyRate,
      annualRate,
      effectiveMonthlyRatePct: monthlyRate.mul(100).toDecimalPlaces(2).toFixed(2),
      effectiveAnnualRatePct: annualRate.mul(100).toDecimalPlaces(2).toFixed(2),
    };
  }
  if (_investmentRatesCache.size >= 512) {
    _investmentRatesCache.clear();
  }
  _investmentRatesCache.set(cacheKey, result);
  return result;
}

/**
 * Resolve the active compound monthly rate for a 1-based month index given an array of RateStages.
 * If multiple stages overlap, the latest-starting matching stage wins.
 * Uncovered months default to `0` (hold flat).
 */
export function resolveStageMonthlyRate(
  stages: RateStage[] | undefined,
  monthIndex: number,
): Decimal {
  if (!stages || stages.length === 0) return new Decimal(0);
  let matched: RateStage | null = null;
  for (const s of stages) {
    if (monthIndex >= s.fromMonth && (s.toMonth === null || monthIndex <= s.toMonth)) {
      if (!matched || s.fromMonth >= matched.fromMonth) {
        matched = s;
      }
    }
  }
  if (!matched) return new Decimal(0);
  return computeInvestmentRates(matched.rate, matched.period).monthlyRate;
}

export function formatRateStagesSummary(stages: RateStage[] | undefined): string | null {
  if (!stages || stages.length === 0) return null;
  const sorted = [...stages].sort((a, b) => a.fromMonth - b.fromMonth);
  return sorted
    .map((s) => {
      const n = D(s.rate);
      const sign = n.gt(0) ? '+' : '';
      return `${sign}${n.toDecimalPlaces(2).toString()}%${s.period === 'monthly' ? '/月' : '/年'}`;
    })
    .join(' → ');
}

/**
 * Deflate a nominal future value at `periodIndex` (months from start) back into
 * today's purchasing power using exact Decimal compounding: val / (1 + inf)^(m / 12).
 */
const _inflationFactorCache = new Map<string, Decimal>();

export function deflateByInflation(
  nominalValue: string | number | null | undefined,
  periodIndex: number,
  annualInflationPct: string | number,
): string {
  const val = D(nominalValue ?? '0');
  if (periodIndex <= 0) return toExactStr(val);
  const infKey = `${annualInflationPct ?? '0'}::${periodIndex}`;
  let factor = _inflationFactorCache.get(infKey);
  if (!factor) {
    const inf = D(annualInflationPct ?? '0').div(100);
    if (inf.isZero() || inf.lte(-1)) return toExactStr(val);
    factor = new Decimal(1).plus(inf).pow(new Decimal(periodIndex).div(12));
    if (_inflationFactorCache.size >= 2048) {
      _inflationFactorCache.clear();
    }
    _inflationFactorCache.set(infKey, factor);
  }
  return toExactStr(val.div(factor));
}

// ================= Pending Event Internal Type =================

interface PendingEvent {
  date: string;
  priority: number;
  order: number;
  entryId: string | null;
  entryCode: string | null;
  title: string;
  flowType: CashEvent['flowType'];
  columnKey: string;
  columnLabel: string;
  amount: Decimal;
  debtDelta: Decimal;
  confirmedStatus: CashEvent['confirmedStatus'];
  tags: string[];
  notes: string;
  isRigid?: boolean;
  triggersCashAdvanceCheck?: boolean;
}

// ================= Core Day-Level Cashflow Engine =================

export function calculateCashflow(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  options?: {
    scenario?: Scenario | null;
    overrides?: ScenarioOverrides | null;
    runId?: string;
  },
): CalculationResult {
  const applied = applyScenarioOverrides(
    baseLedger,
    basePrePeriod,
    baseEntries,
    options?.overrides ?? options?.scenario?.overrides ?? null,
  );
  const { ledger, prePeriod, entries } = applied;
  const runId = options?.runId ?? 'preview';
  const scenarioId = options?.scenario?.id ?? null;
  const paramsHash = computeParamsHash(ledger, prePeriod, entries);

  const disabledGroupIds = new Set(
    (ledger.planGroups ?? []).filter((g) => !g.enabled).map((g) => g.id),
  );
  const filteredEntries = applyPlanGroupFilter(ledger, entries);
  const activeEntries = [...filteredEntries]
    .filter((e) => e.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
  const activeEntryById = new Map(activeEntries.map((e) => [e.id, e]));

  // Active multi-credit-card lookup & per-cycle spend ledger
  const enabledCardsById = new Map<string, CreditCardAccount>(
    (ledger.creditCards ?? []).filter((c) => c.enabled).map((c) => [c.id, c]),
  );
  const cardCycleSpend = new Map<string, { card: CreditCardAccount; repayMonth: string; repayDate: string; spend: Decimal }>();
  const recordCardSpend = (card: CreditCardAccount, repayMonth: string, repayDate: string, amt: Decimal) => {
    const key = `${card.id}::${repayMonth}`;
    const existing = cardCycleSpend.get(key);
    if (existing) {
      existing.spend = existing.spend.plus(amt);
    } else {
      cardCycleSpend.set(key, { card, repayMonth, repayDate, spend: amt });
    }
  };

  // Fixed assets balance-sheet trackers (property / vehicle / rental income)
  const fixedAssetTrackers = (ledger.fixedAssets ?? [])
    .filter((fa) => fa.enabled && (!fa.groupId || !disabledGroupIds.has(fa.groupId)))
    .map((fa) => {
      const changePct = D(fa.annualChangePct || '0');
      const monthlyGrowth = changePct.isZero()
        ? new Decimal(0)
        : new Decimal(1)
            .plus(changePct.div(100))
            .pow(new Decimal(1).div(12))
            .minus(1);
      const ownedAtStart = !fa.acquireMonth || fa.acquireMonth <= toMonthKey(prePeriod.startDate);
      return {
        asset: fa,
        monthlyGrowth,
        owned: ownedAtStart,
        value: ownedAtStart ? D(fa.currentValue || '0') : new Decimal(0),
      };
    });
  const getFixedAssetsTotal = () =>
    fixedAssetTrackers.reduce((s, t) => s.plus(t.owned ? t.value : new Decimal(0)), new Decimal(0));

  // Auto-accruing housing fund balance tracker (only active when autoWithdrawToCash is enabled)
  const hfConfig = ledger.liquidityPool?.housingFund;
  const autoHfActive = Boolean(hfConfig?.enabled && hfConfig.autoWithdrawToCash);
  let autoHfBalance = autoHfActive ? D(hfConfig?.withdrawableBalance || '0') : new Decimal(0);
  let autoHfOnceDone = false;

  // Locked term-deposit / illiquid cash items with maturityDate
  const lockedLiquidityTrackers = (ledger.liquidityPool?.liquidAssets ?? [])
    .filter((la) => la.enabled && Boolean(la.maturityDate) && D(la.amount || '0').gt(0))
    .map((la) => ({
      item: la,
      realizable: D(la.amount || '0').mul(Math.max(0, Math.min(100, la.haircutPct ?? 100))).div(100),
      released: false,
    }));
  const getLockedLiquidityTotal = () =>
    lockedLiquidityTrackers.reduce((s, t) => s.plus(t.released ? new Decimal(0) : t.realizable), new Decimal(0));

  // Rolling Forecast Anchor state (reconciles runningCash to exact actualCash on anchorDate)
  const rollingAnchor =
    ledger.rollingAnchor && ledger.rollingAnchor.anchorDate >= prePeriod.startDate
      ? ledger.rollingAnchor
      : null;
  let rollingAnchorApplied = false;

  // Chained life goals with cash_spend + deductFromCashflow
  const scheduledLifeGoalSpends = (ledger.lifeGoals ?? [])
    .filter((g) => g.enabled && g.kind === 'cash_spend' && g.deductFromCashflow && D(g.targetAmount).gt(0))
    .map((g) => {
      let targetYm: string | null = null;
      if (g.targetAge && ledger.birthDate) {
        const [by, bm] = ledger.birthDate.slice(0, 7).split('-').map(Number);
        if (Number.isFinite(by) && Number.isFinite(bm)) {
          targetYm = `${String(by + Math.round(g.targetAge)).padStart(4, '0')}-${String(bm).padStart(2, '0')}`;
        }
      }
      if (!targetYm && g.targetMonth && /^\d{4}-\d{2}$/.test(g.targetMonth)) {
        targetYm = g.targetMonth;
      }
      return targetYm ? { goal: g, targetMonthKey: targetYm } : null;
    })
    .filter((x): x is { goal: NonNullable<Ledger['lifeGoals']>[number]; targetMonthKey: string } => x !== null);

  // Resolve reserve rule (supports multiple reserve entries summed, earliest checkFrom)
  const reserveEntries = activeEntries.filter((e) => e.kind === 'reserve');
  const reserveAmount = reserveEntries.reduce(
    (sum, e) => sum.plus(D((e.payload as ReservePayload).amount)),
    new Decimal(0),
  );
  const reserveCheckFrom: string | null =
    reserveEntries
      .map((e) => (e.payload as ReservePayload).checkFrom)
      .filter(Boolean)
      .sort()[0] ?? null;

  // Determine Period 1 month from prePeriod.endDate (e.g. 2027-01-05 -> '2027-01')
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  const horizonMonths = Math.max(1, ledger.horizonMonths);
  const prePeriodDays = Math.max(1, diffDays(prePeriod.startDate, prePeriod.endDate));
  const prePeriodEndInclusive = addDays(prePeriod.endDate, -1);

  const columnMap = new Map<string, MonthlyColumnMeta>();
  const registerColumn = (
    key: string,
    label: string,
    group: MonthlyColumnMeta['group'],
    entryCode?: string | null,
  ) => {
    if (!columnMap.has(key)) {
      columnMap.set(key, { key, label, group, entryCode: entryCode ?? null });
    }
  };

  // Pre-scheduled deferred events keyed by target monthKey (e.g., credit card repayments & cash advance repayments)
  const deferredByMonth = new Map<string, PendingEvent[]>();
  const scheduleDeferred = (monthKey: string, ev: PendingEvent) => {
    const arr = deferredByMonth.get(monthKey) ?? [];
    arr.push(ev);
    deferredByMonth.set(monthKey, arr);
  };

  const allEvents: CashEvent[] = [];
  const monthlyViews: MonthlyView[] = [];
  let runningCash = D(ledger.startingCash);
  let runningDebt = new Decimal(0);
  let globalSeq = 0;

  // Running amount state per entry for unified multi-stage schedules
  const runningIncomeMap = new Map<string, Decimal>();
  const runningRecurringMap = new Map<string, Decimal>();
  const runningInvContribMap = new Map<string, Decimal>();
  const precomputedIncomeStages = new Map<string, AmountStage[]>();
  const precomputedRecurringStages = new Map<string, AmountStage[]>();
  const liabilityStateMap = new Map<
    string,
    {
      currentMonthly: Decimal;
      remainingPeriods: number;
      remainingTotal: Decimal | null;
      proPrincipal: Decimal | null;
      paidPeriods: number;
      lastPaidPeriod: number | null;
    }
  >();
  const getLiabilityPrincipalTotal = () => {
    let total = new Decimal(0);
    for (const st of liabilityStateMap.values()) {
      if (st.proPrincipal && st.proPrincipal.gt(0)) {
        total = total.plus(st.proPrincipal);
      }
    }
    return total;
  };
  const financingStateMap = new Map<
    string,
    {
      principalRemaining: Decimal;
      settled: boolean;
      settledPeriod: number | null;
      settledMonth: string | null;
      settledDate: string | null;
      settledPayoff: Decimal;
      actualInterest: Decimal;
      hasCustomSchedule: boolean;
    }
  >();

  for (const e of activeEntries) {
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      if (p.frequency !== 'once') {
        runningIncomeMap.set(e.id, D(p.amount));
        precomputedIncomeStages.set(e.id, normalizeAmountStages(p.amountStages, p.growthStages));
      }
    } else if (e.kind === 'recurring') {
      const p = e.payload as RecurringPayload;
      runningRecurringMap.set(e.id, getEffectiveRecurringAmount(p));
      precomputedRecurringStages.set(
        e.id,
        normalizeAmountStages(
          p.amountStages,
          p.growthStages,
          p.adjustWithInflation,
          p.inflationRateAnnual,
        ),
      );
    } else if (e.kind === 'investment') {
      const p = e.payload as InvestmentPayload;
      runningInvContribMap.set(e.id, D(p.amount));
    } else if (e.kind === 'liability') {
      const p = e.payload as LiabilityPayload;
      const monthly = D(p.monthly);
      const periods = Math.max(0, p.remainingPeriods ?? 0);
      const hasProPrincipal = isNonEmptyDecimal(p.principalBalance) && D(p.principalBalance).gt(0);
      liabilityStateMap.set(e.id, {
        currentMonthly: monthly,
        remainingPeriods: periods,
        remainingTotal:
          !hasProPrincipal && p.prepayments && p.prepayments.length > 0
            ? monthly.mul(periods)
            : null,
        proPrincipal: hasProPrincipal ? D(p.principalBalance) : null,
        paidPeriods: 0,
        lastPaidPeriod: null,
      });
    } else if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      const principal = D(p.principal);
      const hasCustom = Boolean(
        (p.repaymentMethod && p.repaymentMethod !== 'equal_installment') ||
          (p.interestFreeMonths && p.interestFreeMonths > 0) ||
          p.plannedSettlementMonth ||
          isNonEmptyDecimal(p.annualInterestRate),
      );
      financingStateMap.set(e.id, {
        principalRemaining: principal,
        settled: false,
        settledPeriod: null,
        settledMonth: null,
        settledDate: null,
        settledPayoff: new Decimal(0),
        actualInterest: new Decimal(0),
        hasCustomSchedule: hasCustom,
      });
    }
  }

  // Investment portfolio trackers (each active investment compounds independently!)
  interface InvestmentTracker {
    entry: Entry;
    payload: InvestmentPayload;
    assetCategory: 'general' | 'pension' | 'provident_fund';
    monthlyRate: Decimal;
    effectiveMonthlyRatePct: string;
    effectiveAnnualRatePct: string;
    initialPrincipal: Decimal;
    totalContributed: Decimal;
    totalWithdrawn: Decimal;
    pausedCount: number;
    balance: Decimal;
    targetAmount: Decimal | null;
    targetReachedMonth: string | null;
    targetReachedPeriod: number | null;
  }

  const investmentTrackers: InvestmentTracker[] = activeEntries
    .filter((e) => e.kind === 'investment')
    .map((entry) => {
      const p = entry.payload as InvestmentPayload;
      const rates = computeInvestmentRates(p.returnRate, p.returnRatePeriod);
      const initP = D(p.initialPrincipal);
      const targetAmt =
        isNonEmptyDecimal(p.targetAmount) && D(p.targetAmount).gt(0)
          ? D(p.targetAmount)
          : null;
      const alreadyReached = targetAmt !== null && initP.gte(targetAmt);
      const assetCategory = resolveInvestmentCategory(entry.name, p);
      return {
        entry,
        payload: p,
        assetCategory,
        monthlyRate: rates.monthlyRate,
        effectiveMonthlyRatePct: rates.effectiveMonthlyRatePct,
        effectiveAnnualRatePct: rates.effectiveAnnualRatePct,
        initialPrincipal: initP,
        totalContributed: new Decimal(0),
        totalWithdrawn: new Decimal(0),
        pausedCount: 0,
        balance: initP,
        targetAmount: targetAmt,
        targetReachedMonth: alreadyReached ? 'PRE' : null,
        targetReachedPeriod: alreadyReached ? 0 : null,
      };
    });
  const investmentTrackerById = new Map(investmentTrackers.map((t) => [t.entry.id, t]));

  const overallInvTarget: Decimal | null = (() => {
    const targets = investmentTrackers
      .map((t) => t.targetAmount)
      .filter((t): t is Decimal => t !== null);
    if (targets.length === 0) return null;
    return targets.reduce((s, t) => s.plus(t), new Decimal(0));
  })();
  let overallTargetReachedMonth: string | null = null;
  let overallTargetReachedPeriod: number | null = null;

  const getInvestmentTotals = () => {
    let principal = new Decimal(0);
    let balance = new Decimal(0);
    let pensionBalance = new Decimal(0);
    let providentBalance = new Decimal(0);
    for (const tr of investmentTrackers) {
      principal = principal.plus(tr.initialPrincipal).plus(tr.totalContributed);
      balance = balance.plus(tr.balance);
      if (tr.assetCategory === 'pension') {
        pensionBalance = pensionBalance.plus(tr.balance);
      } else if (tr.assetCategory === 'provident_fund') {
        providentBalance = providentBalance.plus(tr.balance);
      }
    }
    return {
      principal,
      balance,
      pensionBalance,
      providentBalance,
      gain: balance.minus(principal),
    };
  };

  if (overallInvTarget !== null) {
    const t0 = getInvestmentTotals();
    if (t0.balance.gte(overallInvTarget)) {
      overallTargetReachedMonth = 'PRE';
      overallTargetReachedPeriod = 0;
    }
  }

  // Track metrics needed for summary & checkpoints
  let jan5AfterBills: Decimal | null = null;
  let feb6AfterRedEnvelope: Decimal | null = null;
  let month1CashAdvance = new Decimal(0);
  let month1CreditCardUsage = new Decimal(0);
  let totalCashAdvanceInterest = new Decimal(0);
  let firstNegativeDate: string | null = null;
  let firstNegativeBalance: Decimal | null = null;

  // Track active rigid obligations per month for turning point detection
  const monthlyRigidMap = new Map<number, Map<string, { code: string; name: string; amount: Decimal }>>();

  const commitEvent = (
    periodIndex: number,
    monthKey: string,
    ev: PendingEvent,
  ): CashEvent => {
    const quantizedAmt = ev.amount.toDecimalPlaces(6, Decimal.ROUND_HALF_UP);
    const signedCashDelta =
      ev.flowType === 'own_inflow' || ev.flowType === 'financing_inflow'
        ? quantizedAmt
        : quantizedAmt.neg();
    runningCash = runningCash.plus(signedCashDelta);
    runningDebt = runningDebt.plus(ev.debtDelta);
    if (runningDebt.abs().lt(new Decimal('0.000001'))) {
      runningDebt = new Decimal(0);
    }

    const colGroup: MonthlyColumnMeta['group'] =
      ev.flowType === 'own_inflow'
        ? 'own_inflow'
        : ev.flowType === 'financing_inflow'
          ? 'financing_inflow'
          : 'outflow';
    registerColumn(ev.columnKey, ev.columnLabel, colGroup, ev.entryCode);

    const tags = [...ev.tags];
    const checkActive = reserveCheckFrom ? ev.date >= reserveCheckFrom : false;
    if (runningCash.lt(reserveAmount)) {
      tags.push(checkActive ? 'reserve_breach' : 'pre_reserve_check');
    }
    if (runningCash.lt(0)) {
      tags.push('negative_balance');
      if (firstNegativeDate === null) {
        firstNegativeDate = ev.date;
        firstNegativeBalance = runningCash;
      }
    }

    globalSeq += 1;
    const cashEvent: CashEvent = {
      id: `${runId}-ev-${globalSeq}`,
      runId,
      ledgerId: ledger.id,
      scenarioId,
      date: ev.date,
      periodIndex,
      monthKey,
      sequence: globalSeq,
      entryId: ev.entryId,
      entryCode: ev.entryCode,
      title: ev.title,
      flowType: ev.flowType,
      columnKey: ev.columnKey,
      columnLabel: ev.columnLabel,
      amount: toExactStr(quantizedAmt),
      signedCashDelta: toExactStr(signedCashDelta),
      debtDelta: toExactStr(ev.debtDelta),
      balanceAfter: toExactStr(runningCash),
      debtAfter: toExactStr(runningDebt),
      confirmedStatus: ev.confirmedStatus,
      tags,
      notes: ev.notes,
    };
    allEvents.push(cashEvent);
    return cashEvent;
  };

  // ==================== Period 0: Pre-period (过渡期) ====================
  {
    const opening = runningCash;
    const preSpent = D(prePeriod.actualSpent);
    const prePending: PendingEvent[] = [];
    let preOrder = 0;

    if (preSpent.gt(0)) {
      prePending.push({
        date: prePeriodEndInclusive,
        priority: 50,
        order: ++preOrder,
        entryId: null,
        entryCode: 'pre_period',
        title: `过渡期花费（${prePeriodDays}天，${prePeriod.startDate.slice(5)}–${prePeriodEndInclusive.slice(5)}）`,
        flowType: 'outflow',
        columnKey: 'out_pre_period',
        columnLabel: '过渡期花费',
        amount: preSpent,
        debtDelta: new Decimal(0),
        confirmedStatus: prePeriod.confirmedStatus,
        tags: ['pre_period'],
        notes: prePeriod.notes,
      });
    }

    // Also process any dated active entries falling inside [prePeriod.startDate, prePeriod.endDate)
    const isInPrePeriod = (d: string | null | undefined): d is string =>
      Boolean(d && d >= prePeriod.startDate && d < prePeriod.endDate);

    for (const entry of activeEntries) {
      if (entry.kind === 'income') {
        const p = entry.payload as IncomePayload;
        if (
          p.frequency === 'once' &&
          isInPrePeriod(p.date) &&
          isWithinDateRange(p.date, entry.effectiveDate, entry.endDate)
        ) {
          const amount = D(p.amount);
          if (amount.gt(0)) {
            prePending.push({
              date: p.date,
              priority: 12,
              order: ++preOrder,
              entryId: entry.id,
              entryCode: entry.code,
              title: entry.name,
              flowType: 'own_inflow',
              columnKey: `in_${entry.code}`,
              columnLabel: entry.name,
              amount,
              debtDelta: new Decimal(0),
              confirmedStatus: entry.confirmedStatus,
              tags: ['income', p.subKind, 'pre_period'],
              notes: entry.notes,
            });
          }
        }
        if (p.scheduledWithdrawals && p.scheduledWithdrawals.length > 0) {
          for (const w of p.scheduledWithdrawals) {
            if (isInPrePeriod(w.date) && D(w.amount).gt(0)) {
              prePending.push({
                date: w.date,
                priority: 14,
                order: ++preOrder,
                entryId: entry.id,
                entryCode: entry.code,
                title: `${entry.name}（计划提取）`,
                flowType: 'own_inflow',
                columnKey: `in_${entry.code}`,
                columnLabel: entry.name,
                amount: D(w.amount),
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['income', p.subKind, 'pre_period'],
                notes: entry.notes,
              });
            }
          }
        }
      } else if (entry.kind === 'financing') {
        const p = entry.payload as FinancingPayload;
        const principal = D(p.principal);
        if (principal.gt(0) && isInPrePeriod(p.drawdownDate)) {
          prePending.push({
            date: p.drawdownDate,
            priority: 18,
            order: ++preOrder,
            entryId: entry.id,
            entryCode: entry.code,
            title: `${entry.name}提款`,
            flowType: 'financing_inflow',
            columnKey: `fin_${entry.code}`,
            columnLabel: `${entry.name}提款`,
            amount: principal,
            debtDelta: principal,
            confirmedStatus: entry.confirmedStatus,
            tags: ['financing', 'drawdown', 'pre_period'],
            notes: entry.notes,
          });
        }
      } else if (entry.kind === 'oneoff') {
        const p = entry.payload as OneoffPayload;
        const chunks =
          p.milestones && p.milestones.length > 0
            ? p.milestones.map((m, idx) => ({
                date: m.date,
                amount: scaleAmountByPriceGrowth(
                  D(m.amount),
                  ledger.startDate,
                  m.date,
                  p.priceGrowthAnnual,
                ),
                title: m.label ? `${entry.name}（${m.label}）` : `${entry.name}（第${idx + 1}笔）`,
              }))
            : p.date
              ? [
                  {
                    date: p.date,
                    amount: scaleAmountByPriceGrowth(
                      D(p.amount),
                      ledger.startDate,
                      p.date,
                      p.priceGrowthAnnual,
                    ),
                    title: entry.name,
                  },
                ]
              : [];

        for (const ch of chunks) {
          if (
            isInPrePeriod(ch.date) &&
            ch.amount.gt(0) &&
            isWithinDateRange(ch.date, entry.effectiveDate, entry.endDate)
          ) {
            if (p.canUseCreditCard && p.useCreditCard) {
              prePending.push({
                date: ch.date,
                priority: 22,
                order: ++preOrder,
                entryId: entry.id,
                entryCode: entry.code,
                title: `信用卡刷卡（${ch.title}）`,
                flowType: 'financing_inflow',
                columnKey: 'fin_cc_swipe',
                columnLabel: '信用卡刷卡',
                amount: ch.amount,
                debtDelta: ch.amount,
                confirmedStatus: entry.confirmedStatus,
                tags: ['financing', 'credit_card', 'pre_period'],
                notes: entry.notes,
              });
              prePending.push({
                date: ch.date,
                priority: 23,
                order: ++preOrder,
                entryId: entry.id,
                entryCode: entry.code,
                title: `${ch.title}（刷卡支出）`,
                flowType: 'outflow',
                columnKey: `out_${entry.code}`,
                columnLabel: entry.name,
                amount: ch.amount,
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['oneoff', 'credit_card', p.subKind, 'pre_period'],
                notes: entry.notes,
              });
              const matchedCard = p.creditCardId ? enabledCardsById.get(p.creditCardId) : undefined;
              let repayMonth: string;
              let repayDate: string;
              if (matchedCard) {
                const cycle = calcCardRepayCycle(ch.date, matchedCard.statementDay, matchedCard.repayDay);
                repayMonth = cycle.repayMonth < firstMonthKey ? firstMonthKey : cycle.repayMonth;
                repayDate =
                  cycle.repayMonth < firstMonthKey
                    ? makeMonthDate(firstMonthKey, matchedCard.repayDay)
                    : cycle.repayDate;
                recordCardSpend(matchedCard, repayMonth, repayDate, ch.amount);
              } else {
                repayMonth =
                  p.creditCardRepayMonth && p.creditCardRepayMonth >= firstMonthKey
                    ? p.creditCardRepayMonth
                    : firstMonthKey;
                repayDate = makeMonthDate(repayMonth, p.creditCardRepayDay ?? ledger.paydayDay);
              }
              scheduleDeferred(repayMonth, {
                date: repayDate,
                priority: 42,
                order: 0,
                entryId: entry.id,
                entryCode: entry.code,
                title: matchedCard
                  ? `还${matchedCard.name}（${ch.title}）`
                  : `还信用卡（${ch.title}）`,
                flowType: 'repayment',
                columnKey: 'out_cc_repay',
                columnLabel: '还信用卡',
                amount: ch.amount,
                debtDelta: ch.amount.neg(),
                confirmedStatus: entry.confirmedStatus,
                tags: ['repayment', 'credit_card_repay'],
                notes: `${ch.date} 刷卡消费于 ${repayDate} 偿还`,
              });
            } else {
              prePending.push({
                date: ch.date,
                priority: p.subKind === 'bill' ? 38 : 48,
                order: ++preOrder,
                entryId: entry.id,
                entryCode: entry.code,
                title: ch.title,
                flowType: 'outflow',
                columnKey: `out_${entry.code}`,
                columnLabel: entry.name,
                amount: ch.amount,
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['oneoff', p.subKind, 'pre_period'],
                notes: entry.notes,
              });
            }
          }
        }
      }
    }

    // Reconcile daily spending logs in pre-period against prePeriod.actualSpent (cash hits now; credit-card overspend shifts to next month!)
    const preDailyItems = (ledger.dailyExpenses ?? []).filter(
      (it) => it.date >= prePeriod.startDate && it.date < prePeriod.endDate && D(it.amount).gt(0),
    );
    if (preDailyItems.length > 0) {
      const preCashItems = preDailyItems.filter((it) => (it.payMethod ?? 'cash') !== 'credit_card');
      const preCardItems = preDailyItems.filter((it) => it.payMethod === 'credit_card');
      const preCashTotal = preCashItems.reduce((s, it) => s.plus(D(it.amount)), new Decimal(0));
      const preCardTotal = preCardItems.reduce((s, it) => s.plus(D(it.amount)), new Decimal(0));
      const preDailyTotal = preCashTotal.plus(preCardTotal);
      const preOverspend = preDailyTotal.minus(preSpent);
      if (preOverspend.gt(0)) {
        const preCashOver = Decimal.max(new Decimal(0), preCashTotal.minus(preSpent));
        const preCardOver = Decimal.max(new Decimal(0), preOverspend.minus(preCashOver));
        if (preCashOver.gt(0)) {
          const latestCashDate = (preCashItems.length > 0 ? preCashItems : preDailyItems).reduce(
            (maxD, it) => (it.date > maxD ? it.date : maxD),
            (preCashItems[0] ?? preDailyItems[0]).date,
          );
          prePending.push({
            date: latestCashDate,
            priority: 52,
            order: ++preOrder,
            entryId: null,
            entryCode: 'daily_overspend',
            title: `日常消费超支核销（已记 ¥${toMoney2(preDailyTotal)}）`,
            flowType: 'outflow',
            columnKey: 'out_daily_overspend',
            columnLabel: '日常消费超支',
            amount: preCashOver,
            debtDelta: new Decimal(0),
            confirmedStatus: 'confirmed',
            tags: ['daily_overspend', 'pre_period'],
            notes: `过渡期现金消费超出过渡预算 ¥${toMoney2(preCashOver)}`,
          });
        }
        if (preCardOver.gt(0)) {
          const latestCardDate = (preCardItems.length > 0 ? preCardItems : preDailyItems).reduce(
            (maxD, it) => (it.date > maxD ? it.date : maxD),
            (preCardItems[0] ?? preDailyItems[0]).date,
          );
          let repayMonth = addMonths(latestCardDate.slice(0, 7), 1);
          if (repayMonth < firstMonthKey) repayMonth = firstMonthKey;
          const repayDate = makeMonthDate(repayMonth, ledger.paydayDay);
          scheduleDeferred(repayMonth, {
            date: repayDate,
            priority: 44,
            order: 0,
            entryId: null,
            entryCode: 'daily_card_overspend_repay',
            title: `日常刷卡超支还款（过渡期）`,
            flowType: 'repayment',
            columnKey: 'out_daily_overspend',
            columnLabel: '日常消费核销',
            amount: preCardOver,
            debtDelta: new Decimal(0),
            confirmedStatus: 'confirmed',
            tags: ['daily_overspend', 'credit_card_repay'],
            notes: `过渡期日常刷卡共 ${preCardItems.length} 笔，超预算部分于 ${repayMonth} 还卡`,
          });
        }
      }
    }

    // Release any locked term deposits maturing inside pre-period
    for (const lt of lockedLiquidityTrackers) {
      if (
        !lt.released &&
        lt.item.maturityDate &&
        lt.item.maturityDate >= prePeriod.startDate &&
        lt.item.maturityDate < prePeriod.endDate
      ) {
        lt.released = true;
        if (lt.item.autoReleaseToCash && lt.realizable.gt(0)) {
          prePending.push({
            date: lt.item.maturityDate,
            priority: 15,
            order: ++preOrder,
            entryId: null,
            entryCode: `deposit_${lt.item.id}`,
            title: `${lt.item.name}（到期转活期）`,
            flowType: 'own_inflow',
            columnKey: 'in_deposit_maturity',
            columnLabel: '定期到期回流',
            amount: lt.realizable,
            debtDelta: new Decimal(0),
            confirmedStatus: 'confirmed',
            tags: ['income', 'deposit_maturity', 'pre_period'],
            notes: `定期资产到期解锁转入活期现金池`,
          });
        }
      }
    }

    prePending.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.order - b.order;
    });

    const periodEvents: CashEvent[] = [];
    let minIntraday = opening;
    let minIntradayDate = prePeriod.startDate;
    const preHasAnchor = Boolean(
      rollingAnchor &&
        !rollingAnchorApplied &&
        rollingAnchor.anchorDate >= prePeriod.startDate &&
        rollingAnchor.anchorDate <= prePeriodEndInclusive,
    );
    const applyAnchorNow = (pIdx: number, mKey: string, targetList: CashEvent[]) => {
      if (!rollingAnchor || rollingAnchorApplied) return;
      rollingAnchorApplied = true;
      const drift = D(rollingAnchor.actualCash).minus(runningCash);
      if (drift.abs().gte('0.01')) {
        const isPos = drift.gt(0);
        const ev = commitEvent(pIdx, mKey, {
          date: rollingAnchor.anchorDate,
          priority: 95,
          order: 9999,
          entryId: null,
          entryCode: 'rolling_anchor',
          title: `滚动推演现实校准（偏差 ${isPos ? '+' : '-'}¥${toMoney2(drift.abs())}）`,
          flowType: isPos ? 'own_inflow' : 'outflow',
          columnKey: isPos ? 'in_rolling_anchor' : 'out_rolling_anchor',
          columnLabel: '滚动校准',
          amount: drift.abs(),
          debtDelta: new Decimal(0),
          confirmedStatus: 'confirmed',
          tags: ['rolling_anchor'],
          notes: rollingAnchor.note || `${rollingAnchor.anchorDate} 核对实际余额 ¥${toMoney2(D(rollingAnchor.actualCash))}`,
        });
        targetList.push(ev);
        if (runningCash.lt(minIntraday)) {
          minIntraday = runningCash;
          minIntradayDate = ev.date;
        }
      }
    };

    for (const pev of prePending) {
      if (preHasAnchor && !rollingAnchorApplied && pev.date > rollingAnchor!.anchorDate) {
        applyAnchorNow(0, 'PRE', periodEvents);
      }
      const ev = commitEvent(0, 'PRE', pev);
      periodEvents.push(ev);
      if (runningCash.lt(minIntraday)) {
        minIntraday = runningCash;
        minIntradayDate = ev.date;
      }
    }
    if (preHasAnchor && !rollingAnchorApplied) {
      applyAnchorNow(0, 'PRE', periodEvents);
    }

    const inflowByColumn: Record<string, Decimal> = {};
    const outflowByColumn: Record<string, Decimal> = {};
    let ownInflowTotal = new Decimal(0);
    let financingInflowTotal = new Decimal(0);
    let totalOutflow = new Decimal(0);
    let hasAssumedEvents = false;

    for (const ev of periodEvents) {
      const amt = D(ev.amount);
      if (ev.confirmedStatus === 'assumed') hasAssumedEvents = true;
      if (ev.flowType === 'own_inflow') {
        ownInflowTotal = ownInflowTotal.plus(amt);
        inflowByColumn[ev.columnKey] = (inflowByColumn[ev.columnKey] ?? new Decimal(0)).plus(amt);
      } else if (ev.flowType === 'financing_inflow') {
        financingInflowTotal = financingInflowTotal.plus(amt);
        inflowByColumn[ev.columnKey] = (inflowByColumn[ev.columnKey] ?? new Decimal(0)).plus(amt);
      } else {
        totalOutflow = totalOutflow.plus(amt);
        outflowByColumn[ev.columnKey] = (outflowByColumn[ev.columnKey] ?? new Decimal(0)).plus(amt);
      }
    }

    const closing = runningCash;
    const totalInflow = ownInflowTotal.plus(financingInflowTotal);
    const expectedClosing = opening.plus(totalInflow).minus(totalOutflow);
    const diff = closing.minus(expectedClosing);
    const reserveCheckActive = reserveCheckFrom ? prePeriodEndInclusive >= reserveCheckFrom : false;
    const belowReserve = closing.lt(reserveAmount);

    monthlyViews.push({
      periodIndex: 0,
      monthKey: 'PRE',
      label: `过渡期 (${prePeriod.startDate.slice(5)}–${prePeriodEndInclusive.slice(5)})`,
      startDate: prePeriod.startDate,
      endDate: prePeriodEndInclusive,
      openingBalance: toExactStr(opening),
      inflowByColumn: Object.fromEntries(
        Object.entries(inflowByColumn).map(([k, v]) => [k, toExactStr(v)]),
      ),
      ownInflowTotal: toExactStr(ownInflowTotal),
      financingInflowTotal: toExactStr(financingInflowTotal),
      totalInflow: toExactStr(totalInflow),
      outflowByColumn: Object.fromEntries(
        Object.entries(outflowByColumn).map(([k, v]) => [k, toExactStr(v)]),
      ),
      totalOutflow: toExactStr(totalOutflow),
      netCashflow: toExactStr(totalInflow.minus(totalOutflow)),
      ownNetCashflow: toExactStr(ownInflowTotal.minus(totalOutflow)),
      closingBalance: toExactStr(closing),
      reserveAmount: toExactStr(reserveAmount),
      reserveCheckActive,
      belowReserve,
      reserveViolation: belowReserve && reserveCheckActive,
      availableBuffer: toExactStr(closing.minus(reserveAmount)),
      endingFinancingDebt: toExactStr(runningDebt),
      ...(() => {
        const inv = getInvestmentTotals();
        const fixedAssetsVal = getFixedAssetsTotal();
        const lockedVal = getLockedLiquidityTotal();
        const hfVal = autoHfActive ? autoHfBalance : new Decimal(0);
        const liabPrincipal = getLiabilityPrincipalTotal();
        const totalAssets = closing
          .plus(inv.balance)
          .plus(fixedAssetsVal)
          .plus(hfVal)
          .plus(lockedVal);
        return {
          endingInvestmentPrincipal: toExactStr(inv.principal),
          endingInvestmentBalance: toExactStr(inv.balance),
          endingPensionBalance: toExactStr(inv.pensionBalance),
          endingProvidentFundBalance: toExactStr(inv.providentBalance),
          endingInvestmentGain: toExactStr(inv.gain),
          ...(fixedAssetsVal.gt(0) ? { endingFixedAssetsValue: toExactStr(fixedAssetsVal) } : {}),
          ...(hfVal.gt(0) ? { endingHousingFundBalance: toExactStr(hfVal) } : {}),
          ...(lockedVal.gt(0) ? { endingLockedLiquidityValue: toExactStr(lockedVal) } : {}),
          ...(liabPrincipal.gt(0) ? { endingLiabilityPrincipal: toExactStr(liabPrincipal) } : {}),
          endingTotalAssets: toExactStr(totalAssets),
          endingNetWorth: toExactStr(totalAssets.minus(runningDebt).minus(liabPrincipal)),
        };
      })(),
      monthlyRigidOutflow: '0',
      hasAssumedEvents,
      minIntradayBalance: toExactStr(minIntraday),
      minIntradayDate,
      identityPassed: diff.abs().lte(new Decimal('0.000001')),
      identityDiff: toExactStr(diff),
    });
  }

  // ==================== Periods 1..N (Monthly Execution) ====================
  for (let periodIndex = 1; periodIndex <= horizonMonths; periodIndex++) {
    const monthKey = addMonths(firstMonthKey, periodIndex - 1);
    const monthStart = periodIndex === 1 ? prePeriod.endDate : `${monthKey}-01`;
    const monthEnd = endOfMonthDate(monthKey);
    const opening = runningCash;

    const pending: PendingEvent[] = [];
    const pendingPercentInvestments: Array<{
      entry: Entry;
      payload: InvestmentPayload;
      tracker: InvestmentTracker;
      pct: Decimal;
      mode: 'surplus_pct' | 'excess_cash_pct';
    }> = [];
    let orderCounter = 0;
    let monthCardSwipeTotal = new Decimal(0);
    const rigidItems = new Map<string, { code: string; name: string; amount: Decimal }>();
    monthlyRigidMap.set(periodIndex, rigidItems);

    // 1. Add deferred repayments scheduled into this month (CC swipe repay, cash advance repay/interest)
    const deferred = deferredByMonth.get(monthKey);
    if (deferred) {
      for (const dev of deferred) {
        pending.push({ ...dev, order: ++orderCounter });
      }
    }

    // 2. Generate events from active entries for this month
    const monthOfYear = Number(monthKey.slice(5, 7));
    for (const entry of activeEntries) {
      if (entry.kind === 'income') {
        const p = entry.payload as IncomePayload;
        if (p.frequency !== 'once') {
          const overrideVal = p.monthlyOverrides?.[monthKey];
          const unifiedStages = precomputedIncomeStages.get(entry.id) ?? [];
          let curr = runningIncomeMap.get(entry.id) ?? D(p.amount);
          if (unifiedStages.length > 0) {
            curr = stepAmountForPeriod(curr, D(p.amount), unifiedStages, periodIndex);
            runningIncomeMap.set(entry.id, curr);
          } else {
            curr = D(p.amount);
          }
          const withinBounds =
            (!p.startMonth || monthKey >= p.startMonth) &&
            (!p.endMonth || monthKey <= p.endMonth);
          const anchor = p.payMonth ?? (p.frequency === 'yearly' ? 12 : p.frequency === 'quarterly' ? 3 : 1);
          const cadenceOk = doesCadenceMatchMonth(p.frequency, monthOfYear, anchor);
          const amount = overrideVal !== undefined ? D(overrideVal) : curr;
          const date = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
          if (
            withinBounds &&
            cadenceOk &&
            amount.gt(0) &&
            isWithinDateRange(date, entry.effectiveDate, entry.endDate)
          ) {
            pending.push({
              date,
              priority: 10,
              order: ++orderCounter,
              entryId: entry.id,
              entryCode: entry.code,
              title: entry.name,
              flowType: 'own_inflow',
              columnKey: `in_${entry.code}`,
              columnLabel: entry.name,
              amount,
              debtDelta: new Decimal(0),
              confirmedStatus: entry.confirmedStatus,
              tags: p.subKind === 'salary' ? ['payday', 'income'] : ['income', p.subKind],
              notes: entry.notes,
            });
          }
        } else if (p.frequency === 'once' && p.date) {
          if (toMonthKey(p.date) === monthKey && isWithinDateRange(p.date, entry.effectiveDate, entry.endDate)) {
            const amount = D(p.amount);
            if (amount.gt(0)) {
              pending.push({
                date: p.date,
                priority: 12,
                order: ++orderCounter,
                entryId: entry.id,
                entryCode: entry.code,
                title: entry.name,
                flowType: 'own_inflow',
                columnKey: `in_${entry.code}`,
                columnLabel: entry.name,
                amount,
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['income', p.subKind],
                notes: entry.notes,
              });
            }
          }
        }
        // Optional explicit withdrawal schedule (e.g. future housing fund withdrawals)
        if (p.scheduledWithdrawals && p.scheduledWithdrawals.length > 0) {
          for (const w of p.scheduledWithdrawals) {
            if (toMonthKey(w.date) === monthKey && D(w.amount).gt(0)) {
              pending.push({
                date: w.date,
                priority: 14,
                order: ++orderCounter,
                entryId: entry.id,
                entryCode: entry.code,
                title: `${entry.name}（计划提取）`,
                flowType: 'own_inflow',
                columnKey: `in_${entry.code}`,
                columnLabel: entry.name,
                amount: D(w.amount),
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['income', p.subKind],
                notes: entry.notes,
              });
            }
          }
        }
      } else if (entry.kind === 'financing') {
        const p = entry.payload as FinancingPayload;
        const principal = D(p.principal);
        const periods = p.periods ?? 0;
        const fState = financingStateMap.get(entry.id);
        if (principal.gt(0) && fState) {
          // Drawdown event
          if (p.drawdownDate && toMonthKey(p.drawdownDate) === monthKey) {
            pending.push({
              date: p.drawdownDate,
              priority: 18,
              order: ++orderCounter,
              entryId: entry.id,
              entryCode: entry.code,
              title: `${entry.name}提款`,
              flowType: 'financing_inflow',
              columnKey: `fin_${entry.code}`,
              columnLabel: `${entry.name}提款`,
              amount: principal,
              debtDelta: principal,
              confirmedStatus: entry.confirmedStatus,
              tags: ['financing', 'drawdown'],
              notes: entry.notes,
            });
          }

          // Planned early settlement in this month (pays off remaining principal + penalty and stops subsequent payments)
          if (
            !fState.settled &&
            p.plannedSettlementMonth &&
            p.plannedSettlementMonth === monthKey &&
            fState.principalRemaining.gt(0)
          ) {
            const penaltyRate = D(p.earlySettlement?.penaltyRate ?? '0');
            const penalty = fState.principalRemaining.mul(penaltyRate);
            const payoff = fState.principalRemaining.plus(penalty);
            const sDate = makeMonthDate(monthKey, p.paymentDayOfMonth ?? 5);
            pending.push({
              date: sDate,
              priority: 44,
              order: ++orderCounter,
              entryId: entry.id,
              entryCode: entry.code,
              title: `${entry.name}（提前结清）`,
              flowType: 'repayment',
              columnKey: `out_${entry.code}`,
              columnLabel: `${entry.name}月供`,
              amount: payoff,
              debtDelta: fState.principalRemaining.neg(),
              confirmedStatus: entry.confirmedStatus,
              tags: ['repayment', 'loan_settlement'],
              notes: penalty.gt(0)
                ? `提前结清本金 ${toMoney2(fState.principalRemaining)} + 违约金 ${toMoney2(penalty)}`
                : `提前结清剩余本金 ${toMoney2(fState.principalRemaining)}`,
            });
            fState.actualInterest = fState.actualInterest.plus(penalty);
            fState.principalRemaining = new Decimal(0);
            fState.settled = true;
            fState.settledPeriod = periodIndex;
            fState.settledMonth = monthKey;
            fState.settledDate = sDate;
            fState.settledPayoff = payoff;
          } else if (!fState.settled && periods > 0 && p.firstPaymentMonth) {
            // Mandatory paired monthly repayment event
            const k = monthDiff(p.firstPaymentMonth, monthKey) + 1;
            if (k >= 1 && k <= periods && fState.principalRemaining.gt(0)) {
              const { payment: monthlyPay, principalPart, interestPart } =
                computeFinancingPeriodPayment(
                  p,
                  k,
                  periods,
                  principal,
                  fState.principalRemaining,
                );
              const date = makeMonthDate(monthKey, p.paymentDayOfMonth ?? 5);
              if (monthlyPay.gt(0)) {
                fState.principalRemaining = Decimal.max(
                  0,
                  fState.principalRemaining.minus(principalPart),
                );
                fState.actualInterest = fState.actualInterest.plus(interestPart);
                pending.push({
                  date,
                  priority: 45,
                  order: ++orderCounter,
                  entryId: entry.id,
                  entryCode: entry.code,
                  title: `${entry.name}月供（第 ${k}/${periods} 期）`,
                  flowType: 'repayment',
                  columnKey: `out_${entry.code}`,
                  columnLabel: `${entry.name}月供`,
                  amount: monthlyPay,
                  debtDelta: principalPart.neg(),
                  confirmedStatus: entry.confirmedStatus,
                  tags: ['repayment', 'loan_payment'],
                  notes: entry.notes,
                  isRigid: true,
                });
                rigidItems.set(entry.code, {
                  code: entry.code,
                  name: `${entry.name}月供`,
                  amount: monthlyPay,
                });
              }
            }
          }
        }
      } else if (entry.kind === 'liability') {
        const p = entry.payload as LiabilityPayload;
        const lState = liabilityStateMap.get(entry.id);
        const origPeriods = p.remainingPeriods ?? 0;
        if (lState && origPeriods > 0 && p.startMonth) {
          const k = monthDiff(p.startMonth, monthKey) + 1;

          // Pro Mortgage exact amortization branch (when principalBalance is configured)
          if (lState.proPrincipal !== null) {
            const method = p.repaymentMethod ?? 'equal_installment';
            // Resolve active APR for period k (honoring LPR rateStages if set)
            let aprPct = D(p.annualRatePct || '0');
            if (p.rateStages && p.rateStages.length > 0 && k >= 1) {
              for (let i = p.rateStages.length - 1; i >= 0; i--) {
                const st = p.rateStages[i];
                if (k >= st.fromMonth && (st.toMonth === null || k <= st.toMonth)) {
                  const rv = D(st.rate || '0');
                  aprPct = st.period === 'monthly' ? rv.mul(12) : rv;
                  break;
                }
              }
            }
            const r = Decimal.max(0, aprPct).div(100).div(12);

            // Execute planned lump-sum principal prepayments (shorten_term vs reduce_payment)
            if (p.prepayments && p.prepayments.length > 0 && lState.remainingPeriods > 0 && lState.proPrincipal.gt('0.01')) {
              const monthPreps = p.prepayments.filter((pr) => pr.month === monthKey && D(pr.amount).gt(0));
              for (const prep of monthPreps) {
                const actualPrep = Decimal.min(D(prep.amount), lState.proPrincipal);
                if (actualPrep.gt(0)) {
                  // Snapshot current PMT before prepayment for shorten_term solving
                  const prevPmt = (() => {
                    if (method === 'equal_principal') {
                      return lState.proPrincipal!.div(Math.max(1, lState.remainingPeriods));
                    }
                    if (r.lte(0)) return lState.proPrincipal!.div(Math.max(1, lState.remainingPeriods));
                    const pow = new Decimal(1).plus(r).pow(lState.remainingPeriods);
                    return lState.proPrincipal!.mul(r).mul(pow).div(pow.minus(1));
                  })();

                  const prepDate = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
                  pending.push({
                    date: prepDate,
                    priority: 29,
                    order: ++orderCounter,
                    entryId: entry.id,
                    entryCode: entry.code,
                    title: `${entry.name}（提前还本${prep.label ? `·${prep.label}` : ''}）`,
                    flowType: 'repayment',
                    columnKey: `out_${entry.code}`,
                    columnLabel: entry.name,
                    amount: actualPrep,
                    debtDelta: new Decimal(0),
                    confirmedStatus: entry.confirmedStatus,
                    tags: ['installment', 'prepayment'],
                    notes: prep.mode === 'reduce_payment' ? '提前还本降月供' : '提前还本缩期数',
                  });

                  lState.proPrincipal = Decimal.max(0, lState.proPrincipal.minus(actualPrep));
                  if (lState.proPrincipal.lte('0.01')) {
                    lState.proPrincipal = new Decimal(0);
                    lState.remainingPeriods = 0;
                  } else if (prep.mode === 'shorten_term') {
                    if (method === 'equal_principal' || r.lte(0)) {
                      lState.remainingPeriods = Math.max(
                        1,
                        Math.min(
                          lState.remainingPeriods,
                          Math.ceil(lState.proPrincipal.div(Decimal.max('0.01', prevPmt)).toNumber()),
                        ),
                      );
                    } else {
                      const ratio = lState.proPrincipal.mul(r).div(prevPmt).toNumber();
                      if (ratio < 0.999999) {
                        const solvedN = Math.ceil(-Math.log(1 - ratio) / Math.log(1 + r.toNumber()));
                        lState.remainingPeriods = Math.max(1, Math.min(lState.remainingPeriods, solvedN));
                      }
                    }
                  }
                }
              }
            }

            // Regular pro mortgage payment
            if (k >= 1 && lState.remainingPeriods > 0 && lState.proPrincipal.gt('0.01')) {
              const date = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
              if (isWithinDateRange(date, entry.effectiveDate, entry.endDate)) {
                let pPart: Decimal;
                let interest: Decimal;
                if (method === 'equal_principal') {
                  pPart =
                    lState.remainingPeriods === 1
                      ? lState.proPrincipal
                      : lState.proPrincipal.div(lState.remainingPeriods);
                  interest = lState.proPrincipal.mul(r);
                } else if (r.lte(0)) {
                  pPart =
                    lState.remainingPeriods === 1
                      ? lState.proPrincipal
                      : lState.proPrincipal.div(lState.remainingPeriods);
                  interest = new Decimal(0);
                } else {
                  const pow = new Decimal(1).plus(r).pow(lState.remainingPeriods);
                  const pmt = lState.proPrincipal.mul(r).mul(pow).div(pow.minus(1));
                  interest = lState.proPrincipal.mul(r);
                  pPart =
                    lState.remainingPeriods === 1
                      ? lState.proPrincipal
                      : Decimal.min(lState.proPrincipal, Decimal.max(0, pmt.minus(interest)));
                }
                const totalPmt = pPart.plus(interest);
                lState.proPrincipal = Decimal.max(0, lState.proPrincipal.minus(pPart));
                lState.paidPeriods += 1;
                lState.remainingPeriods = Math.max(0, lState.remainingPeriods - 1);
                lState.lastPaidPeriod = periodIndex;
                lState.currentMonthly = totalPmt;

                // Optional monthly housing-fund auto-offset (reduces out-of-pocket cash portion!)
                const rawOffset = D(p.housingFundOffsetMonthly || '0');
                let appliedOffset = Decimal.min(totalPmt, Decimal.max(0, rawOffset));
                if (appliedOffset.gt(0) && autoHfActive) {
                  appliedOffset = Decimal.min(appliedOffset, autoHfBalance);
                  autoHfBalance = Decimal.max(0, autoHfBalance.minus(appliedOffset));
                }
                const cashPay = Decimal.max(0, totalPmt.minus(appliedOffset));
                const totalDisplayPeriods = lState.paidPeriods + lState.remainingPeriods;
                if (cashPay.gt(0)) {
                  pending.push({
                    date,
                    priority: 30,
                    order: ++orderCounter,
                    entryId: entry.id,
                    entryCode: entry.code,
                    title: `${entry.name}（第 ${lState.paidPeriods}/${totalDisplayPeriods} 期）`,
                    flowType: 'outflow',
                    columnKey: `out_${entry.code}`,
                    columnLabel: entry.name,
                    amount: cashPay,
                    debtDelta: new Decimal(0),
                    confirmedStatus: entry.confirmedStatus,
                    tags: ['installment', 'bill', 'mortgage'],
                    notes: appliedOffset.gt(0)
                      ? `本金 ¥${toMoney2(pPart)} + 利息 ¥${toMoney2(interest)} − 公积金冲抵 ¥${toMoney2(appliedOffset)}`
                      : `本金 ¥${toMoney2(pPart)} + 利息 ¥${toMoney2(interest)}（余本 ¥${toMoney2(lState.proPrincipal)}）`,
                    isRigid: true,
                  });
                  rigidItems.set(entry.code, {
                    code: entry.code,
                    name: entry.name,
                    amount: cashPay,
                  });
                }
              }
            }
          } else {
            // Standard fixed-monthly installment path (100% preserved legacy behavior)
            const payStages = p.paymentStages ?? [];
            if (payStages.length > 0 && k >= 1) {
              lState.currentMonthly = stepAmountForPeriod(
                lState.currentMonthly,
                D(p.monthly),
                payStages,
                k,
              );
            }

            // Execute any planned prepayment scheduled for this month
            if (p.prepayments && p.prepayments.length > 0 && lState.remainingPeriods > 0) {
              const monthPreps = p.prepayments.filter((pr) => pr.month === monthKey && D(pr.amount).gt(0));
              for (const prep of monthPreps) {
                const remTotal =
                  lState.remainingTotal !== null
                    ? lState.remainingTotal
                    : lState.currentMonthly.mul(lState.remainingPeriods);
                const actualPrep = Decimal.min(D(prep.amount), remTotal);
                if (actualPrep.gt(0)) {
                  const prepDate = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
                  pending.push({
                    date: prepDate,
                    priority: 29,
                    order: ++orderCounter,
                    entryId: entry.id,
                    entryCode: entry.code,
                    title: `${entry.name}（提前还本${prep.label ? `·${prep.label}` : ''}）`,
                    flowType: 'repayment',
                    columnKey: `out_${entry.code}`,
                    columnLabel: entry.name,
                    amount: actualPrep,
                    debtDelta: new Decimal(0),
                    confirmedStatus: entry.confirmedStatus,
                    tags: ['installment', 'prepayment'],
                    notes:
                      prep.mode === 'reduce_payment'
                        ? '提前还本降月供'
                        : '提前还本缩期数',
                  });
                  const newRemTotal = Decimal.max(0, remTotal.minus(actualPrep));
                  lState.remainingTotal = newRemTotal;
                  if (newRemTotal.lte(new Decimal('0.01'))) {
                    lState.remainingPeriods = 0;
                    lState.currentMonthly = new Decimal(0);
                  } else if (prep.mode === 'reduce_payment') {
                    lState.currentMonthly = newRemTotal.div(lState.remainingPeriods);
                  } else if (lState.currentMonthly.gt(0)) {
                    lState.remainingPeriods = Math.ceil(
                      newRemTotal.div(lState.currentMonthly).toNumber(),
                    );
                  }
                }
              }
            }

            // Regular installment payment if still active
            if (k >= 1 && lState.remainingPeriods > 0 && lState.currentMonthly.gt(0)) {
              const date = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
              if (isWithinDateRange(date, entry.effectiveDate, entry.endDate)) {
                let payAmt = lState.currentMonthly;
                if (lState.remainingTotal !== null && payAmt.gt(lState.remainingTotal)) {
                  payAmt = lState.remainingTotal;
                }
                if (payAmt.gt(0)) {
                  lState.paidPeriods += 1;
                  lState.remainingPeriods = Math.max(0, lState.remainingPeriods - 1);
                  lState.lastPaidPeriod = periodIndex;
                  if (lState.remainingTotal !== null) {
                    lState.remainingTotal = Decimal.max(0, lState.remainingTotal.minus(payAmt));
                  }
                  const totalDisplayPeriods = lState.paidPeriods + lState.remainingPeriods;
                  pending.push({
                    date,
                    priority: 30,
                    order: ++orderCounter,
                    entryId: entry.id,
                    entryCode: entry.code,
                    title: `${entry.name}（第 ${lState.paidPeriods}/${totalDisplayPeriods} 期）`,
                    flowType: 'outflow',
                    columnKey: `out_${entry.code}`,
                    columnLabel: entry.name,
                    amount: payAmt,
                    debtDelta: new Decimal(0),
                    confirmedStatus: entry.confirmedStatus,
                    tags: ['installment', 'bill'],
                    notes: entry.notes,
                    isRigid: true,
                  });
                  rigidItems.set(entry.code, {
                    code: entry.code,
                    name: entry.name,
                    amount: payAmt,
                  });
                }
              }
            }
          }
        }
      } else if (entry.kind === 'recurring') {
        const p = entry.payload as RecurringPayload;
        const unifiedStages = precomputedRecurringStages.get(entry.id) ?? [];
        let amount: Decimal;
        if (unifiedStages.length > 0) {
          let curr = runningRecurringMap.get(entry.id) ?? getEffectiveRecurringAmount(p);
          curr = stepAmountForPeriod(curr, getEffectiveRecurringAmount(p), unifiedStages, periodIndex);
          runningRecurringMap.set(entry.id, curr);
          amount = curr;
        } else {
          amount = getEffectiveRecurringAmount(p);
        }
        const withinBounds =
          (!p.startMonth || monthKey >= p.startMonth) &&
          (!p.endMonth || monthKey <= p.endMonth);
        const freq = p.frequency ?? 'monthly';
        const anchor = p.chargeMonth ?? 1;
        const cadenceOk = doesCadenceMatchMonth(freq, monthOfYear, anchor);
        const date = makeMonthDate(monthKey, p.dayOfMonth ?? 5);
        if (
          withinBounds &&
          cadenceOk &&
          amount.gt(0) &&
          isWithinDateRange(date, entry.effectiveDate, entry.endDate)
        ) {
          const isBillDay = p.subKind === 'rent' || (p.dayOfMonth ?? 5) <= ledger.paydayDay;
          pending.push({
            date,
            priority: p.subKind === 'rent' ? 35 : 65,
            order: ++orderCounter,
            entryId: entry.id,
            entryCode: entry.code,
            title:
              p.subKind === 'living' && p.tierMode
                ? `${entry.name}（${p.tierMode === 'high' ? '高口径' : '低口径'}）`
                : entry.name,
            flowType: 'outflow',
            columnKey: `out_${entry.code}`,
            columnLabel: entry.name,
            amount,
            debtDelta: new Decimal(0),
            confirmedStatus: entry.confirmedStatus,
            tags: isBillDay ? [p.subKind, 'bill'] : [p.subKind],
            notes: entry.notes,
            isRigid: freq === 'monthly',
            triggersCashAdvanceCheck: p.subKind === 'living' || (p.dayOfMonth ?? 5) > ledger.paydayDay,
          });
          if (freq === 'monthly') {
            rigidItems.set(entry.code, {
              code: entry.code,
              name: entry.name,
              amount,
            });
          }
        }
      } else if (entry.kind === 'oneoff') {
        const p = entry.payload as OneoffPayload;
        const chunks =
          p.milestones && p.milestones.length > 0
            ? p.milestones.map((m, idx) => ({
                date: m.date,
                amount: scaleAmountByPriceGrowth(
                  D(m.amount),
                  ledger.startDate,
                  m.date,
                  p.priceGrowthAnnual,
                ),
                title: m.label ? `${entry.name}（${m.label}）` : `${entry.name}（第${idx + 1}笔）`,
              }))
            : p.date
              ? [
                  {
                    date: p.date,
                    amount: scaleAmountByPriceGrowth(
                      D(p.amount),
                      ledger.startDate,
                      p.date,
                      p.priceGrowthAnnual,
                    ),
                    title: entry.name,
                  },
                ]
              : [];

        for (const ch of chunks) {
          if (
            ch.date &&
            toMonthKey(ch.date) === monthKey &&
            ch.amount.gt(0) &&
            isWithinDateRange(ch.date, entry.effectiveDate, entry.endDate)
          ) {
            if (p.canUseCreditCard && p.useCreditCard) {
              monthCardSwipeTotal = monthCardSwipeTotal.plus(ch.amount);
              pending.push({
                date: ch.date,
                priority: 22,
                order: ++orderCounter,
                entryId: entry.id,
                entryCode: entry.code,
                title: `信用卡刷卡（${ch.title}）`,
                flowType: 'financing_inflow',
                columnKey: 'fin_cc_swipe',
                columnLabel: '信用卡刷卡',
                amount: ch.amount,
                debtDelta: ch.amount,
                confirmedStatus: entry.confirmedStatus,
                tags: ['financing', 'credit_card'],
                notes: entry.notes,
              });
              pending.push({
                date: ch.date,
                priority: 23,
                order: ++orderCounter,
                entryId: entry.id,
                entryCode: entry.code,
                title: `${ch.title}（刷卡支出）`,
                flowType: 'outflow',
                columnKey: `out_${entry.code}`,
                columnLabel: entry.name,
                amount: ch.amount,
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['oneoff', 'credit_card', p.subKind],
                notes: entry.notes,
              });
              const matchedCard = p.creditCardId ? enabledCardsById.get(p.creditCardId) : undefined;
              let repayMonth: string;
              let repayDate: string;
              if (matchedCard) {
                const cycle = calcCardRepayCycle(ch.date, matchedCard.statementDay, matchedCard.repayDay);
                repayMonth = cycle.repayMonth;
                repayDate = cycle.repayDate;
                recordCardSpend(matchedCard, repayMonth, repayDate, ch.amount);
              } else {
                const rawRepayMonth = p.creditCardRepayMonth || addMonths(monthKey, 2);
                repayMonth = rawRepayMonth < monthKey ? addMonths(monthKey, 1) : rawRepayMonth;
                repayDate = makeMonthDate(repayMonth, p.creditCardRepayDay ?? 5);
              }
              scheduleDeferred(repayMonth, {
                date: repayDate,
                priority: 42,
                order: 0,
                entryId: entry.id,
                entryCode: entry.code,
                title: matchedCard
                  ? `还${matchedCard.name}（${ch.title}）`
                  : `还信用卡（${ch.title}）`,
                flowType: 'repayment',
                columnKey: 'out_cc_repay',
                columnLabel: '还信用卡',
                amount: ch.amount,
                debtDelta: ch.amount.neg(),
                confirmedStatus: entry.confirmedStatus,
                tags: ['repayment', 'credit_card_repay'],
                notes: `${ch.date} 刷卡消费于 ${repayDate} 偿还`,
              });
            } else {
              pending.push({
                date: ch.date,
                priority: p.subKind === 'bill' ? 38 : 50,
                order: ++orderCounter,
                entryId: entry.id,
                entryCode: entry.code,
                title: ch.title,
                flowType: 'outflow',
                columnKey: `out_${entry.code}`,
                columnLabel: entry.name,
                amount: ch.amount,
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags:
                  p.subKind === 'bill'
                    ? ['oneoff', 'bill']
                    : p.subKind === 'red_envelope'
                      ? ['oneoff', 'red_envelope', 'major_expense']
                      : ['oneoff', p.subKind],
                notes: entry.notes,
              });
            }
          }
        }
      } else if (entry.kind === 'investment') {
        const p = entry.payload as InvestmentPayload;
        const tr = investmentTrackerById.get(entry.id);
        if (tr) {
          // 1. Compound prior portfolio balance for this month
          const periodMonthlyRate =
            p.returnStages && p.returnStages.length > 0
              ? resolveStageMonthlyRate(p.returnStages, periodIndex)
              : tr.monthlyRate;
          tr.balance = tr.balance.mul(new Decimal(1).plus(periodMonthlyRate));
          if (tr.balance.lt(0)) tr.balance = new Decimal(0);

          // 1b. Apply any investment one-off events scheduled in this month (shock / redeem / topup)
          if (p.oneoffEvents && p.oneoffEvents.length > 0) {
            const monthInvEvents = p.oneoffEvents.filter((oe) => oe.month === monthKey);
            for (const oe of monthInvEvents) {
              const evDate = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
              if (oe.kind === 'shock' && isNonEmptyDecimal(oe.shockPct)) {
                const shockFactor = new Decimal(1).plus(D(oe.shockPct).div(100));
                tr.balance = Decimal.max(0, tr.balance.mul(shockFactor));
              } else if (oe.kind === 'redeem' && isNonEmptyDecimal(oe.amount) && tr.balance.gt(0)) {
                const redeemAmt = Decimal.min(D(oe.amount), tr.balance);
                if (redeemAmt.gt(0)) {
                  tr.balance = tr.balance.minus(redeemAmt);
                  tr.totalWithdrawn = tr.totalWithdrawn.plus(redeemAmt);
                  pending.push({
                    date: evDate,
                    priority: 17,
                    order: ++orderCounter,
                    entryId: entry.id,
                    entryCode: entry.code,
                    title: `${entry.name}（${oe.label || '部分赎回'}）`,
                    flowType: 'own_inflow',
                    columnKey: `in_inv_${entry.code}`,
                    columnLabel: `${entry.name}提取`,
                    amount: redeemAmt,
                    debtDelta: new Decimal(0),
                    confirmedStatus: entry.confirmedStatus,
                    tags: ['income', 'investment_redeem'],
                    notes: oe.label || entry.notes,
                  });
                }
              } else if (oe.kind === 'topup' && isNonEmptyDecimal(oe.amount) && D(oe.amount).gt(0)) {
                pending.push({
                  date: evDate,
                  priority: 54,
                  order: ++orderCounter,
                  entryId: entry.id,
                  entryCode: entry.code,
                  title: `${entry.name}（${oe.label || '单次加仓'}）`,
                  flowType: 'outflow',
                  columnKey: `out_${entry.code}`,
                  columnLabel: entry.name,
                  amount: D(oe.amount),
                  debtDelta: new Decimal(0),
                  confirmedStatus: entry.confirmedStatus,
                  tags: ['investment', 'investment_topup'],
                  notes: oe.label || entry.notes,
                });
              }
            }
          }

          // Step contribution amount via contributionStages (supports fixed tiers, 0 pause, % growth)
          const contribStages = p.contributionStages ?? [];
          let periodContribAmt = runningInvContribMap.get(entry.id) ?? D(p.amount);
          if (contribStages.length > 0) {
            periodContribAmt = stepAmountForPeriod(
              periodContribAmt,
              D(p.amount),
              contribStages,
              periodIndex,
            );
            runningInvContribMap.set(entry.id, periodContribAmt);
          } else {
            periodContribAmt = D(p.amount);
          }

          const inWithdrawalPhase = Boolean(
            p.withdrawalMode &&
              p.withdrawalMode !== 'none' &&
              p.withdrawalStartMonth &&
              monthKey >= p.withdrawalStartMonth,
          );

          // 2. If in withdrawal phase, feed investment drawdown back into cash as own_inflow
          if (inWithdrawalPhase && tr.balance.gt(0)) {
            const desired =
              p.withdrawalMode === 'annual_pct'
                ? tr.balance.mul(D(p.withdrawalRateAnnual).div(100)).div(12)
                : D(p.withdrawalAmount);
            const actualWithdraw = desired.gt(tr.balance) ? tr.balance : desired;
            if (actualWithdraw.gt(0)) {
              tr.balance = tr.balance.minus(actualWithdraw);
              tr.totalWithdrawn = tr.totalWithdrawn.plus(actualWithdraw);
              const wDate = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
              pending.push({
                date: wDate,
                priority: 16,
                order: ++orderCounter,
                entryId: entry.id,
                entryCode: entry.code,
                title: `${entry.name}（投资提取回流）`,
                flowType: 'own_inflow',
                columnKey: `in_inv_${entry.code}`,
                columnLabel: `${entry.name}提取`,
                amount: actualWithdraw,
                debtDelta: new Decimal(0),
                confirmedStatus: entry.confirmedStatus,
                tags: ['income', 'investment_withdrawal'],
                notes: entry.notes,
              });
            }
          }

          // 3. Schedule DCA contribution (skipped automatically once withdrawal phase begins)
          if (!inWithdrawalPhase) {
            const contribMode = p.contributionMode ?? 'fixed';
            const withinStart = !p.startMonth || monthKey >= p.startMonth;
            const withinEnd = !p.endMonth || monthKey <= p.endMonth;
            const cadenceMatches =
              p.frequency === 'monthly' || monthOfYear === (p.investMonth ?? 1);

            if (contribMode === 'surplus_pct' || contribMode === 'excess_cash_pct') {
              const pausedByStage = contribStages.some(
                (st) =>
                  st.mode === 'fixed' &&
                  D(st.amount ?? '0').lte(0) &&
                  periodIndex >= st.fromMonth &&
                  (st.toMonth === null || periodIndex <= st.toMonth),
              );
              const rawPct = D(p.surplusPct ?? '0');
              const clampedPct = Decimal.min(new Decimal(100), Decimal.max(new Decimal(0), rawPct));
              if (
                !pausedByStage &&
                clampedPct.gt(0) &&
                withinStart &&
                withinEnd &&
                cadenceMatches &&
                isWithinDateRange(monthEnd, entry.effectiveDate, entry.endDate)
              ) {
                pendingPercentInvestments.push({
                  entry,
                  payload: p,
                  tracker: tr,
                  pct: clampedPct,
                  mode: contribMode,
                });
              }
            } else {
              const amt = periodContribAmt;
              if (amt.gt(0) && withinStart && withinEnd && cadenceMatches) {
                const date = makeMonthDate(monthKey, p.dayOfMonth ?? ledger.paydayDay);
                if (isWithinDateRange(date, entry.effectiveDate, entry.endDate)) {
                  pending.push({
                    date,
                    priority: 55,
                    order: ++orderCounter,
                    entryId: entry.id,
                    entryCode: entry.code,
                    title: `${entry.name}（${p.frequency === 'yearly' ? '年度定投' : '月度定投'}）`,
                    flowType: 'outflow',
                    columnKey: `out_${entry.code}`,
                    columnLabel: entry.name,
                    amount: amt,
                    debtDelta: new Decimal(0),
                    confirmedStatus: entry.confirmedStatus,
                    tags: p.pauseWhenBelowReserve
                      ? ['investment', 'dca', 'investment_guarded']
                      : ['investment', 'dca'],
                    notes: entry.notes,
                    isRigid: p.frequency === 'monthly' && !p.pauseWhenBelowReserve,
                  });
                  if (p.frequency === 'monthly' && !p.pauseWhenBelowReserve) {
                    rigidItems.set(entry.code, {
                      code: entry.code,
                      name: entry.name,
                      amount: amt,
                    });
                  }
                }
              }
            }
          }
        }
      }
    }

    // 2b. Fixed assets appreciation/depreciation & passive rental/dividend inflow
    for (const ft of fixedAssetTrackers) {
      if (!ft.owned && ft.asset.acquireMonth && monthKey >= ft.asset.acquireMonth) {
        ft.owned = true;
        ft.value = D(ft.asset.currentValue || '0');
      } else if (ft.owned && !ft.monthlyGrowth.isZero()) {
        ft.value = Decimal.max(0, ft.value.mul(new Decimal(1).plus(ft.monthlyGrowth)));
      }
      if (ft.owned && isNonEmptyDecimal(ft.asset.monthlyRentalIncome) && D(ft.asset.monthlyRentalIncome).gt(0)) {
        const rentAmt = D(ft.asset.monthlyRentalIncome);
        pending.push({
          date: makeMonthDate(monthKey, ft.asset.rentalDayOfMonth ?? ledger.paydayDay),
          priority: 15,
          order: ++orderCounter,
          entryId: null,
          entryCode: `asset_rent_${ft.asset.id}`,
          title: `${ft.asset.name}（租金/收益）`,
          flowType: 'own_inflow',
          columnKey: `in_asset_${ft.asset.id}`,
          columnLabel: `${ft.asset.name}收益`,
          amount: rentAmt,
          debtDelta: new Decimal(0),
          confirmedStatus: 'assumed',
          tags: ['income', 'asset_rental'],
          notes: `固定资产月度被动回流`,
        });
      }
    }

    // 2c. Auto-accruing housing fund monthly deposit + cadence withdrawal into cash
    if (autoHfActive && hfConfig) {
      autoHfBalance = autoHfBalance.plus(D(hfConfig.monthlyAccrual || '0'));
      const canWithdrawDate = !hfConfig.earliestDate || monthEnd >= hfConfig.earliestDate;
      const cadenceOk =
        hfConfig.cadence === 'monthly' ||
        (hfConfig.cadence === 'quarterly' && monthOfYear % 3 === 0) ||
        (hfConfig.cadence === 'once' && !autoHfOnceDone);
      if (canWithdrawDate && cadenceOk && autoHfBalance.gt(0)) {
        const cap =
          hfConfig.maxPerWithdrawal && D(hfConfig.maxPerWithdrawal).gt(0)
            ? D(hfConfig.maxPerWithdrawal)
            : autoHfBalance;
        const drawAmt = Decimal.min(autoHfBalance, cap);
        if (drawAmt.gt(0)) {
          autoHfBalance = Decimal.max(0, autoHfBalance.minus(drawAmt));
          if (hfConfig.cadence === 'once') autoHfOnceDone = true;
          pending.push({
            date: makeMonthDate(monthKey, ledger.paydayDay),
            priority: 15,
            order: ++orderCounter,
            entryId: null,
            entryCode: 'housing_fund_auto',
            title: '公积金自动提取',
            flowType: 'own_inflow',
            columnKey: 'in_housing_fund_auto',
            columnLabel: '公积金提取',
            amount: drawAmt,
            debtDelta: new Decimal(0),
            confirmedStatus: 'assumed',
            tags: ['income', 'housing_fund'],
            notes: `提取后公积金余额 ¥${toMoney2(autoHfBalance)}`,
          });
        }
      }
    }

    // 2d. Locked term deposits maturing in this month
    for (const lt of lockedLiquidityTrackers) {
      if (
        !lt.released &&
        lt.item.maturityDate &&
        toMonthKey(lt.item.maturityDate) === monthKey
      ) {
        lt.released = true;
        if (lt.item.autoReleaseToCash && lt.realizable.gt(0)) {
          pending.push({
            date: lt.item.maturityDate,
            priority: 15,
            order: ++orderCounter,
            entryId: null,
            entryCode: `deposit_${lt.item.id}`,
            title: `${lt.item.name}（到期转活期）`,
            flowType: 'own_inflow',
            columnKey: 'in_deposit_maturity',
            columnLabel: '定期到期回流',
            amount: lt.realizable,
            debtDelta: new Decimal(0),
            confirmedStatus: 'confirmed',
            tags: ['income', 'deposit_maturity'],
            notes: `定期资产到期解锁转入活期现金池`,
          });
        }
      }
    }

    // 2e. Chained Life Goals with cash_spend + deductFromCashflow (domino cash step-down!)
    for (const lg of scheduledLifeGoalSpends) {
      if (lg.targetMonthKey === monthKey) {
        pending.push({
          date: makeMonthDate(monthKey, ledger.paydayDay),
          priority: 58,
          order: ++orderCounter,
          entryId: null,
          entryCode: `goal_${lg.goal.id}`,
          title: `目标拨付：${lg.goal.name}`,
          flowType: 'outflow',
          columnKey: `out_goal_${lg.goal.id}`,
          columnLabel: lg.goal.name,
          amount: D(lg.goal.targetAmount),
          debtDelta: new Decimal(0),
          confirmedStatus: 'assumed',
          tags: ['oneoff', 'life_goal_spend', 'major_expense'],
          notes: `串联人生目标专项支出`,
        });
      }
    }

    // Reconcile logged daily expenses in this period against the monthly living budget pool
    // Cash overspend hits THIS period; credit-card overspend automatically shifts to NEXT month's card repayment!
    // For Period 1, exclude dates < prePeriod.endDate (e.g. Jan 1–4) so they are never double-counted with Pre-period.
    const periodDailyStart =
      periodIndex === 1 && prePeriod.endDate > monthStart ? prePeriod.endDate : monthStart;
    const monthDailyItems = (ledger.dailyExpenses ?? []).filter(
      (it) => it.date >= periodDailyStart && it.date <= monthEnd && D(it.amount).gt(0),
    );
    if (monthDailyItems.length > 0) {
      const monthCashItems = monthDailyItems.filter((it) => (it.payMethod ?? 'cash') !== 'credit_card');
      const monthCardItems = monthDailyItems.filter((it) => it.payMethod === 'credit_card');
      const monthCashTotal = monthCashItems.reduce((s, it) => s.plus(D(it.amount)), new Decimal(0));
      const monthCardTotal = monthCardItems.reduce((s, it) => s.plus(D(it.amount)), new Decimal(0));
      const monthDailyTotal = monthCashTotal.plus(monthCardTotal);

      let monthLivingBudget = new Decimal(0);
      if (
        isNonEmptyDecimal(ledger.dailyBudgetMonthlyOverride) &&
        D(ledger.dailyBudgetMonthlyOverride).gt(0)
      ) {
        monthLivingBudget = D(ledger.dailyBudgetMonthlyOverride);
      } else {
        for (const e of activeEntries) {
          if (!isLivingBudgetEntry(e)) continue;
          const evsForLiving = pending.filter((pe) => pe.entryId === e.id && pe.flowType === 'outflow');
          for (const pe of evsForLiving) {
            monthLivingBudget = monthLivingBudget.plus(pe.amount);
          }
        }
      }
      const monthOverspend = monthDailyTotal.minus(monthLivingBudget);
      if (monthOverspend.gt(0)) {
        const cashOver = Decimal.max(new Decimal(0), monthCashTotal.minus(monthLivingBudget));
        const cardOver = Decimal.max(new Decimal(0), monthOverspend.minus(cashOver));

        if (cashOver.gt(0)) {
          let latestCashDate = (monthCashItems.length > 0 ? monthCashItems : monthDailyItems).reduce(
            (maxD, it) => (it.date > maxD ? it.date : maxD),
            (monthCashItems[0] ?? monthDailyItems[0]).date,
          );
          if (latestCashDate < monthStart) latestCashDate = monthStart;
          if (latestCashDate > monthEnd) latestCashDate = monthEnd;
          pending.push({
            date: latestCashDate,
            priority: 52,
            order: ++orderCounter,
            entryId: null,
            entryCode: 'daily_overspend',
            title:
              monthLivingBudget.gt(0)
                ? `日常消费超支核销（已记 ¥${toMoney2(monthDailyTotal)} / 预算 ¥${toMoney2(monthLivingBudget)}）`
                : `日常随手记消费（共 ${monthCashItems.length} 笔）`,
            flowType: 'outflow',
            columnKey: 'out_daily_overspend',
            columnLabel: '日常消费核销',
            amount: cashOver,
            debtDelta: new Decimal(0),
            confirmedStatus: 'confirmed',
            tags: ['daily_overspend'],
            notes: `本月共记 ${monthDailyItems.length} 笔日常消费`,
          });
        }

        if (cardOver.gt(0)) {
          // If card items are linked to specific CreditCardAccounts, schedule each by exact statement/repay cycle!
          const cardBuckets = new Map<string, { card: CreditCardAccount | null; repayMonth: string; repayDate: string; sum: Decimal }>();
          const totalCardRaw = monthCardTotal.gt(0) ? monthCardTotal : cardOver;
          for (const ci of monthCardItems) {
            const share = D(ci.amount).div(totalCardRaw).mul(cardOver);
            const matchedCard = ci.creditCardId ? enabledCardsById.get(ci.creditCardId) ?? null : null;
            const cycle = matchedCard
              ? calcCardRepayCycle(ci.date, matchedCard.statementDay, matchedCard.repayDay)
              : { repayMonth: addMonths(monthKey, 1), repayDate: makeMonthDate(addMonths(monthKey, 1), ledger.paydayDay) };
            const bkKey = `${matchedCard?.id ?? 'default'}::${cycle.repayMonth}`;
            const cur = cardBuckets.get(bkKey);
            if (cur) cur.sum = cur.sum.plus(share);
            else cardBuckets.set(bkKey, { card: matchedCard, repayMonth: cycle.repayMonth, repayDate: cycle.repayDate, sum: share });
          }
          if (cardBuckets.size === 0) {
            const repayMonth = addMonths(monthKey, 1);
            cardBuckets.set(`default::${repayMonth}`, {
              card: null,
              repayMonth,
              repayDate: makeMonthDate(repayMonth, ledger.paydayDay),
              sum: cardOver,
            });
          }
          for (const bk of cardBuckets.values()) {
            if (bk.card) {
              recordCardSpend(bk.card, bk.repayMonth, bk.repayDate, bk.sum);
            }
            scheduleDeferred(bk.repayMonth, {
              date: bk.repayDate,
              priority: 44,
              order: 0,
              entryId: null,
              entryCode: 'daily_card_overspend_repay',
              title: bk.card
                ? `还${bk.card.name}·日常刷卡（${monthKey}）`
                : `日常刷卡超支还款（${monthKey}）`,
              flowType: 'repayment',
              columnKey: 'out_daily_overspend',
              columnLabel: '日常消费核销',
              amount: bk.sum,
              debtDelta: new Decimal(0),
              confirmedStatus: 'confirmed',
              tags: ['daily_overspend', 'credit_card_repay'],
              notes: `${monthKey} 日常刷卡超预算部分于 ${bk.repayDate} 还卡`,
            });
          }
        }
      }
    }

    // 3. Sort chronologically (date ASC, priority ASC, order ASC)
    pending.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.order - b.order;
    });

    // 4. Execute events day-by-day, capturing checkpoints and auto cash-advance if enabled
    const caCfg = ledger.cashAdvanceConfig;
    const caEligible =
      caCfg.enabled &&
      (caCfg.applyMonths.length === 0 || caCfg.applyMonths.includes(periodIndex));

    const monthEvents: CashEvent[] = [];
    let monthCashAdvanced = new Decimal(0);
    let minIntraday = opening;
    let minIntradayDate = monthStart;

    const jan5Date = periodIndex === 1 ? makeMonthDate(monthKey, ledger.paydayDay) : null;
    const feb6Date = periodIndex === 2 ? `${monthKey}-06` : null;
    const monthHasAnchor = Boolean(
      rollingAnchor &&
        !rollingAnchorApplied &&
        rollingAnchor.anchorDate >= monthStart &&
        rollingAnchor.anchorDate <= monthEnd,
    );
    const applyMonthAnchor = () => {
      if (!rollingAnchor || rollingAnchorApplied) return;
      rollingAnchorApplied = true;
      const drift = D(rollingAnchor.actualCash).minus(runningCash);
      if (drift.abs().gte('0.01')) {
        const isPos = drift.gt(0);
        const ev = commitEvent(periodIndex, monthKey, {
          date: rollingAnchor.anchorDate,
          priority: 95,
          order: 9999,
          entryId: null,
          entryCode: 'rolling_anchor',
          title: `滚动推演现实校准（偏差 ${isPos ? '+' : '-'}¥${toMoney2(drift.abs())}）`,
          flowType: isPos ? 'own_inflow' : 'outflow',
          columnKey: isPos ? 'in_rolling_anchor' : 'out_rolling_anchor',
          columnLabel: '滚动校准',
          amount: drift.abs(),
          debtDelta: new Decimal(0),
          confirmedStatus: 'confirmed',
          tags: ['rolling_anchor'],
          notes: rollingAnchor.note || `${rollingAnchor.anchorDate} 核对实际余额 ¥${toMoney2(D(rollingAnchor.actualCash))}`,
        });
        monthEvents.push(ev);
        if (runningCash.lt(minIntraday)) {
          minIntraday = runningCash;
          minIntradayDate = ev.date;
        }
      }
    };

    for (let i = 0; i < pending.length; i++) {
      const ev = pending[i];
      if (monthHasAnchor && !rollingAnchorApplied && ev.date > rollingAnchor!.anchorDate) {
        applyMonthAnchor();
      }

      // Auto cash advance check BEFORE executing post-payday living/outflow events that push cash below 0
      if (
        caEligible &&
        ev.triggersCashAdvanceCheck &&
        (ev.flowType === 'outflow' || ev.flowType === 'repayment')
      ) {
        const projected = runningCash.minus(ev.amount);
        if (projected.lt(0)) {
          const needed = projected.neg();
          monthCashAdvanced = monthCashAdvanced.plus(needed);
          const caEv = commitEvent(periodIndex, monthKey, {
            date: ev.date,
            priority: ev.priority - 1,
            order: 0,
            entryId: null,
            entryCode: 'auto_cash_advance',
            title: `${caCfg.sourceLabel}（补足 ${monthKey} 现金缺口）`,
            flowType: 'financing_inflow',
            columnKey: 'fin_cash_advance',
            columnLabel: caCfg.sourceLabel,
            amount: needed,
            debtDelta: needed,
            confirmedStatus: 'assumed',
            tags: ['financing', 'cash_advance', 'credit_card'],
            notes: `按日息 ${caCfg.dailyRate} × ${caCfg.interestDays} 天计，第 ${periodIndex + caCfg.repayDelayMonths} 月偿还`,
          });
          monthEvents.push(caEv);
        }
      }

      // Cash safety guard for DCA: skip contribution if executing it would breach reserve floor
      if (
        ev.tags.includes('investment_guarded') &&
        runningCash.minus(ev.amount).lt(reserveAmount)
      ) {
        const tr = ev.entryId ? investmentTrackerById.get(ev.entryId) : undefined;
        if (tr) tr.pausedCount += 1;
        continue;
      }

      const committed = commitEvent(periodIndex, monthKey, ev);
      monthEvents.push(committed);

      if (runningCash.lt(minIntraday)) {
        minIntraday = runningCash;
        minIntradayDate = ev.date;
      }

      // Capture exact end-of-day checkpoint for 1/5 (after all 1/5 events)
      const nextDate = i + 1 < pending.length ? pending[i + 1].date : null;
      if (jan5Date && ev.date === jan5Date && nextDate !== jan5Date) {
        jan5AfterBills = runningCash;
      }
      if (feb6Date && ev.date === feb6Date && nextDate !== feb6Date) {
        feb6AfterRedEnvelope = runningCash;
      }
    }

    if (monthHasAnchor && !rollingAnchorApplied) {
      applyMonthAnchor();
    }

    // If feb6 had no events directly on 2/6, capture runningCash as of 2/6
    if (periodIndex === 2 && feb6AfterRedEnvelope === null) {
      const evsUpToFeb6 = monthEvents.filter((e) => e.date <= `${monthKey}-06`);
      feb6AfterRedEnvelope =
        evsUpToFeb6.length > 0 ? D(evsUpToFeb6[evsUpToFeb6.length - 1].balanceAfter) : opening;
    }
    if (periodIndex === 1 && jan5AfterBills === null) {
      const evsUpToJan5 = monthEvents.filter((e) => e.date <= makeMonthDate(monthKey, ledger.paydayDay));
      jan5AfterBills =
        evsUpToJan5.length > 0 ? D(evsUpToJan5[evsUpToJan5.length - 1].balanceAfter) : opening;
    }

    // Schedule repayment + interest for any cash advance triggered this month
    if (monthCashAdvanced.gt(0)) {
      const repayMonth = addMonths(monthKey, caCfg.repayDelayMonths);
      const repayDate = makeMonthDate(repayMonth, caCfg.repayDay);
      scheduleDeferred(repayMonth, {
        date: repayDate,
        priority: 43,
        order: 0,
        entryId: null,
        entryCode: 'auto_cash_advance',
        title: `还信用卡（${monthKey} 取现本金）`,
        flowType: 'repayment',
        columnKey: 'out_cc_repay',
        columnLabel: '还信用卡',
        amount: monthCashAdvanced,
        debtDelta: monthCashAdvanced.neg(),
        confirmedStatus: 'assumed',
        tags: ['repayment', 'credit_card_repay', 'cash_advance_repay'],
        notes: `${monthKey} 取现本金偿还`,
      });

      const interestBase = caCfg.interestAppliesToWholeCardWhenCashAdvanced
        ? monthCashAdvanced.plus(monthCardSwipeTotal)
        : monthCashAdvanced;
      const interest = interestBase.mul(D(caCfg.dailyRate)).mul(caCfg.interestDays);
      if (interest.gt(0)) {
        totalCashAdvanceInterest = totalCashAdvanceInterest.plus(interest);
        scheduleDeferred(repayMonth, {
          date: repayDate,
          priority: 44,
          order: 0,
          entryId: null,
          entryCode: 'auto_cash_advance_interest',
          title: `信用卡取现利息（计息基数 ${toMoney2(interestBase)} × ${caCfg.dailyRate} × ${caCfg.interestDays}天）`,
          flowType: 'repayment',
          columnKey: 'out_cc_interest',
          columnLabel: '信用卡利息',
          amount: interest,
          debtDelta: new Decimal(0),
          confirmedStatus: 'assumed',
          tags: ['repayment', 'credit_card_interest'],
          notes: caCfg.interestAppliesToWholeCardWhenCashAdvanced
            ? '发生取现时按同月信用卡总占用计息'
            : '仅按取现本金计息',
        });
      }
    }

    if (periodIndex === 1) {
      month1CashAdvance = monthCashAdvanced;
      month1CreditCardUsage = monthCardSwipeTotal.plus(monthCashAdvanced);
    }

    // 4a. End-of-month dynamic percentage investment settlement (after all incomes, bills, fixed DCA & daily overspend!)
    if (pendingPercentInvestments.length > 0) {
      const preOwnInflow = monthEvents
        .filter((ev) => ev.flowType === 'own_inflow')
        .reduce((s, ev) => s.plus(D(ev.amount)), new Decimal(0));
      const preOutflowAndRepay = monthEvents
        .filter((ev) => ev.flowType === 'outflow' || ev.flowType === 'repayment')
        .reduce((s, ev) => s.plus(D(ev.amount)), new Decimal(0));
      const monthNetSurplus = Decimal.max(new Decimal(0), preOwnInflow.minus(preOutflowAndRepay));

      // Pass A: Monthly Net Surplus % investments (share the exact same monthly net surplus base; normalize if >100%)
      const surplusItems = pendingPercentInvestments.filter((x) => x.mode === 'surplus_pct');
      if (surplusItems.length > 0) {
        const totalPct = surplusItems.reduce((s, x) => s.plus(x.pct), new Decimal(0));
        const scale = totalPct.gt(100) ? new Decimal(100).div(totalPct) : new Decimal(1);
        for (const item of surplusItems) {
          const effPct = item.pct.mul(scale);
          let amt = monthNetSurplus
            .mul(effPct)
            .div(100)
            .toDecimalPlaces(2, Decimal.ROUND_DOWN);
          const cap = isNonEmptyDecimal(item.payload.monthlyCap)
            ? D(item.payload.monthlyCap)
            : null;
          if (cap && cap.gt(0) && amt.gt(cap)) amt = cap.toDecimalPlaces(2, Decimal.ROUND_DOWN);
          const minT = isNonEmptyDecimal(item.payload.monthlyMinThreshold)
            ? D(item.payload.monthlyMinThreshold)
            : null;

          let guardedNote = '';
          if (item.payload.pauseWhenBelowReserve && amt.gt(0)) {
            const headroom = Decimal.max(new Decimal(0), runningCash.minus(reserveAmount))
              .toDecimalPlaces(2, Decimal.ROUND_DOWN);
            if (amt.gt(headroom)) {
              amt = headroom;
              guardedNote = headroom.gt(0) ? ' · 备用金保底缩减' : '';
            }
          }

          if (amt.lte(0) || (minT && minT.gt(0) && amt.lt(minT))) {
            if (monthNetSurplus.lte(0) || (item.payload.pauseWhenBelowReserve && runningCash.lte(reserveAmount))) {
              item.tracker.pausedCount += 1;
            }
            continue;
          }

          const pctLabel = item.pct.toDecimalPlaces(2).toString();
          const committed = commitEvent(periodIndex, monthKey, {
            date: monthEnd,
            priority: 90,
            order: ++orderCounter,
            entryId: item.entry.id,
            entryCode: item.entry.code,
            title: `${item.entry.name}（月余 ${pctLabel}% 投入）`,
            flowType: 'outflow',
            columnKey: `out_${item.entry.code}`,
            columnLabel: item.entry.name,
            amount: amt,
            debtDelta: new Decimal(0),
            confirmedStatus: item.entry.confirmedStatus,
            tags: ['investment', 'dca', 'dca_surplus_pct'],
            notes: `当月净结余 ¥${toMoney2(monthNetSurplus)} × ${effPct.toDecimalPlaces(1).toString()}%${guardedNote}`,
          });
          monthEvents.push(committed);
          if (runningCash.lt(minIntraday)) {
            minIntraday = runningCash;
            minIntradayDate = committed.date;
          }
        }
      }

      // Pass B: Excess Cash Sweep % investments (percentage of month-end cash above emergency reserve!)
      const excessItems = pendingPercentInvestments.filter((x) => x.mode === 'excess_cash_pct');
      if (excessItems.length > 0) {
        const excessBase = Decimal.max(new Decimal(0), runningCash.minus(reserveAmount));
        const totalPct = excessItems.reduce((s, x) => s.plus(x.pct), new Decimal(0));
        const scale = totalPct.gt(100) ? new Decimal(100).div(totalPct) : new Decimal(1);
        for (const item of excessItems) {
          const effPct = item.pct.mul(scale);
          let amt = excessBase
            .mul(effPct)
            .div(100)
            .toDecimalPlaces(2, Decimal.ROUND_DOWN);
          const cap = isNonEmptyDecimal(item.payload.monthlyCap)
            ? D(item.payload.monthlyCap)
            : null;
          if (cap && cap.gt(0) && amt.gt(cap)) amt = cap.toDecimalPlaces(2, Decimal.ROUND_DOWN);
          const minT = isNonEmptyDecimal(item.payload.monthlyMinThreshold)
            ? D(item.payload.monthlyMinThreshold)
            : null;

          // Always respect remaining cash above reserve so multiple sweeps never dip below reserve
          const maxAvail = Decimal.max(new Decimal(0), runningCash.minus(reserveAmount))
            .toDecimalPlaces(2, Decimal.ROUND_DOWN);
          if (amt.gt(maxAvail)) amt = maxAvail;

          if (amt.lte(0) || (minT && minT.gt(0) && amt.lt(minT))) {
            if (excessBase.lte(0)) item.tracker.pausedCount += 1;
            continue;
          }

          const pctLabel = item.pct.toDecimalPlaces(2).toString();
          const committed = commitEvent(periodIndex, monthKey, {
            date: monthEnd,
            priority: 92,
            order: ++orderCounter,
            entryId: item.entry.id,
            entryCode: item.entry.code,
            title: `${item.entry.name}（超备用金 ${pctLabel}% 归集）`,
            flowType: 'outflow',
            columnKey: `out_${item.entry.code}`,
            columnLabel: item.entry.name,
            amount: amt,
            debtDelta: new Decimal(0),
            confirmedStatus: item.entry.confirmedStatus,
            tags: ['investment', 'dca', 'dca_excess_cash_pct'],
            notes: `超备用金闲钱 ¥${toMoney2(excessBase)} × ${effPct.toDecimalPlaces(1).toString()}%`,
          });
          monthEvents.push(committed);
          if (runningCash.lt(minIntraday)) {
            minIntraday = runningCash;
            minIntradayDate = committed.date;
          }
        }
      }
    }

    // 4b. Add this month's actually executed DCA contributions & check targets
    for (const tr of investmentTrackers) {
      const monthContribution = monthEvents
        .filter((ev) => ev.entryId === tr.entry.id && ev.tags.includes('investment'))
        .reduce((s, ev) => s.plus(D(ev.amount)), new Decimal(0));
      if (monthContribution.gt(0)) {
        tr.totalContributed = tr.totalContributed.plus(monthContribution);
        tr.balance = tr.balance.plus(monthContribution);
      }
      if (
        tr.targetAmount !== null &&
        tr.targetReachedMonth === null &&
        tr.balance.gte(tr.targetAmount)
      ) {
        tr.targetReachedMonth = monthKey;
        tr.targetReachedPeriod = periodIndex;
      }
    }
    const monthInvTotals = getInvestmentTotals();
    if (
      overallInvTarget !== null &&
      overallTargetReachedMonth === null &&
      monthInvTotals.balance.gte(overallInvTarget)
    ) {
      overallTargetReachedMonth = monthKey;
      overallTargetReachedPeriod = periodIndex;
    }

    // 5. Aggregate MonthlyView strictly from monthEvents!
    const inflowByColumn: Record<string, Decimal> = {};
    const outflowByColumn: Record<string, Decimal> = {};
    let ownInflowTotal = new Decimal(0);
    let financingInflowTotal = new Decimal(0);
    let totalOutflow = new Decimal(0);
    let hasAssumedEvents = false;

    for (const ev of monthEvents) {
      const amt = D(ev.amount);
      if (ev.confirmedStatus === 'assumed') hasAssumedEvents = true;
      if (ev.flowType === 'own_inflow') {
        ownInflowTotal = ownInflowTotal.plus(amt);
        inflowByColumn[ev.columnKey] = (inflowByColumn[ev.columnKey] ?? new Decimal(0)).plus(amt);
      } else if (ev.flowType === 'financing_inflow') {
        financingInflowTotal = financingInflowTotal.plus(amt);
        inflowByColumn[ev.columnKey] = (inflowByColumn[ev.columnKey] ?? new Decimal(0)).plus(amt);
      } else {
        totalOutflow = totalOutflow.plus(amt);
        outflowByColumn[ev.columnKey] = (outflowByColumn[ev.columnKey] ?? new Decimal(0)).plus(amt);
      }
    }

    const totalInflow = ownInflowTotal.plus(financingInflowTotal);
    const closing = runningCash;
    const expectedClosing = opening.plus(totalInflow).minus(totalOutflow);
    const diff = closing.minus(expectedClosing);
    const reserveCheckActive = reserveCheckFrom ? monthEnd >= reserveCheckFrom : false;
    const belowReserve = closing.lt(reserveAmount);
    const monthlyRigidOutflow = Array.from(rigidItems.values()).reduce(
      (sum, item) => sum.plus(item.amount),
      new Decimal(0),
    );

    // Collect notable non-routine outflows (yearly/quarterly/oneoff/PlanGroup non-investment) so chart tooltips always show when annual/gift items fired even in positive-surplus months
    const notableOutflowsRaw = monthEvents
      .filter((ev) => {
        if (ev.flowType !== 'outflow') return false;
        if (
          ev.tags.includes('investment') ||
          ev.tags.includes('dca') ||
          ev.tags.includes('daily_overspend')
        ) {
          return false;
        }
        const src = ev.entryId ? activeEntryById.get(ev.entryId) : null;
        if (!src) return false;
        if (src.kind === 'oneoff') return true;
        if (src.kind === 'recurring') {
          const freq = (src.payload as RecurringPayload).frequency;
          if (freq && freq !== 'monthly') return true;
        }
        if (src.groupId != null && src.kind !== 'investment') return true;
        return false;
      })
      .sort((a, b) => D(b.amount).minus(D(a.amount)).toNumber());

    const notableOutflows =
      notableOutflowsRaw.length > 0
        ? notableOutflowsRaw.map((ev) => {
            const src = ev.entryId ? activeEntryById.get(ev.entryId) : null;
            return {
              title: ev.title,
              amount: toMoney2(D(ev.amount)),
              fromPlanGroup: Boolean(src?.groupId),
            };
          })
        : undefined;

    monthlyViews.push({
      periodIndex,
      monthKey,
      label: `第 ${periodIndex} 月 (${monthKey})`,
      startDate: monthStart,
      endDate: monthEnd,
      openingBalance: toExactStr(opening),
      inflowByColumn: Object.fromEntries(
        Object.entries(inflowByColumn).map(([k, v]) => [k, toExactStr(v)]),
      ),
      ownInflowTotal: toExactStr(ownInflowTotal),
      financingInflowTotal: toExactStr(financingInflowTotal),
      totalInflow: toExactStr(totalInflow),
      outflowByColumn: Object.fromEntries(
        Object.entries(outflowByColumn).map(([k, v]) => [k, toExactStr(v)]),
      ),
      totalOutflow: toExactStr(totalOutflow),
      netCashflow: toExactStr(totalInflow.minus(totalOutflow)),
      ownNetCashflow: toExactStr(ownInflowTotal.minus(totalOutflow)),
      closingBalance: toExactStr(closing),
      reserveAmount: toExactStr(reserveAmount),
      reserveCheckActive,
      belowReserve,
      reserveViolation: belowReserve && reserveCheckActive,
      availableBuffer: toExactStr(closing.minus(reserveAmount)),
      endingFinancingDebt: toExactStr(runningDebt),
      endingInvestmentPrincipal: toExactStr(monthInvTotals.principal),
      endingInvestmentBalance: toExactStr(monthInvTotals.balance),
      endingPensionBalance: toExactStr(monthInvTotals.pensionBalance),
      endingProvidentFundBalance: toExactStr(monthInvTotals.providentBalance),
      endingInvestmentGain: toExactStr(monthInvTotals.gain),
      ...(() => {
        const fixedAssetsVal = getFixedAssetsTotal();
        const lockedVal = getLockedLiquidityTotal();
        const hfVal = autoHfActive ? autoHfBalance : new Decimal(0);
        const liabPrincipal = getLiabilityPrincipalTotal();
        const totalAssets = closing
          .plus(monthInvTotals.balance)
          .plus(fixedAssetsVal)
          .plus(hfVal)
          .plus(lockedVal);
        return {
          ...(fixedAssetsVal.gt(0) ? { endingFixedAssetsValue: toExactStr(fixedAssetsVal) } : {}),
          ...(hfVal.gt(0) ? { endingHousingFundBalance: toExactStr(hfVal) } : {}),
          ...(lockedVal.gt(0) ? { endingLockedLiquidityValue: toExactStr(lockedVal) } : {}),
          ...(liabPrincipal.gt(0) ? { endingLiabilityPrincipal: toExactStr(liabPrincipal) } : {}),
          endingTotalAssets: toExactStr(totalAssets),
          endingNetWorth: toExactStr(totalAssets.minus(runningDebt).minus(liabPrincipal)),
        };
      })(),
      monthlyRigidOutflow: toExactStr(monthlyRigidOutflow),
      hasAssumedEvents,
      minIntradayBalance: toExactStr(minIntraday),
      minIntradayDate,
      ...(notableOutflows ? { notableOutflows } : {}),
      identityPassed: diff.abs().lte(new Decimal('0.000001')),
      identityDiff: toExactStr(diff),
    });
  }

  // ==================== Identity Assertion Report ====================
  const identityDetails: IdentityCheckPeriodResult[] = [];
  for (let i = 0; i < monthlyViews.length; i++) {
    const mv = monthlyViews[i];
    const opening = D(mv.openingBalance);
    const totalIn = D(mv.totalInflow);
    const totalOut = D(mv.totalOutflow);
    const closing = D(mv.closingBalance);
    const expectedClosing = opening.plus(totalIn).minus(totalOut);
    const diff = closing.minus(expectedClosing);
    const equationPassed = diff.abs().lte(new Decimal('0.000001'));
    const continuityPassed =
      i === 0
        ? opening.minus(D(ledger.startingCash)).abs().lte(new Decimal('0.000001'))
        : opening.minus(D(monthlyViews[i - 1].closingBalance)).abs().lte(new Decimal('0.000001'));

    let errorMessage: string | undefined;
    if (!equationPassed) {
      errorMessage = `${mv.label} 恒等式不满足：期初(${toMoney2(opening)}) + 进账(${toMoney2(totalIn)}) - 开支(${toMoney2(totalOut)}) = ${toMoney2(expectedClosing)} ≠ 期末(${toMoney2(closing)})`;
    } else if (!continuityPassed) {
      errorMessage = `${mv.label} 连续性中断：本期期初(${toMoney2(opening)}) ≠ 上期期末(${i === 0 ? toMoney2(ledger.startingCash) : toMoney2(monthlyViews[i - 1].closingBalance)})`;
    }

    identityDetails.push({
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      label: mv.label,
      opening: mv.openingBalance,
      totalInflow: mv.totalInflow,
      totalOutflow: mv.totalOutflow,
      closing: mv.closingBalance,
      expectedClosing: toExactStr(expectedClosing),
      continuityPassed,
      equationPassed,
      diff: toExactStr(diff),
      errorMessage,
    });
  }
  const failedPeriods = identityDetails.filter(
    (d) => !d.equationPassed || !d.continuityPassed,
  );
  const identityCheck: IdentityCheckReport = {
    passed: failedPeriods.length === 0,
    totalPeriods: monthlyViews.length,
    failedPeriods,
    details: identityDetails,
  };

  // ==================== Turning Points Detection ====================
  const turningPoints: TurningPoint[] = [];
  let cumulativeReleased = new Decimal(0);
  for (let m = 2; m <= horizonMonths; m++) {
    const prevRigid = monthlyRigidMap.get(m - 1) ?? new Map();
    const currRigid = monthlyRigidMap.get(m) ?? new Map();
    const endedItems: Array<{ code: string; name: string; amount: string }> = [];
    let released = new Decimal(0);

    for (const [code, prevItem] of prevRigid.entries()) {
      const currItem = currRigid.get(code);
      const currAmt = currItem ? currItem.amount : new Decimal(0);
      if (prevItem.amount.gt(currAmt)) {
        const delta = prevItem.amount.minus(currAmt);
        // Ignore sub-yuan rounding jitter (e.g. 0.004 from equal_principal / division) so bogus ¥0.00 turning points never appear
        if (delta.gte('1')) {
          released = released.plus(delta);
          endedItems.push({
            code,
            name: prevItem.name,
            amount: toExactStr(delta),
          });
        }
      }
    }

    if (released.gte('1')) {
      cumulativeReleased = cumulativeReleased.plus(released);
      const mv = monthlyViews[m];
      turningPoints.push({
        periodIndex: m,
        monthKey: mv.monthKey,
        label: mv.label,
        releasedAmount: toExactStr(released),
        cumulativeReleased: toExactStr(cumulativeReleased),
        monthlyNetAfter: mv.ownNetCashflow,
        endedItems,
      });
    }
  }

  // ==================== Global Min (from reserve checkFrom) & Absolute Min ====================
  let globalMinBalance = new Decimal(Infinity);
  let globalMinDate = prePeriod.startDate;
  let globalMinPeriodIndex = 0;
  let globalMinMonthKey = 'PRE';

  let absoluteMinBalance = D(ledger.startingCash);
  let absoluteMinDate = prePeriod.startDate;
  let absoluteMinPeriodIndex = 0;

  for (const ev of allEvents) {
    const bal = D(ev.balanceAfter);
    if (bal.lt(absoluteMinBalance)) {
      absoluteMinBalance = bal;
      absoluteMinDate = ev.date;
      absoluteMinPeriodIndex = ev.periodIndex;
    }
    if (!reserveCheckFrom || ev.date >= reserveCheckFrom) {
      if (bal.lt(globalMinBalance)) {
        globalMinBalance = bal;
        globalMinDate = ev.date;
        globalMinPeriodIndex = ev.periodIndex;
        globalMinMonthKey = ev.monthKey;
      }
    }
  }
  if (!globalMinBalance.isFinite()) {
    globalMinBalance = absoluteMinBalance;
    globalMinDate = absoluteMinDate;
    globalMinPeriodIndex = absoluteMinPeriodIndex;
    globalMinMonthKey = monthlyViews[absoluteMinPeriodIndex]?.monthKey ?? 'PRE';
  }

  // ==================== Financing Totals ====================
  let totalFinancingPrincipal = new Decimal(0);
  let totalFinancingMonthlyPayment = new Decimal(0);
  let totalFinancingInterest = new Decimal(0);
  for (const e of activeEntries) {
    if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      const principal = D(p.principal);
      const periods = p.periods ?? 0;
      const mp = computeFinancingMonthlyPayment(p);
      const fState = financingStateMap.get(e.id);
      totalFinancingPrincipal = totalFinancingPrincipal.plus(principal);
      totalFinancingMonthlyPayment = totalFinancingMonthlyPayment.plus(mp);
      if (fState && fState.hasCustomSchedule) {
        totalFinancingInterest = totalFinancingInterest.plus(fState.actualInterest);
      } else if (principal.gt(0) && periods > 0) {
        totalFinancingInterest = totalFinancingInterest.plus(mp.mul(periods).minus(principal));
      }
    }
  }

  // ==================== Assumptions Inventory ====================
  const assumptions = buildAssumptionsSummary(prePeriod, entries, prePeriodDays);

  // ==================== Checkpoints ====================
  const mvAt = (idx: number) => monthlyViews[idx] ?? null;
  // Steady monthly surplus in first 12 months: use Month 4 (after M1-M3 one-offs/repayments settle) if available
  const steadyMonth = mvAt(4) ?? mvAt(3) ?? mvAt(1);

  const checkpoints: CheckpointMetrics = {
    prePeriodEnd: mvAt(0)!.closingBalance,
    jan5AfterBills: jan5AfterBills !== null ? toExactStr(jan5AfterBills) : null,
    month1End: mvAt(1)?.closingBalance ?? null,
    month1CashAdvance: toExactStr(month1CashAdvance),
    month1CreditCardUsage: toExactStr(month1CreditCardUsage),
    feb6AfterRedEnvelope: feb6AfterRedEnvelope !== null ? toExactStr(feb6AfterRedEnvelope) : null,
    month2End: mvAt(2)?.closingBalance ?? null,
    month3End: mvAt(3)?.closingBalance ?? null,
    month3AvailableBuffer: mvAt(3)?.availableBuffer ?? null,
    steadyMonthlySurplusFirst12: steadyMonth ? steadyMonth.ownNetCashflow : null,
    month12End: mvAt(12)?.closingBalance ?? null,
    month13End: mvAt(13)?.closingBalance ?? null,
    month14End: mvAt(14)?.closingBalance ?? null,
    month14MonthlyNet: mvAt(14)?.ownNetCashflow ?? null,
    month26End: mvAt(26)?.closingBalance ?? null,
  };

  const lastMv = monthlyViews[monthlyViews.length - 1];
  const preSpent = D(prePeriod.actualSpent);

  const finalInvTotals = getInvestmentTotals();
  const investmentPlans: InvestmentPlanSummary[] = investmentTrackers.map((tr) => {
    const totalPrincipal = tr.initialPrincipal.plus(tr.totalContributed);
    // Total gain includes both remaining portfolio value AND cash already withdrawn back!
    const totalGain = tr.balance.plus(tr.totalWithdrawn).minus(totalPrincipal);
    const progressPct =
      tr.targetAmount && tr.targetAmount.gt(0)
        ? Number(tr.balance.div(tr.targetAmount).mul(100).toDecimalPlaces(1).toFixed(1))
        : null;
    return {
      entryId: tr.entry.id,
      entryCode: tr.entry.code,
      name: tr.entry.name,
      assetCategory: tr.assetCategory,
      contributionMode: tr.payload.contributionMode ?? 'fixed',
      surplusPct: tr.payload.surplusPct ?? null,
      avgMonthlyContribution:
        horizonMonths > 0
          ? toExactStr(tr.totalContributed.div(horizonMonths).toDecimalPlaces(2))
          : '0',
      frequency: tr.payload.frequency,
      contributionAmount: toExactStr(D(tr.payload.amount)),
      initialPrincipal: toExactStr(tr.initialPrincipal),
      totalContributed: toExactStr(tr.totalContributed),
      totalPrincipal: toExactStr(totalPrincipal),
      totalWithdrawn: toExactStr(tr.totalWithdrawn),
      pausedCount: tr.pausedCount,
      endingBalance: toExactStr(tr.balance),
      totalGain: toExactStr(totalGain),
      returnRateInput: tr.payload.returnRate ?? '0',
      returnRatePeriod: tr.payload.returnRatePeriod ?? 'annual',
      effectiveAnnualRatePct: tr.effectiveAnnualRatePct,
      effectiveMonthlyRatePct: tr.effectiveMonthlyRatePct,
      stageCount: tr.payload.returnStages?.length ?? 0,
      stageSummary: formatRateStagesSummary(tr.payload.returnStages),
      targetAmount: tr.targetAmount ? toExactStr(tr.targetAmount) : null,
      targetReachedMonth: tr.targetReachedMonth,
      targetReachedPeriod: tr.targetReachedPeriod,
      targetProgressPct: progressPct,
    };
  });
  const totalInitPrincipal = investmentTrackers.reduce(
    (s, tr) => s.plus(tr.initialPrincipal),
    new Decimal(0),
  );
  const totalContributedAll = investmentTrackers.reduce(
    (s, tr) => s.plus(tr.totalContributed),
    new Decimal(0),
  );
  const totalWithdrawnAll = investmentTrackers.reduce(
    (s, tr) => s.plus(tr.totalWithdrawn),
    new Decimal(0),
  );
  const totalPausedAll = investmentTrackers.reduce((s, tr) => s + tr.pausedCount, 0);
  const hasPensionEntries = investmentTrackers.some((tr) => tr.assetCategory === 'pension');
  const investmentSummary: InvestmentPortfolioSummary = {
    hasInvestments: investmentTrackers.length > 0,
    hasPensionEntries,
    totalPensionEndingBalance: toExactStr(finalInvTotals.pensionBalance),
    totalProvidentEndingBalance: toExactStr(finalInvTotals.providentBalance),
    totalInitialPrincipal: toExactStr(totalInitPrincipal),
    totalContributed: toExactStr(totalContributedAll),
    totalPrincipal: toExactStr(finalInvTotals.principal),
    totalWithdrawn: toExactStr(totalWithdrawnAll),
    totalPausedCount: totalPausedAll,
    totalEndingBalance: toExactStr(finalInvTotals.balance),
    totalGain: toExactStr(finalInvTotals.balance.plus(totalWithdrawnAll).minus(finalInvTotals.principal)),
    overallTargetAmount: overallInvTarget ? toExactStr(overallInvTarget) : null,
    overallTargetReachedMonth,
    overallTargetReachedPeriod,
    plans: investmentPlans,
  };

  // ==================== Key Financial Milestones ====================
  const milestones: ChartMilestone[] = [];
  if (globalMinPeriodIndex >= 0 && monthlyViews[globalMinPeriodIndex]) {
    milestones.push({
      id: 'ms-min-cash',
      periodIndex: globalMinPeriodIndex,
      monthKey: globalMinMonthKey,
      date: globalMinDate,
      kind: 'min_cash',
      title: D(globalMinBalance).lt(reserveAmount) ? '最低警戒点' : '全程最低点',
      subtitle: `账面 ¥${toMoney2(globalMinBalance)} · 可花 ¥${toMoney2(globalMinBalance.minus(reserveAmount))}`,
      amount: toExactStr(globalMinBalance),
    });
  }

  // Last liability cleared
  let debtFreePeriodIndex: number | null = null;
  const activeLiabilityStates = activeEntries
    .filter((e) => e.kind === 'liability')
    .map((e) => ({ entry: e, state: liabilityStateMap.get(e.id) }))
    .filter((x) => x.state && x.state.lastPaidPeriod !== null);
  if (activeLiabilityStates.length > 0) {
    const allCleared = activeLiabilityStates.every((x) => (x.state?.remainingPeriods ?? 0) === 0);
    if (allCleared) {
      const maxLastPaid = Math.max(
        ...activeLiabilityStates.map((x) => x.state!.lastPaidPeriod!),
      );
      const debtFreePeriod = Math.min(horizonMonths, maxLastPaid + 1);
      const mvFree = monthlyViews[debtFreePeriod];
      if (mvFree && debtFreePeriod <= horizonMonths) {
        debtFreePeriodIndex = debtFreePeriod;
        const matchingTp = turningPoints.find((t) => t.periodIndex === debtFreePeriod);
        milestones.push({
          id: 'ms-debt-free',
          periodIndex: debtFreePeriod,
          monthKey: mvFree.monthKey,
          date: mvFree.startDate,
          kind: 'debt_free',
          title: '分期全清',
          subtitle: matchingTp
            ? `${mvFree.monthKey} 起所有分期月供归零（本月释放 +¥${toMoney2(matchingTp.releasedAmount)}/月）`
            : `${mvFree.monthKey} 起所有分期月供归零`,
          amount: matchingTp ? matchingTp.releasedAmount : mvFree.closingBalance,
        });
      }
    }
  }

  // Individual installment / rigid-outflow turning-point releases (so every curve inflection is visually explained!)
  const significantTps = turningPoints
    .filter((tp) => tp.periodIndex !== debtFreePeriodIndex && D(tp.releasedAmount).gte('10'))
    .sort((a, b) => D(b.releasedAmount).comparedTo(D(a.releasedAmount)))
    .slice(0, 5)
    .sort((a, b) => a.periodIndex - b.periodIndex);

  for (const tp of significantTps) {
    const mvTp = monthlyViews[tp.periodIndex];
    if (!mvTp) continue;
    const itemNames = tp.endedItems.map((i) => i.name).filter(Boolean);
    const shortTitle =
      itemNames.length === 1
        ? `${itemNames[0]}还清`
        : `释放 +¥${Math.round(D(tp.releasedAmount).toNumber()).toLocaleString()}/月`;
    milestones.push({
      id: `ms-tp-${tp.periodIndex}`,
      periodIndex: tp.periodIndex,
      monthKey: tp.monthKey,
      date: mvTp.startDate,
      kind: 'turning_point',
      title: shortTitle,
      subtitle: `${itemNames.join('、') || '刚性支出'}结束，月释放 +¥${toMoney2(tp.releasedAmount)}/月`,
      amount: tp.releasedAmount,
    });
  }

  // Financing early settlements
  for (const e of activeEntries) {
    if (e.kind !== 'financing') continue;
    const fState = financingStateMap.get(e.id);
    if (fState?.settled && fState.settledPeriod && fState.settledMonth) {
      milestones.push({
        id: `ms-settled-${e.id}`,
        periodIndex: fState.settledPeriod,
        monthKey: fState.settledMonth,
        date: fState.settledDate ?? `${fState.settledMonth}-05`,
        kind: 'loan_settled',
        title: `${e.name}结清`,
        subtitle: `结清支出 ¥${toMoney2(fState.settledPayoff)}`,
        amount: toExactStr(fState.settledPayoff),
      });
    }
  }

  // Investment goal / withdrawal milestones
  for (const tr of investmentTrackers) {
    if (tr.targetReachedPeriod && tr.targetReachedPeriod > 0 && tr.targetReachedMonth) {
      milestones.push({
        id: `ms-inv-goal-${tr.entry.id}`,
        periodIndex: tr.targetReachedPeriod,
        monthKey: tr.targetReachedMonth,
        date: `${tr.targetReachedMonth}-01`,
        kind: 'investment_goal',
        title: `${tr.entry.name}达标`,
        subtitle: `市值突破目标 ¥${toMoney2(tr.targetAmount ?? '0')}`,
        amount: tr.targetAmount ? toExactStr(tr.targetAmount) : undefined,
      });
    }
    const p = tr.payload;
    if (p.withdrawalMode && p.withdrawalMode !== 'none' && p.withdrawalStartMonth) {
      const wIdx = monthDiff(firstMonthKey, p.withdrawalStartMonth) + 1;
      if (wIdx >= 1 && wIdx <= horizonMonths) {
        milestones.push({
          id: `ms-inv-withdraw-${tr.entry.id}`,
          periodIndex: wIdx,
          monthKey: p.withdrawalStartMonth,
          date: makeMonthDate(p.withdrawalStartMonth, p.dayOfMonth ?? ledger.paydayDay),
          kind: 'withdrawal_start',
          title: '进入提取期',
          subtitle: `${tr.entry.name} 开始回流现金`,
        });
      }
    }
  }

  // Sort milestones chronologically & deduplicate close collisions by keeping top 6 distinct markers
  milestones.sort((a, b) => a.periodIndex - b.periodIndex);

  // ==================== Downward Cash Dip Inflection Points ====================
  const entryMetaById = new Map(activeEntries.map((e) => [e.id, e]));
  const eventsByPeriod = new Map<number, CashEvent[]>();
  for (const ev of allEvents) {
    const arr = eventsByPeriod.get(ev.periodIndex);
    if (arr) arr.push(ev);
    else eventsByPeriod.set(ev.periodIndex, [ev]);
  }

  const rawDips: CashDipPoint[] = [];
  for (let i = 1; i < monthlyViews.length; i++) {
    const mv = monthlyViews[i];
    const prevMv = monthlyViews[i - 1];
    const netDec = D(mv.netCashflow);
    const closeDelta = D(mv.closingBalance).minus(D(prevMv.closingBalance));
    if (netDec.gte('-0.01') && closeDelta.gte('-0.01')) continue;

    const pEvents = eventsByPeriod.get(mv.periodIndex) ?? [];
    const outflows = pEvents.filter((ev) => D(ev.signedCashDelta).lt('-0.01'));
    const nonInvOutflows = outflows.filter((ev) => !ev.columnKey.startsWith('inv_'));
    const pool = nonInvOutflows.length > 0 ? nonInvOutflows : outflows;
    if (pool.length === 0) continue;

    // Prioritize incremental / non-monthly / PlanGroup spending drivers over routine monthly fixed bills
    const scored = pool
      .map((ev) => {
        const src = ev.entryId ? entryMetaById.get(ev.entryId) : undefined;
        const absAmt = D(ev.signedCashDelta).abs();
        const isGroup = Boolean(src?.groupId);
        const isYearlyOrQuarterly =
          src?.kind === 'recurring' &&
          ((src.payload as RecurringPayload).frequency === 'yearly' ||
            (src.payload as RecurringPayload).frequency === 'quarterly');
        const isOneoffOrSpecial =
          src?.kind === 'oneoff' ||
          ev.tags.includes('oneoff') ||
          ev.tags.includes('credit_card_repay') ||
          ev.tags.includes('daily_overspend') ||
          ev.tags.includes('early_settlement');
        const isSpecial = isGroup || isYearlyOrQuarterly || isOneoffOrSpecial;
        return {
          ev,
          absAmt,
          isGroup,
          isSpecial,
          title: (src?.name || ev.title || ev.columnLabel || '').trim(),
        };
      })
      .sort((a, b) => {
        if (a.isSpecial !== b.isSpecial) return a.isSpecial ? -1 : 1;
        return b.absAmt.comparedTo(a.absAmt);
      });

    const specialList = scored.filter((x) => x.isSpecial);
    const chosen = (specialList.length > 0 ? specialList : scored).slice(0, 2);
    const driverTitle = chosen
      .map((c) => c.title)
      .filter((v, idx, arr) => v && arr.indexOf(v) === idx)
      .join(' + ');
    const driverAmount = chosen.reduce((s, c) => s.plus(c.absAmt), new Decimal(0));
    const fromPlanGroup = chosen.some((c) => c.isGroup);

    rawDips.push({
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      date: mv.minIntradayDate || mv.endDate,
      netDelta: toMoney2(netDec.lt(0) ? netDec : closeDelta),
      closingBalance: mv.closingBalance,
      minIntradayBalance: mv.minIntradayBalance,
      driverTitle: driverTitle || '大额支出',
      driverAmount: toMoney2(driverAmount),
      fromPlanGroup,
      highlighted: false,
    });
  }

  const maxDipMarkers = horizonMonths <= 36 ? 8 : 4;
  const topDipPeriods = new Set(
    [...rawDips]
      .sort((a, b) => D(b.netDelta).abs().comparedTo(D(a.netDelta).abs()))
      .slice(0, maxDipMarkers)
      .map((d) => d.periodIndex),
  );
  const cashDips: CashDipPoint[] = rawDips.map((d) => ({
    ...d,
    highlighted: topDipPeriods.has(d.periodIndex),
  }));

  // Collect credit card billing-cycle over-limit alerts
  const creditCardAlerts: CreditCardCycleAlert[] = [];
  for (const rec of cardCycleSpend.values()) {
    const limit = D(rec.card.creditLimit || '0');
    if (limit.gt(0) && rec.spend.gt(limit)) {
      creditCardAlerts.push({
        cardId: rec.card.id,
        cardName: rec.card.name,
        repayMonth: rec.repayMonth,
        repayDate: rec.repayDate,
        cycleSpend: toMoney2(rec.spend),
        creditLimit: toMoney2(limit),
        overLimitAmount: toMoney2(rec.spend.minus(limit)),
      });
    }
  }
  creditCardAlerts.sort((a, b) => a.repayDate.localeCompare(b.repayDate));

  const summary: RunSummary = {
    startingCash: toExactStr(D(ledger.startingCash)),
    reserveAmount: toExactStr(reserveAmount),
    reserveCheckFrom,
    globalMinBalance: toExactStr(globalMinBalance),
    globalMinAvailableBuffer: toExactStr(globalMinBalance.minus(reserveAmount)),
    globalMinDate,
    globalMinPeriodIndex,
    globalMinMonthKey,
    absoluteMinBalance: toExactStr(absoluteMinBalance),
    absoluteMinDate,
    absoluteMinPeriodIndex,
    firstNegativeDate,
    firstNegativeBalance: firstNegativeBalance ? toExactStr(firstNegativeBalance) : null,
    prePeriodDays,
    prePeriodSpent: toExactStr(preSpent),
    prePeriodDailyAvg: toExactStr(preSpent.div(prePeriodDays)),
    totalFinancingPrincipal: toExactStr(totalFinancingPrincipal),
    totalFinancingMonthlyPayment: toExactStr(totalFinancingMonthlyPayment),
    totalFinancingInterest: toExactStr(totalFinancingInterest),
    totalCashAdvanceInterest: toExactStr(totalCashAdvanceInterest),
    finalBalance: lastMv.closingBalance,
    finalMonthKey: lastMv.monthKey,
    finalNetWorth: lastMv.endingNetWorth ?? lastMv.closingBalance,
    ...(lastMv.endingFixedAssetsValue ? { finalFixedAssetsValue: lastMv.endingFixedAssetsValue } : {}),
    ...(lastMv.endingHousingFundBalance ? { finalHousingFundBalance: lastMv.endingHousingFundBalance } : {}),
    ...(lastMv.endingLockedLiquidityValue ? { finalLockedLiquidityValue: lastMv.endingLockedLiquidityValue } : {}),
    ...(lastMv.endingLiabilityPrincipal ? { finalLiabilityPrincipal: lastMv.endingLiabilityPrincipal } : {}),
    ...(creditCardAlerts.length > 0 ? { creditCardAlerts } : {}),
    ...(rollingAnchor
      ? {
          rollingAnchorSummary: {
            anchorDate: rollingAnchor.anchorDate,
            actualCash: rollingAnchor.actualCash,
            variance: rollingAnchor.variance,
          },
        }
      : {}),
    investmentSummary,
    checkpoints,
    turningPoints,
    milestones,
    cashDips,
    assumptions,
  };

  // Order columns cleanly: own inflows -> financing inflows -> outflows
  const groupRank: Record<MonthlyColumnMeta['group'], number> = {
    own_inflow: 1,
    financing_inflow: 2,
    outflow: 3,
  };
  const columns = Array.from(columnMap.values()).sort(
    (a, b) => groupRank[a.group] - groupRank[b.group],
  );

  // Stamp source PlanGroup metadata onto emitted cash events for Calendar, Table & Drilldown tagging
  const planGroupById = new Map((ledger.planGroups ?? []).map((g) => [g.id, g]));
  if (planGroupById.size > 0) {
    const entryGroupById = new Map<string, { id: string; name: string }>();
    const entryGroupByCode = new Map<string, { id: string; name: string }>();
    for (const e of entries) {
      if (!e.groupId) continue;
      const grp = planGroupById.get(e.groupId);
      if (!grp) continue;
      entryGroupById.set(e.id, { id: grp.id, name: grp.name });
      entryGroupByCode.set(e.code, { id: grp.id, name: grp.name });
    }
    for (const ev of allEvents) {
      const hit =
        (ev.entryId ? entryGroupById.get(ev.entryId) : undefined) ??
        (ev.entryCode ? entryGroupByCode.get(ev.entryCode) : undefined);
      if (hit) {
        ev.groupId = hit.id;
        ev.groupName = hit.name;
      }
    }
  }

  return {
    paramsHash,
    columns,
    events: allEvents,
    monthlyViews,
    identityCheck,
    summary,
  };
}

// ================= Assumptions Summary Builder =================

function buildAssumptionsSummary(
  prePeriod: PrePeriod,
  entries: Entry[],
  prePeriodDays: number,
): AssumptionsSummary {
  const items: AssumptionItem[] = [];

  // Pre-period item
  const preMissing = !isNonEmptyDecimal(prePeriod.actualSpent);
  const preSpent = D(prePeriod.actualSpent);
  items.push({
    id: `assumption-pre-${prePeriod.id}`,
    targetType: 'pre_period',
    kind: 'pre_period',
    name: `过渡期花费（${prePeriodDays}天）`,
    currentValue: preMissing ? '待填' : `¥${toMoney2(preSpent)}（日均 ¥${toMoney2(preSpent.div(prePeriodDays))}）`,
    confirmedStatus: prePeriod.confirmedStatus,
    missingValue: preMissing,
    impactDescription:
      prePeriod.confirmedStatus === 'assumed'
        ? `区间 0 ~ 1500（临界 1302.38）`
        : '已确认',
    impactMinDelta: prePeriod.confirmedStatus === 'assumed' ? toExactStr(preSpent.minus(1500)) : '0',
    impactMaxDelta: prePeriod.confirmedStatus === 'assumed' ? toExactStr(preSpent) : '0',
    notes: prePeriod.notes,
  });

  for (const entry of entries) {
    if (!entry.isActive) continue;
    let currentValue = '';
    let missingValue = false;
    let impactMin = new Decimal(0);
    let impactMax = new Decimal(0);
    let impactDescription = entry.confirmedStatus === 'confirmed' ? '已确认' : '待确认';

    if (entry.kind === 'income') {
      const p = entry.payload as IncomePayload;
      missingValue = !isNonEmptyDecimal(p.amount);
      currentValue = missingValue
        ? '待填'
        : p.frequency === 'monthly'
          ? `¥${toMoney2(p.amount)}/月`
          : `¥${toMoney2(p.amount)}（一次性）`;
      if (entry.confirmedStatus === 'assumed') {
        if (isNonEmptyDecimal(p.impactMin)) impactMin = D(p.impactMin);
        if (isNonEmptyDecimal(p.impactMax)) impactMax = D(p.impactMax);
        else if (isNonEmptyDecimal(p.potentialAmount)) {
          impactMax = D(p.potentialAmount).minus(D(p.amount));
        }
        impactDescription =
          impactMin.eq(0) && impactMax.eq(0)
            ? '待确认金额或到账时间'
            : `影响 ${impactMin.lt(0) ? toMoney2(impactMin) : `+${toMoney2(impactMin)}`} ~ +${toMoney2(impactMax)}`;
      }
    } else if (entry.kind === 'liability') {
      const p = entry.payload as LiabilityPayload;
      missingValue = !isNonEmptyDecimal(p.monthly) || p.remainingPeriods === null;
      currentValue = missingValue
        ? '待填'
        : `¥${toMoney2(p.monthly)} × ${p.remainingPeriods} 期`;
      if (entry.confirmedStatus === 'assumed' && !missingValue) {
        impactMin = D(p.monthly).neg();
        impactDescription = `变动 1 期影响 ¥${toMoney2(p.monthly)}`;
      }
    } else if (entry.kind === 'recurring') {
      const p = entry.payload as RecurringPayload;
      const eff = getEffectiveRecurringAmount(p);
      missingValue = !isNonEmptyDecimal(p.amount) && !isNonEmptyDecimal(p.lowTierAmount);
      currentValue = missingValue
        ? '待填'
        : p.tierMode
          ? `¥${toMoney2(eff)}/月（${p.tierMode === 'high' ? '高口径' : '低口径'}）`
          : `¥${toMoney2(eff)}/月`;
      if (entry.confirmedStatus === 'assumed' && p.lowTierAmount && p.highTierAmount) {
        const diff = D(p.highTierAmount).minus(D(p.lowTierAmount));
        if (p.tierMode === 'low') {
          impactMin = diff.neg().mul(12);
          impactDescription = `切至高口径多支出 ¥${toMoney2(diff)}/月`;
        } else {
          impactMax = diff.mul(12);
          impactDescription = `切至低口径少支出 ¥${toMoney2(diff)}/月`;
        }
      }
    } else if (entry.kind === 'oneoff') {
      const p = entry.payload as OneoffPayload;
      missingValue = !isNonEmptyDecimal(p.amount);
      currentValue = missingValue ? '待填' : `¥${toMoney2(p.amount)}（${p.date}）`;
      if (entry.confirmedStatus === 'assumed' && !missingValue) {
        impactMin = D(p.amount).mul('-0.2');
        impactMax = D(p.amount).mul('0.2');
        impactDescription = `浮动 ±20%（±¥${toMoney2(D(p.amount).mul('0.2'))}）`;
      }
    } else if (entry.kind === 'financing') {
      const p = entry.payload as FinancingPayload;
      missingValue = !isNonEmptyDecimal(p.principal) || p.periods === null;
      const mp = computeFinancingMonthlyPayment(p);
      currentValue = missingValue
        ? '待填'
        : `提款 ¥${toMoney2(p.principal)} / ${p.periods} 期（月供 ¥${toMoney2(mp)}）`;
      if (entry.confirmedStatus === 'assumed' && !missingValue) {
        impactMin = D(p.principal).neg();
        impactMax = D('5000');
        impactDescription = `提款额度待最终敲定（基准 ¥${toMoney2(p.principal)}）`;
      }
    } else if (entry.kind === 'investment') {
      const p = entry.payload as InvestmentPayload;
      missingValue = !isNonEmptyDecimal(p.amount) && !isNonEmptyDecimal(p.initialPrincipal);
      const rates = computeInvestmentRates(p.returnRate, p.returnRatePeriod);
      currentValue = missingValue
        ? '待填'
        : `¥${toMoney2(D(p.amount))}/${p.frequency === 'yearly' ? '年' : '月'} · 年化 ${rates.effectiveAnnualRatePct}%`;
    } else if (entry.kind === 'reserve') {
      const p = entry.payload as ReservePayload;
      missingValue = !isNonEmptyDecimal(p.amount);
      currentValue = missingValue ? '待填' : `¥${toMoney2(p.amount)}（${p.checkFrom} 起考核）`;
    }

    items.push({
      id: `assumption-entry-${entry.id}`,
      targetType: 'entry',
      entryId: entry.id,
      entryCode: entry.code,
      kind: entry.kind,
      name: entry.name,
      currentValue,
      confirmedStatus: entry.confirmedStatus,
      missingValue,
      impactDescription,
      impactMinDelta: toExactStr(impactMin),
      impactMaxDelta: toExactStr(impactMax),
      notes: entry.notes,
    });
  }

  const assumedItems = items.filter((i) => i.confirmedStatus === 'assumed' || i.missingValue);
  const totalDownsideImpact = assumedItems.reduce(
    (sum, i) => sum.plus(D(i.impactMinDelta)),
    new Decimal(0),
  );
  const totalUpsideImpact = assumedItems.reduce(
    (sum, i) => sum.plus(D(i.impactMaxDelta)),
    new Decimal(0),
  );

  return {
    totalCount: items.length,
    assumedCount: assumedItems.length,
    confirmedCount: items.length - assumedItems.length,
    missingCount: items.filter((i) => i.missingValue).length,
    totalDownsideImpact: toExactStr(totalDownsideImpact),
    totalUpsideImpact: toExactStr(totalUpsideImpact),
    items,
  };
}

// ================= Change Diff (变化点 / 不变点) =================

export function computeChangeSummary(
  prevRunId: string,
  prevRunAt: string,
  prevSummary: RunSummary,
  prevMonthlyViews: MonthlyView[],
  currSummary: RunSummary,
  currMonthlyViews: MonthlyView[],
): ChangeSummary {
  const metricPairs: Array<{ key: string; label: string; before: string | null; after: string | null }> = [
    {
      key: 'prePeriodEnd',
      label: '过渡期期末 / 第 1 月期初',
      before: prevSummary.checkpoints.prePeriodEnd,
      after: currSummary.checkpoints.prePeriodEnd,
    },
    {
      key: 'jan5AfterBills',
      label: '1/5 账单还清后余额',
      before: prevSummary.checkpoints.jan5AfterBills,
      after: currSummary.checkpoints.jan5AfterBills,
    },
    {
      key: 'month1CashAdvance',
      label: '第 1 月信用卡取现',
      before: prevSummary.checkpoints.month1CashAdvance,
      after: currSummary.checkpoints.month1CashAdvance,
    },
    {
      key: 'month1CreditCardUsage',
      label: '第 1 月信用卡总占用',
      before: prevSummary.checkpoints.month1CreditCardUsage,
      after: currSummary.checkpoints.month1CreditCardUsage,
    },
    {
      key: 'globalMinBalance',
      label: `全程最低余额（${currSummary.globalMinDate}）`,
      before: prevSummary.globalMinBalance,
      after: currSummary.globalMinBalance,
    },
    {
      key: 'globalMinAvailableBuffer',
      label: '全程最低可动用缓冲（斩杀线）',
      before: prevSummary.globalMinAvailableBuffer,
      after: currSummary.globalMinAvailableBuffer,
    },
    {
      key: 'steadyMonthlySurplusFirst12',
      label: '前 12 月稳态月结余',
      before: prevSummary.checkpoints.steadyMonthlySurplusFirst12,
      after: currSummary.checkpoints.steadyMonthlySurplusFirst12,
    },
    {
      key: 'month12End',
      label: '第 12 月月末余额',
      before: prevSummary.checkpoints.month12End,
      after: currSummary.checkpoints.month12End,
    },
    {
      key: 'month13End',
      label: '第 13 月月末余额',
      before: prevSummary.checkpoints.month13End,
      after: currSummary.checkpoints.month13End,
    },
    {
      key: 'month14End',
      label: '第 14 月月末余额',
      before: prevSummary.checkpoints.month14End,
      after: currSummary.checkpoints.month14End,
    },
    {
      key: 'finalBalance',
      label: `期末余额（${currSummary.finalMonthKey}）`,
      before: prevSummary.finalBalance,
      after: currSummary.finalBalance,
    },
    ...(prevSummary.investmentSummary?.hasInvestments || currSummary.investmentSummary?.hasInvestments
      ? [
          {
            key: 'investmentEndingBalance',
            label: `期末投资市值（${currSummary.finalMonthKey}）`,
            before: prevSummary.investmentSummary?.totalEndingBalance ?? '0',
            after: currSummary.investmentSummary?.totalEndingBalance ?? '0',
          },
          {
            key: 'finalNetWorth',
            label: `期末净资产（${currSummary.finalMonthKey}）`,
            before: prevSummary.finalNetWorth ?? prevSummary.finalBalance,
            after: currSummary.finalNetWorth ?? currSummary.finalBalance,
          },
        ]
      : []),
  ];

  const changedItems: ChangeDiffItem[] = [];
  const unchangedItems: Array<{ key: string; label: string; value: string }> = [];

  for (const pair of metricPairs) {
    if (pair.before === null && pair.after === null) continue;
    const b = D(pair.before);
    const a = D(pair.after);
    const delta = a.minus(b);
    if (delta.abs().gte(new Decimal('0.005'))) {
      changedItems.push({
        key: pair.key,
        label: pair.label,
        before: toMoney2(b),
        after: toMoney2(a),
        delta: toMoney2(delta),
      });
    } else {
      unchangedItems.push({
        key: pair.key,
        label: pair.label,
        value: toMoney2(a),
      });
    }
  }

  const changedMonths: ChangeSummary['changedMonths'] = [];
  const unchangedIndices: number[] = [];
  const maxLen = Math.max(prevMonthlyViews.length, currMonthlyViews.length);
  for (let i = 0; i < maxLen; i++) {
    const pm = prevMonthlyViews[i];
    const cm = currMonthlyViews[i];
    if (!pm || !cm) continue;
    const delta = D(cm.closingBalance).minus(D(pm.closingBalance));
    if (delta.abs().gte(new Decimal('0.005'))) {
      changedMonths.push({
        periodIndex: cm.periodIndex,
        monthKey: cm.monthKey,
        label: cm.label,
        beforeClosing: toMoney2(pm.closingBalance),
        afterClosing: toMoney2(cm.closingBalance),
        delta: toMoney2(delta),
      });
    } else {
      unchangedIndices.push(cm.periodIndex);
    }
  }

  let unchangedMonthRangeLabel: string | null = null;
  if (unchangedIndices.length > 0) {
    const first = unchangedIndices[0];
    const last = unchangedIndices[unchangedIndices.length - 1];
    if (unchangedIndices.length === currMonthlyViews.length) {
      unchangedMonthRangeLabel = '全部期数余额未发生变化';
    } else if (first === 0 && last === unchangedIndices.length - 1) {
      unchangedMonthRangeLabel =
        last === 0 ? '过渡期保持不变' : `过渡期及第 1–${last} 期余额保持不变`;
    } else {
      unchangedMonthRangeLabel = `共 ${unchangedIndices.length} 期余额保持不变`;
    }
  }

  return {
    previousRunId: prevRunId,
    previousRunAt: prevRunAt,
    hasChanges: changedItems.length > 0 || changedMonths.length > 0,
    changedItems,
    unchangedItems,
    changedMonths,
    unchangedMonthRangeLabel,
  };
}

// ================= Sensitivity Scanner =================

export type SensitivityParamKey =
  | 'pre_period_spent'
  | 'financing_principal'
  | 'living_amount'
  | 'housing_fund'
  | 'bonus_13'
  | 'reserve_amount';

const SENSITIVITY_META: Record<
  SensitivityParamKey,
  { label: string; unit: string; defaultValues: string[] }
> = {
  pre_period_spent: {
    label: '过渡期花费 X',
    unit: '元',
    defaultValues: ['0', '300', '513', '800', '1000', '1200', '1302.38', '1500'],
  },
  financing_principal: {
    label: '融资提款额度',
    unit: '元',
    defaultValues: ['0', '5000', '8000', '10000', '12000', '15000', '20000'],
  },
  living_amount: {
    label: '月生活费口径',
    unit: '元/月',
    defaultValues: ['1000', '1400', '1700', '2100', '2500', '3000'],
  },
  housing_fund: {
    label: '1 月公积金提取',
    unit: '元',
    defaultValues: ['0', '510', '1020', '1530', '2040', '2550'],
  },
  bonus_13: {
    label: '13 薪到账金额',
    unit: '元',
    defaultValues: ['0', '5000', '10000', '13095'],
  },
  reserve_amount: {
    label: '锁定备用金',
    unit: '元',
    defaultValues: ['0', '1000', '1500', '2000', '3000', '5000'],
  },
};

function buildOverrideForParam(
  param: SensitivityParamKey,
  value: string,
): ScenarioOverrides {
  switch (param) {
    case 'pre_period_spent':
      return { prePeriodOverrides: { actualSpent: value } };
    case 'financing_principal':
      return {
        entryOverrides: [
          { entryCode: 'financing_loan', payloadPatch: { principal: value } },
        ],
      };
    case 'living_amount':
      return {
        entryOverrides: [
          {
            entryCode: 'living',
            payloadPatch: { amount: value, tierMode: undefined },
          },
        ],
      };
    case 'housing_fund':
      return {
        entryOverrides: [
          { entryCode: 'housing_fund', payloadPatch: { amount: value } },
        ],
      };
    case 'bonus_13':
      return {
        entryOverrides: [
          { entryCode: 'bonus_13', payloadPatch: { amount: value } },
        ],
      };
    case 'reserve_amount':
      return {
        entryOverrides: [
          { entryCode: 'reserve_main', payloadPatch: { amount: value } },
        ],
      };
  }
}

export function runSensitivityAnalysis(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  param: SensitivityParamKey,
  values?: string[],
  baseOverrides?: ScenarioOverrides | null,
): SensitivityResult {
  const meta = SENSITIVITY_META[param];
  const appliedBase = applyScenarioOverrides(baseLedger, basePrePeriod, baseEntries, baseOverrides);
  const scanValues =
    values && values.length > 0
      ? values
      : param === 'pre_period_spent' && appliedBase.prePeriod.sensitivityValues.length > 0
        ? appliedBase.prePeriod.sensitivityValues
        : meta.defaultValues;

  const preDays = Math.max(1, diffDays(appliedBase.prePeriod.startDate, appliedBase.prePeriod.endDate));

  // Resolve current value
  let currentValue = '0';
  if (param === 'pre_period_spent') {
    currentValue = appliedBase.prePeriod.actualSpent ?? '0';
  } else if (param === 'financing_principal') {
    const e = appliedBase.entries.find((x) => x.code === 'financing_loan');
    currentValue = e ? (e.payload as FinancingPayload).principal ?? '0' : '0';
  } else if (param === 'living_amount') {
    const e = appliedBase.entries.find((x) => x.code === 'living');
    currentValue = e ? toExactStr(getEffectiveRecurringAmount(e.payload as RecurringPayload)) : '0';
  } else if (param === 'housing_fund') {
    const e = appliedBase.entries.find((x) => x.code === 'housing_fund');
    currentValue = e ? (e.payload as IncomePayload).amount ?? '0' : '0';
  } else if (param === 'bonus_13') {
    const e = appliedBase.entries.find((x) => x.code === 'bonus_13');
    currentValue = e ? (e.payload as IncomePayload).amount ?? '0' : '0';
  } else if (param === 'reserve_amount') {
    const e =
      appliedBase.entries.find((x) => x.code === 'reserve_main') ??
      appliedBase.entries.find((x) => x.kind === 'reserve' && x.isActive);
    currentValue = e ? (e.payload as ReservePayload).amount ?? '0' : '0';
  }

  const evalValue = (val: string): CalculationResult => {
    let ov = buildOverrideForParam(param, val);
    if (param === 'reserve_amount') {
      const targetRes =
        appliedBase.entries.find((x) => x.code === 'reserve_main') ??
        appliedBase.entries.find((x) => x.kind === 'reserve' && x.isActive);
      if (targetRes) {
        ov = {
          entryOverrides: [{ entryId: targetRes.id, payloadPatch: { amount: val } }],
        };
      }
    }
    return calculateCashflow(appliedBase.ledger, appliedBase.prePeriod, appliedBase.entries, {
      overrides: ov,
    });
  };

  const points: SensitivityPoint[] = scanValues.map((val) => {
    const res = evalValue(val);
    const jan5 = res.summary.checkpoints.jan5AfterBills;
    return {
      value: val,
      label: `${val} ${meta.unit}`,
      dailyAvg:
        param === 'pre_period_spent' ? toMoney2(D(val).div(preDays)) : undefined,
      jan5AfterBills: jan5,
      month1CashAdvance: res.summary.checkpoints.month1CashAdvance,
      month3End: res.summary.checkpoints.month3End,
      month3AvailableBuffer: res.summary.checkpoints.month3AvailableBuffer,
      globalMinBalance: res.summary.globalMinBalance,
      globalMinAvailableBuffer: res.summary.globalMinAvailableBuffer,
      globalMinDate: res.summary.globalMinDate,
      finalBalance: res.summary.finalBalance,
      breachesZero:
        res.summary.firstNegativeDate !== null ||
        (jan5 !== null && D(jan5).lt(0)),
      breachesReserve: D(res.summary.globalMinAvailableBuffer).lt(0),
      identityPassed: res.identityCheck.passed,
    };
  });

  // Compute exact critical threshold
  let criticalValue: string | null = null;
  let criticalDailyAvg: string | null = null;
  let criticalDescription: string | null = null;

  if (param === 'pre_period_spent') {
    // Exact threshold where 1/5 after bills === 0.00
    const atZero = evalValue('0');
    const jan5AtZero = atZero.summary.checkpoints.jan5AfterBills;
    if (jan5AtZero !== null && D(jan5AtZero).gte(0)) {
      const crit = D(jan5AtZero);
      criticalValue = toMoney2(crit);
      criticalDailyAvg = toMoney2(crit.div(preDays));
      criticalDescription = `1/5 账单还清临界值：过渡期花费 ≤ ¥${criticalValue}（日均 ¥${criticalDailyAvg}），超过该值则 1/5 当日即穿底。`;
    }
  } else if (param === 'financing_principal') {
    // Binary search minimum financing principal where globalMinAvailableBuffer >= 0
    let lo = new Decimal(0);
    let hi = new Decimal(50000);
    if (D(evalValue('0').summary.globalMinAvailableBuffer).lt(0) && D(evalValue('50000').summary.globalMinAvailableBuffer).gte(0)) {
      for (let iter = 0; iter < 30; iter++) {
        const mid = lo.plus(hi).div(2);
        const buf = D(evalValue(mid.toFixed(4)).summary.globalMinAvailableBuffer);
        if (buf.gte(0)) hi = mid;
        else lo = mid;
      }
      criticalValue = toMoney2(hi);
      criticalDescription = `维持全程可动用缓冲 ≥ 0（不跌破备用金线）的最低提款额为 ¥${criticalValue}。`;
    }
  } else if (param === 'living_amount') {
    // Binary search max monthly living amount where globalMinAvailableBuffer >= 0
    let lo = new Decimal(0);
    let hi = new Decimal(10000);
    if (D(evalValue('0').summary.globalMinAvailableBuffer).gte(0) && D(evalValue('10000').summary.globalMinAvailableBuffer).lt(0)) {
      for (let iter = 0; iter < 30; iter++) {
        const mid = lo.plus(hi).div(2);
        const buf = D(evalValue(mid.toFixed(4)).summary.globalMinAvailableBuffer);
        if (buf.gte(0)) lo = mid;
        else hi = mid;
      }
      criticalValue = toMoney2(lo);
      criticalDescription = `维持全程可动用缓冲 ≥ 0 的月生活费上限为 ¥${criticalValue}/月。`;
    }
  } else if (param === 'housing_fund') {
    // Exact housing fund needed to eliminate Month 1 cash advance completely
    const atZero = evalValue('0');
    const caAtZero = D(atZero.summary.checkpoints.month1CashAdvance);
    if (caAtZero.gt(0)) {
      criticalValue = toMoney2(caAtZero);
      criticalDescription = `1 月公积金提取达到 ¥${criticalValue} 时，第 1 月取现降为 ¥0.00（信用卡仅剩消费刷卡）。`;
    }
  } else if (param === 'reserve_amount') {
    const base = evalValue('0');
    criticalValue = toMoney2(D(base.summary.globalMinBalance));
    criticalDescription = `全程最低余额为 ¥${criticalValue}，备用金设高于此值将在 ${base.summary.globalMinDate} 跌破底线。`;
  }

  return {
    param,
    paramLabel: meta.label,
    unit: meta.unit,
    currentValue: toMoney2(currentValue),
    criticalValue,
    criticalDailyAvg,
    criticalDescription,
    points,
  };
}

/**
 * Universal single-entry sensitivity scanner: works on ANY active entry in any user ledger
 * (project bonus, lottery/windfall, salary, rent, installment, one-off purchase, loan, DCA, or reserve).
 */
export function runEntrySensitivityAnalysis(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  entryId: string,
  values?: string[],
  baseOverrides?: ScenarioOverrides | null,
): SensitivityResult | null {
  const appliedBase = applyScenarioOverrides(baseLedger, basePrePeriod, baseEntries, baseOverrides);
  const target = appliedBase.entries.find((e) => e.id === entryId);
  if (!target) return null;

  let currentNum = new Decimal(0);
  let unit = '元';
  let isInflow = false;

  const makeOverride = (val: string): ScenarioOverrides => {
    if (target.kind === 'income') {
      return { entryOverrides: [{ entryId: target.id, payloadPatch: { amount: val } }] };
    }
    if (target.kind === 'liability') {
      return { entryOverrides: [{ entryId: target.id, payloadPatch: { monthly: val } }] };
    }
    if (target.kind === 'recurring') {
      return {
        entryOverrides: [
          { entryId: target.id, payloadPatch: { amount: val, tierMode: undefined } },
        ],
      };
    }
    if (target.kind === 'oneoff') {
      return {
        entryOverrides: [
          { entryId: target.id, payloadPatch: { amount: val, milestones: undefined } },
        ],
      };
    }
    if (target.kind === 'financing') {
      return { entryOverrides: [{ entryId: target.id, payloadPatch: { principal: val } }] };
    }
    if (target.kind === 'investment') {
      const p = target.payload as InvestmentPayload;
      if (p.contributionMode === 'surplus_pct' || p.contributionMode === 'excess_cash_pct') {
        return { entryOverrides: [{ entryId: target.id, payloadPatch: { surplusPct: val } }] };
      }
      return { entryOverrides: [{ entryId: target.id, payloadPatch: { amount: val } }] };
    }
    return { entryOverrides: [{ entryId: target.id, payloadPatch: { amount: val } }] };
  };

  if (target.kind === 'income') {
    const p = target.payload as IncomePayload;
    currentNum = D(p.amount ?? p.potentialAmount ?? '0');
    unit = p.frequency === 'monthly' ? '元/月' : '元';
    isInflow = true;
  } else if (target.kind === 'liability') {
    const p = target.payload as LiabilityPayload;
    currentNum = D(p.monthly ?? '0');
    unit = '元/月';
  } else if (target.kind === 'recurring') {
    const p = target.payload as RecurringPayload;
    currentNum = getEffectiveRecurringAmount(p);
    unit = (p.frequency ?? 'monthly') === 'monthly' ? '元/月' : '元';
  } else if (target.kind === 'oneoff') {
    const p = target.payload as OneoffPayload;
    if (p.milestones && p.milestones.length > 0) {
      currentNum = p.milestones.reduce((s, m) => s.plus(D(m.amount)), new Decimal(0));
    } else {
      currentNum = D(p.amount ?? '0');
    }
    unit = '元';
  } else if (target.kind === 'financing') {
    const p = target.payload as FinancingPayload;
    currentNum = D(p.principal ?? '0');
    unit = '元';
    isInflow = true;
  } else if (target.kind === 'investment') {
    const p = target.payload as InvestmentPayload;
    if (p.contributionMode === 'surplus_pct' || p.contributionMode === 'excess_cash_pct') {
      currentNum = D(p.surplusPct ?? '50');
      unit = '%';
    } else {
      currentNum = D(p.amount ?? '0');
      unit = p.frequency === 'yearly' ? '元/年' : '元/月';
    }
  } else {
    const p = target.payload as ReservePayload;
    currentNum = D(p.amount ?? '0');
    unit = '元';
  }

  let scanValues: string[];
  if (values && values.length > 0) {
    scanValues = values;
  } else if (unit === '%') {
    const pts = new Set(['0', '10', '20', '30', '50', '70', '100', currentNum.toDecimalPlaces(0).toFixed(0)]);
    scanValues = Array.from(pts)
      .filter((v) => Number(v) >= 0 && Number(v) <= 100)
      .sort((a, b) => Number(a) - Number(b));
  } else if (currentNum.lte(0)) {
    scanValues = ['0', '1000', '3000', '5000', '10000', '20000', '50000'];
  } else {
    const rawPts = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((mult) => {
      if (mult === 1) return currentNum.toDecimalPlaces(2);
      const raw = currentNum.mul(mult);
      if (raw.gte(10000)) return raw.div(500).toDecimalPlaces(0).mul(500);
      if (raw.gte(1000)) return raw.div(100).toDecimalPlaces(0).mul(100);
      if (raw.gte(100)) return raw.div(10).toDecimalPlaces(0).mul(10);
      return raw.toDecimalPlaces(0);
    });
    const unique = new Map<string, Decimal>();
    for (const pt of rawPts) {
      const key = toMoney2(pt);
      if (!unique.has(key)) unique.set(key, pt);
    }
    scanValues = Array.from(unique.values())
      .sort((a, b) => a.comparedTo(b))
      .map((d) => (d.isInteger() ? d.toFixed(0) : toMoney2(d)));
  }

  const evalValue = (val: string): CalculationResult =>
    calculateCashflow(appliedBase.ledger, appliedBase.prePeriod, appliedBase.entries, {
      overrides: makeOverride(val),
    });

  const points: SensitivityPoint[] = scanValues.map((val) => {
    const res = evalValue(val);
    const jan5 = res.summary.checkpoints.jan5AfterBills;
    return {
      value: val,
      label: `${val} ${unit}`,
      jan5AfterBills: jan5,
      month1CashAdvance: res.summary.checkpoints.month1CashAdvance,
      month3End: res.summary.checkpoints.month3End,
      month3AvailableBuffer: res.summary.checkpoints.month3AvailableBuffer,
      globalMinBalance: res.summary.globalMinBalance,
      globalMinAvailableBuffer: res.summary.globalMinAvailableBuffer,
      globalMinDate: res.summary.globalMinDate,
      finalBalance: res.summary.finalBalance,
      breachesZero:
        res.summary.firstNegativeDate !== null ||
        (jan5 !== null && D(jan5).lt(0)),
      breachesReserve: D(res.summary.globalMinAvailableBuffer).lt(0),
      identityPassed: res.identityCheck.passed,
    };
  });

  // Binary search critical break-even threshold where globalMinAvailableBuffer crosses 0
  let criticalValue: string | null = null;
  let criticalDescription: string | null = null;
  if (target.kind === 'reserve') {
    const base = evalValue('0');
    criticalValue = toMoney2(D(base.summary.globalMinBalance));
    criticalDescription = `全程最低余额为 ¥${criticalValue}，备用金设高于此值将在 ${base.summary.globalMinDate} 跌破底线。`;
  } else {
    const hiBound = Decimal.max(currentNum.mul(3), new Decimal(50000));
    const atZeroBuf = D(evalValue('0').summary.globalMinAvailableBuffer);
    const atHiBuf = D(evalValue(hiBound.toFixed(2)).summary.globalMinAvailableBuffer);
    if (isInflow && atZeroBuf.lt(0) && atHiBuf.gte(0)) {
      let lo = new Decimal(0);
      let hi = hiBound;
      for (let iter = 0; iter < 28; iter++) {
        const mid = lo.plus(hi).div(2);
        if (D(evalValue(mid.toFixed(4)).summary.globalMinAvailableBuffer).gte(0)) hi = mid;
        else lo = mid;
      }
      criticalValue = toMoney2(hi);
      criticalDescription = `维持全程不跌破备用金线，${target.name} 至少需要达到 ¥${criticalValue}。`;
    } else if (!isInflow && atZeroBuf.gte(0) && atHiBuf.lt(0)) {
      let lo = new Decimal(0);
      let hi = hiBound;
      for (let iter = 0; iter < 28; iter++) {
        const mid = lo.plus(hi).div(2);
        if (D(evalValue(mid.toFixed(4)).summary.globalMinAvailableBuffer).gte(0)) lo = mid;
        else hi = mid;
      }
      criticalValue = toMoney2(lo);
      criticalDescription = `维持全程不跌破备用金线，${target.name} 最高可承受 ¥${criticalValue}。`;
    }
  }

  return {
    param: `entry:${target.id}`,
    paramLabel: target.name,
    unit,
    currentValue: toMoney2(currentNum),
    criticalValue,
    criticalDailyAvg: null,
    criticalDescription,
    points,
  };
}

// ================= Scenario Comparison =================

export function compareScenarios(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  scenarios: Scenario[],
): ScenarioCompareItem[] {
  const results = scenarios.map((sc) => {
    const calc = calculateCashflow(baseLedger, basePrePeriod, baseEntries, { scenario: sc });
    return { sc, calc };
  });

  const baseline = results.find((r) => r.sc.isBaseline) ?? results[0];
  const baseMinBuf = baseline ? D(baseline.calc.summary.globalMinAvailableBuffer) : new Decimal(0);
  const baseInterest = baseline
    ? D(baseline.calc.summary.totalFinancingInterest).plus(
        D(baseline.calc.summary.totalCashAdvanceInterest),
      )
    : new Decimal(0);
  const baseFinal = baseline ? D(baseline.calc.summary.finalBalance) : new Decimal(0);

  return results.map(({ sc, calc }) => {
    const totalInt = D(calc.summary.totalFinancingInterest).plus(
      D(calc.summary.totalCashAdvanceInterest),
    );
    const keyMonths: Record<string, string> = {};
    for (const idx of [1, 2, 3, 12, 13, 14, 26]) {
      const mv = calc.monthlyViews[idx];
      if (mv) keyMonths[`M${idx}`] = toMoney2(mv.closingBalance);
    }
    return {
      scenarioId: sc.id,
      scenarioName: sc.name,
      isBaseline: sc.isBaseline,
      monthlyPayment: toMoney2(calc.summary.totalFinancingMonthlyPayment),
      totalInterest: toMoney2(totalInt),
      globalMinBalance: toMoney2(calc.summary.globalMinBalance),
      globalMinDate: calc.summary.globalMinDate,
      globalMinAvailableBuffer: toMoney2(calc.summary.globalMinAvailableBuffer),
      steadyMonthlySurplusFirst12: calc.summary.checkpoints.steadyMonthlySurplusFirst12
        ? toMoney2(calc.summary.checkpoints.steadyMonthlySurplusFirst12)
        : null,
      keyMonthBalances: keyMonths,
      deltaVsBaseline: {
        globalMinAvailableBuffer: toMoney2(
          D(calc.summary.globalMinAvailableBuffer).minus(baseMinBuf),
        ),
        totalInterest: toMoney2(totalInt.minus(baseInterest)),
        finalBalance: toMoney2(D(calc.summary.finalBalance).minus(baseFinal)),
      },
      identityPassed: calc.identityCheck.passed,
    };
  });
}

// ================= Early Settlement Calculator =================

function solveMonthlyIrr(principal: Decimal, monthlyPayment: Decimal, periods: number): Decimal {
  // Find monthly interest rate r such that principal = monthlyPayment * (1 - (1+r)^-n) / r
  let lo = new Decimal(0.000001);
  let hi = new Decimal(0.2);
  for (let i = 0; i < 60; i++) {
    const mid = lo.plus(hi).div(2);
    const factor = new Decimal(1).minus(mid.plus(1).pow(-periods)).div(mid);
    const pv = monthlyPayment.mul(factor);
    if (pv.gt(principal)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo.plus(hi).div(2);
}

export function calculateEarlySettlement(
  calc: CalculationResult,
  entries: Entry[],
  financingEntryId: string,
  targetMonthKey: string,
): EarlySettlementQuote | null {
  const entry = entries.find(
    (e) =>
      e.kind === 'financing' &&
      (e.id === financingEntryId || e.code === financingEntryId),
  );
  if (!entry) return null;

  const p = entry.payload as FinancingPayload;
  const principal = D(p.principal);
  const periods = p.periods ?? 0;
  if (principal.lte(0) || periods <= 0) return null;

  const mv = calc.monthlyViews.find((m) => m.monthKey === targetMonthKey);
  if (!mv) return null;

  const monthlyPay = computeFinancingMonthlyPayment(p);
  const totalScheduled = monthlyPay.mul(periods);
  const totalInterest = totalScheduled.minus(principal);

  const rawPaid = monthDiff(p.firstPaymentMonth, targetMonthKey) + 1;
  const periodsPaid = Math.max(0, Math.min(periods, rawPaid));
  const periodsRemaining = periods - periodsPaid;

  let remainingPrincipal = new Decimal(0);
  let paidInterest = new Decimal(0);
  let savedInterest = new Decimal(0);
  const penaltyRate = D(p.earlySettlement?.penaltyRate ?? '0');

  if (p.earlySettlement?.mode === 'equal_installment_irr') {
    const r = solveMonthlyIrr(principal, monthlyPay, periods);
    let rem = principal;
    for (let k = 1; k <= periodsPaid; k++) {
      const interestK = rem.mul(r);
      const principalK = monthlyPay.minus(interestK);
      paidInterest = paidInterest.plus(interestK);
      rem = rem.minus(principalK);
    }
    remainingPrincipal = rem.gt(0) ? rem : new Decimal(0);
    const remainingTotalScheduled = monthlyPay.mul(periodsRemaining);
    const penalty = remainingPrincipal.mul(penaltyRate);
    savedInterest = remainingTotalScheduled.minus(remainingPrincipal).minus(penalty);
  } else if (p.earlySettlement?.mode === 'full_remaining') {
    remainingPrincipal = monthlyPay.mul(periodsRemaining);
    paidInterest = totalInterest.mul(periodsPaid).div(periods);
    savedInterest = new Decimal(0);
  } else {
    // linear_principal_waive_interest (default)
    remainingPrincipal = principal.mul(periodsRemaining).div(periods);
    paidInterest = totalInterest.mul(periodsPaid).div(periods);
    const penalty = remainingPrincipal.mul(penaltyRate);
    savedInterest = totalInterest.mul(periodsRemaining).div(periods).minus(penalty);
  }

  const penaltyAmount =
    p.earlySettlement?.mode === 'full_remaining'
      ? new Decimal(0)
      : remainingPrincipal.mul(penaltyRate);
  const totalPayoffNeeded = remainingPrincipal.plus(penaltyAmount);
  const monthEndBalanceBefore = D(mv.closingBalance);
  const balanceAfterSettlement = monthEndBalanceBefore.minus(totalPayoffNeeded);
  const reserve = D(mv.reserveAmount);
  const availableBufferAfterSettlement = balanceAfterSettlement.minus(reserve);

  return {
    financingEntryId: entry.id,
    financingName: entry.name,
    targetMonthKey,
    targetPeriodIndex: mv.periodIndex,
    periodsPaid,
    periodsRemaining,
    originalPrincipal: toMoney2(principal),
    remainingPrincipal: toMoney2(remainingPrincipal),
    penaltyAmount: toMoney2(penaltyAmount),
    totalPayoffNeeded: toMoney2(totalPayoffNeeded),
    monthEndBalanceBefore: toMoney2(monthEndBalanceBefore),
    balanceAfterSettlement: toMoney2(balanceAfterSettlement),
    availableBufferAfterSettlement: toMoney2(availableBufferAfterSettlement),
    paidInterest: toMoney2(paidInterest),
    savedInterest: toMoney2(savedInterest),
    feasibleWithoutBreachingReserve: availableBufferAfterSettlement.gte(0),
    feasibleWithoutNegative: balanceAfterSettlement.gte(0),
    mode: p.earlySettlement?.mode ?? 'linear_principal_waive_interest',
  };
}

// ================= Day View (日内时点视图) =================

export function getDayView(calc: CalculationResult, date: string): DayViewResponse {
  const dayEvents = calc.events.filter((e) => e.date === date);
  const priorEvents = calc.events.filter((e) => e.date < date);

  const opening =
    priorEvents.length > 0
      ? D(priorEvents[priorEvents.length - 1].balanceAfter)
      : D(calc.summary.startingCash);

  let totalInflow = new Decimal(0);
  let totalOutflow = new Decimal(0);
  for (const ev of dayEvents) {
    if (ev.flowType === 'own_inflow' || ev.flowType === 'financing_inflow') {
      totalInflow = totalInflow.plus(D(ev.amount));
    } else {
      totalOutflow = totalOutflow.plus(D(ev.amount));
    }
  }
  const closing = opening.plus(totalInflow).minus(totalOutflow);

  const mv =
    calc.monthlyViews.find((m) => date >= m.startDate && date <= m.endDate) ??
    calc.monthlyViews[0];

  const reserve = D(calc.summary.reserveAmount);
  const reserveCheckActive = calc.summary.reserveCheckFrom
    ? date >= calc.summary.reserveCheckFrom
    : false;

  return {
    date,
    periodIndex: mv.periodIndex,
    monthKey: mv.monthKey,
    openingBalance: toMoney2(opening),
    closingBalance: toMoney2(closing),
    totalInflow: toMoney2(totalInflow),
    totalOutflow: toMoney2(totalOutflow),
    netDelta: toMoney2(totalInflow.minus(totalOutflow)),
    reserveAmount: toMoney2(reserve),
    reserveCheckActive,
    availableBuffer: toMoney2(closing.minus(reserve)),
    events: dayEvents,
  };
}

// ================= Probability & Decision Branch Engine =================

export function resolveEntryBranchMode(entry: Entry): EntryBranchMode {
  if (entry.branchMode === 'choice') return 'choice';
  if (entry.branchMode === 'certain') return 'certain';
  if (entry.branchMode === 'probability') return 'probability';
  if (entry.probability !== undefined && entry.probability !== null && entry.probability < 100) {
    return 'probability';
  }
  return 'certain';
}

function extractProbabilityFactor(entry: Entry): ProbabilityFactor | null {
  if (!entry.isActive || entry.kind === 'reserve') return null;
  const mode = resolveEntryBranchMode(entry);
  if (mode === 'certain') return null;

  let clamped = 50;
  if (mode === 'probability') {
    const prob = entry.probability;
    if (prob === undefined || prob === null) return null;
    clamped = Math.max(0, Math.min(100, Math.round(prob)));
    if (clamped >= 100) return null;
  }

  let occursAmount = '0';
  let altAmount = entry.altAmount ?? '0';
  let direction: 'inflow' | 'outflow' = 'outflow';

  if (entry.kind === 'income') {
    const p = entry.payload as IncomePayload;
    direction = 'inflow';
    occursAmount =
      isNonEmptyDecimal(p.amount) && D(p.amount).gt(0)
        ? String(p.amount)
        : isNonEmptyDecimal(p.potentialAmount)
          ? String(p.potentialAmount)
          : '0';
  } else if (entry.kind === 'financing') {
    const p = entry.payload as FinancingPayload;
    direction = 'inflow';
    occursAmount = isNonEmptyDecimal(p.principal) ? String(p.principal) : '0';
  } else if (entry.kind === 'liability') {
    const p = entry.payload as LiabilityPayload;
    direction = 'outflow';
    occursAmount = isNonEmptyDecimal(p.monthly) ? String(p.monthly) : '0';
  } else if (entry.kind === 'recurring') {
    const p = entry.payload as RecurringPayload;
    direction = 'outflow';
    if (p.subKind === 'living' && p.highTierAmount && p.lowTierAmount && entry.altAmount == null) {
      occursAmount = String(p.highTierAmount);
      altAmount = String(p.lowTierAmount);
    } else {
      occursAmount = toExactStr(getEffectiveRecurringAmount(p));
    }
  } else if (entry.kind === 'oneoff') {
    const p = entry.payload as OneoffPayload;
    direction = 'outflow';
    if (p.milestones && p.milestones.length > 0) {
      const total = p.milestones.reduce((s, m) => s.plus(D(m.amount)), new Decimal(0));
      occursAmount = toExactStr(total);
    } else {
      occursAmount = isNonEmptyDecimal(p.amount) ? String(p.amount) : '0';
    }
  } else if (entry.kind === 'investment') {
    const p = entry.payload as InvestmentPayload;
    direction = 'outflow';
    if (p.contributionMode === 'surplus_pct' || p.contributionMode === 'excess_cash_pct') {
      occursAmount = isNonEmptyDecimal(p.surplusPct) ? String(p.surplusPct) : '0';
    } else {
      occursAmount = isNonEmptyDecimal(p.amount) ? String(p.amount) : '0';
    }
  }

  if (D(occursAmount).eq(D(altAmount))) return null;

  return {
    entryId: entry.id,
    entryCode: entry.code,
    name: entry.name,
    kind: entry.kind,
    branchMode: mode,
    probability: clamped,
    occursAmount,
    altAmount,
    direction,
  };
}

function applyFactorDecision(entry: Entry, factor: ProbabilityFactor, occurs: boolean): Entry {
  const clone = structuredClone(entry);
  const chosen = occurs ? factor.occursAmount : factor.altAmount;
  if (clone.kind === 'income') {
    (clone.payload as IncomePayload).amount = chosen;
  } else if (clone.kind === 'financing') {
    (clone.payload as FinancingPayload).principal = chosen;
  } else if (clone.kind === 'liability') {
    (clone.payload as LiabilityPayload).monthly = chosen;
  } else if (clone.kind === 'recurring') {
    const p = clone.payload as RecurringPayload;
    p.amount = chosen;
    p.tierMode = undefined;
  } else if (clone.kind === 'oneoff') {
    const p = clone.payload as OneoffPayload;
    if (p.milestones && p.milestones.length > 0) {
      if (!occurs && D(chosen).isZero()) {
        p.milestones = [];
        p.amount = '0';
      } else {
        const origTotal = p.milestones.reduce((s, m) => s.plus(D(m.amount)), new Decimal(0));
        if (origTotal.gt(0)) {
          const ratio = D(chosen).div(origTotal);
          p.milestones = p.milestones.map((m) => ({
            ...m,
            amount: toExactStr(D(m.amount).mul(ratio)),
          }));
        }
        p.amount = chosen;
      }
    } else {
      p.amount = chosen;
    }
  } else if (clone.kind === 'investment') {
    const p = clone.payload as InvestmentPayload;
    if (p.contributionMode === 'surplus_pct' || p.contributionMode === 'excess_cash_pct') {
      p.surplusPct = chosen;
    } else {
      p.amount = chosen;
    }
  }
  return clone;
}

/**
 * Computes exact probability branches across all probabilistic entries (0 < p < 100).
 * Enumerates up to 2^6 = 64 exact branches in milliseconds for smooth real-time UI dragging.
 */
export function calculateProbabilityBranches(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  options?: {
    scenario?: Scenario | null;
    overrides?: ScenarioOverrides | null;
    baseCalc?: CalculationResult;
  },
): ProbabilityBranchReport {
  const applied = applyScenarioOverrides(
    baseLedger,
    basePrePeriod,
    baseEntries,
    options?.overrides ?? options?.scenario?.overrides ?? null,
  );
  const { ledger, prePeriod, entries: rawEntries } = applied;
  const entries = applyPlanGroupFilter(ledger, rawEntries);

  // Separate 0%-probability items (deterministic altAmount) from active branching factors (choice + 1..99% probability)
  const allFactors: ProbabilityFactor[] = [];
  const preparedEntries = entries.map((e) => {
    const f = extractProbabilityFactor(e);
    if (!f) return e;
    if (f.branchMode === 'probability' && f.probability <= 0) {
      return applyFactorDecision(e, f, false);
    }
    allFactors.push(f);
    return e;
  });

  // Prioritize explicit user choice branches first, then sort by cash magnitude
  const ranked = [...allFactors].sort((a, b) => {
    if (a.branchMode !== b.branchMode) {
      return a.branchMode === 'choice' ? -1 : 1;
    }
    return D(b.occursAmount).minus(D(b.altAmount)).abs().comparedTo(
      D(a.occursAmount).minus(D(a.altAmount)).abs(),
    );
  });
  const maxFactors =
    ledger.horizonMonths > 360
      ? 3
      : ledger.horizonMonths > 120
        ? 4
        : ledger.horizonMonths > 60
          ? 5
          : 6;
  const activeFactors = ranked.slice(0, maxFactors);
  const overflowFactors = ranked.slice(maxFactors);
  const choiceFactors = activeFactors.filter((f) => f.branchMode === 'choice');
  const chanceFactors = activeFactors.filter((f) => f.branchMode === 'probability');
  const hasChoiceBranches = choiceFactors.length > 0;
  const hasChanceBranches = chanceFactors.length > 0;
  const isDecisionOnly = hasChoiceBranches && !hasChanceBranches;

  // Fold any overflow (>maxFactors) factors into their expectation
  const baseWorkingEntries = preparedEntries.map((e) => {
    const ov = overflowFactors.find((f) => f.entryId === e.id);
    if (!ov) return e;
    const p = new Decimal(ov.probability).div(100);
    const expectedAmt = D(ov.occursAmount).mul(p).plus(D(ov.altAmount).mul(new Decimal(1).minus(p)));
    return applyFactorDecision(e, { ...ov, occursAmount: toExactStr(expectedAmt) }, true);
  });

  if (activeFactors.length === 0) {
    const singleCalc = options?.baseCalc ?? calculateCashflow(ledger, prePeriod, baseWorkingEntries);
    const minBuf = singleCalc.summary.globalMinAvailableBuffer;
    const breachesZero = singleCalc.summary.firstNegativeDate !== null;
    const breachesReserve = D(minBuf).lt(0);

    const expectedMonthly: ExpectedMonthlyPoint[] = singleCalc.monthlyViews.map((mv) => ({
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      label: mv.label,
      expectedClosing: mv.closingBalance,
      expectedAvailable: mv.availableBuffer,
      optimisticClosing: mv.closingBalance,
      pessimisticClosing: mv.closingBalance,
      optimisticAvailable: mv.availableBuffer,
      pessimisticAvailable: mv.availableBuffer,
      expectedMinIntraday: mv.minIntradayBalance,
      optimisticMinIntraday: mv.minIntradayBalance,
      pessimisticMinIntraday: mv.minIntradayBalance,
      minIntradayDate: mv.minIntradayDate,
    }));

    return {
      hasBranches: false,
      hasChoiceBranches: false,
      hasChanceBranches: false,
      factors: [],
      choiceFactors: [],
      chanceFactors: [],
      decisionComparisons: [],
      branchCount: 1,
      safeProbabilityPct: breachesReserve || breachesZero ? 0 : 100,
      solventProbabilityPct: breachesZero ? 0 : 100,
      expectedMinAvailableBuffer: minBuf,
      optimisticMinAvailableBuffer: minBuf,
      pessimisticMinAvailableBuffer: minBuf,
      expectedFinalBalance: singleCalc.summary.finalBalance,
      optimisticFinalBalance: singleCalc.summary.finalBalance,
      pessimisticFinalBalance: singleCalc.summary.finalBalance,
      expectedMonthly,
      branches: [
        {
          id: 'branch-0',
          label: '确定轨迹',
          isDecisionOnly: false,
          probability: 1,
          probabilityPct: '100.0',
          decisions: [],
          minAvailableBuffer: minBuf,
          minBalance: singleCalc.summary.globalMinBalance,
          minDate: singleCalc.summary.globalMinDate,
          finalBalance: singleCalc.summary.finalBalance,
          finalNetWorth: singleCalc.summary.finalNetWorth ?? singleCalc.summary.finalBalance,
          breachesZero,
          breachesReserve,
          monthlyClosings: singleCalc.monthlyViews.map((m) => m.closingBalance),
          monthlyAvailable: singleCalc.monthlyViews.map((m) => m.availableBuffer),
        },
      ],
    };
  }

  const totalMasks = 1 << activeFactors.length;
  const branches: ProbabilityBranch[] = [];
  let safeProb = new Decimal(0);
  let solventProb = new Decimal(0);
  let expMinBuf = new Decimal(0);
  let optMinBuf = new Decimal(-Infinity);
  let pessMinBuf = new Decimal(Infinity);
  let expFinal = new Decimal(0);
  let optFinal = new Decimal(-Infinity);
  let pessFinal = new Decimal(Infinity);

  let periodMeta: Array<{ periodIndex: number; monthKey: string; label: string }> = [];
  let periodExpClosing: Decimal[] = [];
  let periodExpAvail: Decimal[] = [];
  let periodOptClosing: Decimal[] = [];
  let periodPessClosing: Decimal[] = [];
  let periodOptAvail: Decimal[] = [];
  let periodPessAvail: Decimal[] = [];
  let periodExpMinIntraday: Decimal[] = [];
  let periodOptMinIntraday: Decimal[] = [];
  let periodPessMinIntraday: Decimal[] = [];
  let periodMinIntradayDate: string[] = [];

  for (let mask = 0; mask < totalMasks; mask++) {
    let branchProb = new Decimal(1);
    const decisions: ProbabilityBranch['decisions'] = [];
    const labelParts: string[] = [];

    const branchEntries = baseWorkingEntries.map((e) => {
      const fIdx = activeFactors.findIndex((f) => f.entryId === e.id);
      if (fIdx < 0) return e;
      const factor = activeFactors[fIdx];
      const occurs = Boolean((mask >> fIdx) & 1);
      return applyFactorDecision(e, factor, occurs);
    });

    for (let fIdx = 0; fIdx < activeFactors.length; fIdx++) {
      const factor = activeFactors[fIdx];
      const occurs = Boolean((mask >> fIdx) & 1);
      const p =
        factor.branchMode === 'choice'
          ? new Decimal(0.5)
          : new Decimal(occurs ? factor.probability : 100 - factor.probability).div(100);
      branchProb = branchProb.mul(p);
      decisions.push({
        entryId: factor.entryId,
        entryCode: factor.entryCode,
        name: factor.name,
        occurs,
        branchMode: factor.branchMode,
      });
      if (factor.branchMode === 'choice') {
        labelParts.push(occurs ? `做${factor.name}` : `不做${factor.name}`);
      } else {
        labelParts.push(occurs ? `含${factor.name}` : `无${factor.name}`);
      }
    }

    const calc = calculateCashflow(ledger, prePeriod, branchEntries);
    const minBuf = D(calc.summary.globalMinAvailableBuffer);
    const finalBal = D(calc.summary.finalBalance);
    const finalNW = calc.summary.finalNetWorth ?? calc.summary.finalBalance;
    const breachesZero = calc.summary.firstNegativeDate !== null;
    const breachesReserve = minBuf.lt(0);

    if (!breachesReserve && !breachesZero) safeProb = safeProb.plus(branchProb);
    if (!breachesZero) solventProb = solventProb.plus(branchProb);

    expMinBuf = expMinBuf.plus(minBuf.mul(branchProb));
    if (minBuf.gt(optMinBuf)) optMinBuf = minBuf;
    if (minBuf.lt(pessMinBuf)) pessMinBuf = minBuf;

    expFinal = expFinal.plus(finalBal.mul(branchProb));
    if (finalBal.gt(optFinal)) optFinal = finalBal;
    if (finalBal.lt(pessFinal)) pessFinal = finalBal;

    if (periodMeta.length === 0) {
      periodMeta = calc.monthlyViews.map((mv) => ({
        periodIndex: mv.periodIndex,
        monthKey: mv.monthKey,
        label: mv.label,
      }));
      periodExpClosing = periodMeta.map(() => new Decimal(0));
      periodExpAvail = periodMeta.map(() => new Decimal(0));
      periodOptClosing = periodMeta.map(() => new Decimal(-Infinity));
      periodPessClosing = periodMeta.map(() => new Decimal(Infinity));
      periodOptAvail = periodMeta.map(() => new Decimal(-Infinity));
      periodPessAvail = periodMeta.map(() => new Decimal(Infinity));
      periodExpMinIntraday = periodMeta.map(() => new Decimal(0));
      periodOptMinIntraday = periodMeta.map(() => new Decimal(-Infinity));
      periodPessMinIntraday = periodMeta.map(() => new Decimal(Infinity));
      periodMinIntradayDate = calc.monthlyViews.map((mv) => mv.minIntradayDate);
    }

    calc.monthlyViews.forEach((mv, idx) => {
      const c = D(mv.closingBalance);
      const a = D(mv.availableBuffer);
      const mi = D(mv.minIntradayBalance);
      periodExpClosing[idx] = periodExpClosing[idx].plus(c.mul(branchProb));
      periodExpAvail[idx] = periodExpAvail[idx].plus(a.mul(branchProb));
      if (c.gt(periodOptClosing[idx])) periodOptClosing[idx] = c;
      if (c.lt(periodPessClosing[idx])) periodPessClosing[idx] = c;
      if (a.gt(periodOptAvail[idx])) periodOptAvail[idx] = a;
      if (a.lt(periodPessAvail[idx])) periodPessAvail[idx] = a;
      periodExpMinIntraday[idx] = periodExpMinIntraday[idx].plus(mi.mul(branchProb));
      if (mi.gt(periodOptMinIntraday[idx])) periodOptMinIntraday[idx] = mi;
      if (mi.lt(periodPessMinIntraday[idx])) {
        periodPessMinIntraday[idx] = mi;
        periodMinIntradayDate[idx] = mv.minIntradayDate;
      }
    });

    branches.push({
      id: `branch-${mask}`,
      label: labelParts.join(' · '),
      isDecisionOnly,
      probability: branchProb.toNumber(),
      probabilityPct: branchProb.mul(100).toDecimalPlaces(1).toFixed(1),
      decisions,
      minAvailableBuffer: toExactStr(minBuf),
      minBalance: calc.summary.globalMinBalance,
      minDate: calc.summary.globalMinDate,
      finalBalance: calc.summary.finalBalance,
      finalNetWorth: finalNW,
      breachesZero,
      breachesReserve,
      monthlyClosings: calc.monthlyViews.map((m) => m.closingBalance),
      monthlyAvailable: calc.monthlyViews.map((m) => m.availableBuffer),
    });
  }

  if (isDecisionOnly) {
    branches.sort((a, b) => D(b.minAvailableBuffer).comparedTo(D(a.minAvailableBuffer)));
  } else {
    branches.sort((a, b) => b.probability - a.probability);
  }

  // Exact Do-vs-Skip parallel decision comparisons for every choice factor!
  const decisionComparisons: DecisionComparison[] = choiceFactors.map((cf) => {
    const doList = branches.filter((b) =>
      b.decisions.some((d) => d.entryId === cf.entryId && d.occurs),
    );
    const skipList = branches.filter((b) =>
      b.decisions.some((d) => d.entryId === cf.entryId && !d.occurs),
    );

    const agg = (list: ProbabilityBranch[]) => {
      const wSum = list.reduce((s, b) => s.plus(b.probability), new Decimal(0));
      const safeDen = wSum.gt(0) ? wSum : new Decimal(1);
      let minA = new Decimal(0);
      let finB = new Decimal(0);
      let finNW = new Decimal(0);
      let safeW = new Decimal(0);
      for (const b of list) {
        const w = new Decimal(b.probability).div(safeDen);
        minA = minA.plus(D(b.minAvailableBuffer).mul(w));
        finB = finB.plus(D(b.finalBalance).mul(w));
        finNW = finNW.plus(D(b.finalNetWorth).mul(w));
        if (!b.breachesReserve && !b.breachesZero) safeW = safeW.plus(w);
      }
      const rep = [...list].sort((a, b) => b.probability - a.probability)[0];
      return {
        minAvail: minA,
        finalBal: finB,
        finalNW: finNW,
        safePct: Number(safeW.mul(100).toDecimalPlaces(1).toFixed(1)),
        repId: rep?.id ?? 'branch-0',
      };
    };

    const doRes = agg(doList);
    const skipRes = agg(skipList);

    return {
      entryId: cf.entryId,
      entryCode: cf.entryCode,
      name: cf.name,
      kind: cf.kind,
      occursAmount: cf.occursAmount,
      altAmount: cf.altAmount,
      direction: cf.direction,
      doMinAvailableBuffer: toExactStr(doRes.minAvail),
      skipMinAvailableBuffer: toExactStr(skipRes.minAvail),
      minAvailDelta: toExactStr(doRes.minAvail.minus(skipRes.minAvail)),
      doFinalBalance: toExactStr(doRes.finalBal),
      skipFinalBalance: toExactStr(skipRes.finalBal),
      finalBalanceDelta: toExactStr(doRes.finalBal.minus(skipRes.finalBal)),
      doFinalNetWorth: toExactStr(doRes.finalNW),
      skipFinalNetWorth: toExactStr(skipRes.finalNW),
      finalNetWorthDelta: toExactStr(doRes.finalNW.minus(skipRes.finalNW)),
      doSafeProbabilityPct: doRes.safePct,
      skipSafeProbabilityPct: skipRes.safePct,
      doBranchId: doRes.repId,
      skipBranchId: skipRes.repId,
    };
  });

  const expectedMonthly: ExpectedMonthlyPoint[] = periodMeta.map((pm, idx) => ({
    ...pm,
    expectedClosing: toExactStr(periodExpClosing[idx]),
    expectedAvailable: toExactStr(periodExpAvail[idx]),
    optimisticClosing: toExactStr(periodOptClosing[idx]),
    pessimisticClosing: toExactStr(periodPessClosing[idx]),
    optimisticAvailable: toExactStr(periodOptAvail[idx]),
    pessimisticAvailable: toExactStr(periodPessAvail[idx]),
    expectedMinIntraday: toExactStr(periodExpMinIntraday[idx]),
    optimisticMinIntraday: toExactStr(periodOptMinIntraday[idx]),
    pessimisticMinIntraday: toExactStr(periodPessMinIntraday[idx]),
    minIntradayDate: periodMinIntradayDate[idx],
  }));

  return {
    hasBranches: true,
    hasChoiceBranches,
    hasChanceBranches,
    factors: activeFactors,
    choiceFactors,
    chanceFactors,
    decisionComparisons,
    branchCount: branches.length,
    safeProbabilityPct: Number(safeProb.mul(100).toDecimalPlaces(1).toFixed(1)),
    solventProbabilityPct: Number(solventProb.mul(100).toDecimalPlaces(1).toFixed(1)),
    expectedMinAvailableBuffer: toExactStr(expMinBuf),
    optimisticMinAvailableBuffer: toExactStr(optMinBuf),
    pessimisticMinAvailableBuffer: toExactStr(pessMinBuf),
    expectedFinalBalance: toExactStr(expFinal),
    optimisticFinalBalance: toExactStr(optFinal),
    pessimisticFinalBalance: toExactStr(pessFinal),
    expectedMonthly,
    branches,
  };
}

/**
 * Fast single-entry trajectory preview used by the Entry Editor drawer's mini sparkline.
 * Reuses the exact `calculateCashflow` engine so preview numbers NEVER drift from actual calculations.
 */
export function computeEntryPreviewSeries(
  entry: Entry,
  ledger: Ledger,
  prePeriod: PrePeriod,
  allEntries?: Entry[],
): EntryPreviewPoint[] {
  const activeClone: Entry = {
    ...structuredClone(entry),
    isActive: true,
    probability: 100,
  };
  if (activeClone.kind === 'investment') {
    const ip = activeClone.payload as InvestmentPayload;
    if (
      (ip.contributionMode === 'surplus_pct' || ip.contributionMode === 'excess_cash_pct') &&
      allEntries &&
      allEntries.length > 0
    ) {
      const merged = allEntries.some((e) => e.id === activeClone.id)
        ? allEntries.map((e) => (e.id === activeClone.id ? activeClone : e))
        : [...allEntries, activeClone];
      const fullCalc = calculateCashflow(ledger, prePeriod, merged);
      const rates = computeInvestmentRates(ip.returnRate, ip.returnRatePeriod);
      let runningBal = D(ip.initialPrincipal);
      return fullCalc.monthlyViews.slice(1).map((mv) => {
        const periodRate =
          ip.returnStages && ip.returnStages.length > 0
            ? resolveStageMonthlyRate(ip.returnStages, mv.periodIndex)
            : rates.monthlyRate;
        runningBal = Decimal.max(0, runningBal.mul(new Decimal(1).plus(periodRate)));
        const monthContrib = fullCalc.events
          .filter(
            (ev) =>
              ev.periodIndex === mv.periodIndex &&
              ev.entryId === activeClone.id &&
              ev.tags.includes('investment'),
          )
          .reduce((s, ev) => s.plus(D(ev.amount)), new Decimal(0));
        const monthWithdraw = fullCalc.events
          .filter(
            (ev) =>
              ev.periodIndex === mv.periodIndex &&
              ev.entryId === activeClone.id &&
              ev.flowType === 'own_inflow',
          )
          .reduce((s, ev) => s.plus(D(ev.amount)), new Decimal(0));
        runningBal = Decimal.max(0, runningBal.plus(monthContrib).minus(monthWithdraw));
        return {
          periodIndex: mv.periodIndex,
          monthKey: mv.monthKey,
          amount: toExactStr(monthContrib.gt(0) ? monthContrib : monthWithdraw),
          portfolioValue: toExactStr(runningBal),
        };
      });
    }
    // Preview shows the fixed entry's full planned schedule without getting blocked by startingCash=0
    ip.pauseWhenBelowReserve = false;
  }
  const miniLedger: Ledger = {
    ...ledger,
    startingCash: '0',
    cashAdvanceConfig: { ...ledger.cashAdvanceConfig, enabled: false },
  };
  const miniPre: PrePeriod = {
    ...prePeriod,
    actualSpent: '0',
  };
  const calc = calculateCashflow(miniLedger, miniPre, [activeClone]);
  return calc.monthlyViews.slice(1).map((mv) => {
    const inflow = D(mv.ownInflowTotal).plus(D(mv.financingInflowTotal));
    const outflow = D(mv.totalOutflow);
    const amount =
      entry.kind === 'income'
        ? inflow
        : entry.kind === 'investment'
          ? outflow.gt(0)
            ? outflow
            : inflow
          : outflow;
    return {
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      amount: toExactStr(amount),
      portfolioValue:
        entry.kind === 'investment' ? (mv.endingInvestmentBalance ?? '0') : undefined,
    };
  });
}
