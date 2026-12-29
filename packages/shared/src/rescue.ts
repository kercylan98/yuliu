import { D, Decimal, toMoney2 } from './decimal.js';
import {
  addDays,
  addMonths,
  calculateCashflow,
  calculateEarlySettlement,
  computeFinancingMonthlyPayment,
  diffDays,
  getEffectiveRecurringAmount,
  makeMonthDate,
} from './engine.js';
import type {
  CalculationResult,
  Entry,
  FinancingPayload,
  FinancingQuoteMode,
  HousingFundBufferConfig,
  IncomePayload,
  InvestmentPayload,
  KillLineMode,
  Ledger,
  LiquidAssetBufferItem,
  LiquidityPoolConfig,
  PrePeriod,
  RealFinancingOffer,
  RecurringPayload,
  TurningPoint,
} from './types.js';
import type { QuickSpendConflictEvent } from './decisions.js';

// ================= Quote Normalization & True IRR =================

export interface NormalizedOfferQuote {
  monthlyPayment: string;
  totalRepayment: string;
  totalInterest: string;
  /** True annualized effective interest rate (APR %) for fair apples-to-apples comparison */
  effectiveAprPct: string;
  /** Exact FinancingPayload ready for calculateCashflow */
  payload: FinancingPayload;
}

/**
 * Given monthly payment PMT per 10,000 yuan borrowed over N periods,
 * binary-searches the exact monthly IRR r_m such that 10000 * r_m * (1+r_m)^N / ((1+r_m)^N - 1) = PMT,
 * and returns annualized APR % (= r_m * 12 * 100).
 */
export function solveEffectiveAprFromMonthlyPer10k(
  monthlyPer10k: Decimal,
  periods: number,
): Decimal {
  if (periods <= 0) return new Decimal(0);
  const zeroInterestPmt = new Decimal(10000).div(periods);
  if (monthlyPer10k.lte(zeroInterestPmt.plus('0.0001'))) return new Decimal(0);

  let lo = new Decimal(0);
  let hi = new Decimal(0.15); // 180% APR ceiling
  for (let i = 0; i < 36; i++) {
    const mid = lo.plus(hi).div(2);
    const factor = mid.plus(1).pow(periods);
    const pmt = new Decimal(10000).mul(mid).mul(factor).div(factor.minus(1));
    if (pmt.lt(monthlyPer10k)) lo = mid;
    else hi = mid;
  }
  return lo.plus(hi).div(2).mul(12).mul(100).toDecimalPlaces(2);
}

/**
 * Normalizes any of the 3 real-world lending quote formats (APR %, monthly payment per 10k,
 * or flat monthly fee %) into exact FinancingPayload + true equivalent APR %.
 */
export function normalizeFinancingOfferQuote(
  offer: RealFinancingOffer,
  firstMonthKey: string,
): NormalizedOfferQuote {
  const principal = Decimal.max(0, D(offer.principal || '0'));
  const periods = Math.max(1, Math.min(120, Math.round(offer.periods || 12)));
  const repayMethod = offer.repaymentMethod || 'equal_installment';
  const clampedFirstMonth =
    offer.firstPaymentMonth && offer.firstPaymentMonth >= firstMonthKey
      ? offer.firstPaymentMonth
      : firstMonthKey;

  let annualInterestRate: string | null = null;
  let rateNum: string | null = null;
  let rateDen: string | null = null;
  let effectiveApr = new Decimal(0);

  if (offer.quoteMode === 'apr') {
    const apr = Decimal.max(0, D(offer.aprPct || '0'));
    annualInterestRate = apr.toFixed(4);
    effectiveApr = apr.toDecimalPlaces(2);
  } else if (offer.quoteMode === 'monthly_per_10k') {
    const pmt10k = Decimal.max(0, D(offer.monthlyPer10k || '0'));
    rateNum = pmt10k.toFixed(6);
    rateDen = '10000';
    effectiveApr = solveEffectiveAprFromMonthlyPer10k(pmt10k, periods);
    if (repayMethod !== 'equal_installment') {
      annualInterestRate = effectiveApr.toFixed(4);
      rateNum = null;
      rateDen = null;
    }
  } else {
    // monthly_fee_pct: flat monthly fee % on original principal (e.g. 0.45%/mo)
    const feePct = Decimal.max(0, D(offer.monthlyFeePct || '0'));
    const pmt10k = new Decimal(10000).div(periods).plus(new Decimal(10000).mul(feePct).div(100));
    rateNum = pmt10k.toFixed(6);
    rateDen = '10000';
    effectiveApr = solveEffectiveAprFromMonthlyPer10k(pmt10k, periods);
    if (repayMethod !== 'equal_installment') {
      annualInterestRate = effectiveApr.toFixed(4);
      rateNum = null;
      rateDen = null;
    }
  }

  const penaltyRate = Decimal.max(0, D(offer.earlyPenaltyPct || '0'))
    .div(100)
    .toFixed(4);

  const payload: FinancingPayload = {
    principal: toMoney2(principal),
    periods,
    repaymentMethod: repayMethod,
    annualInterestRate,
    ratePerYuanNumerator: rateNum,
    ratePerYuanDenominator: rateDen,
    drawdownDate: offer.drawdownDate,
    firstPaymentMonth: clampedFirstMonth,
    paymentDayOfMonth: offer.paymentDayOfMonth || 5,
    earlySettlement: {
      mode:
        offer.quoteMode === 'apr' && repayMethod === 'equal_installment'
          ? 'equal_installment_irr'
          : 'linear_principal_waive_interest',
      penaltyRate,
      note: offer.allowEarlySettlement
        ? `允许提前结清，违约金 ${offer.earlyPenaltyPct || '0'}%`
        : '不支持提前结清',
    },
  };

  // Compute exact total repayment & monthly payment summary
  let monthlyPayment = computeFinancingMonthlyPayment(payload);
  let totalRepayment = monthlyPayment.mul(periods);

  if (repayMethod === 'equal_principal') {
    const r = effectiveApr.div(100).div(12);
    const prinPart = principal.div(periods);
    monthlyPayment = prinPart.plus(principal.mul(r)); // first (peak) monthly payment
    // Total interest = P * r * (n + 1) / 2
    totalRepayment = principal.plus(principal.mul(r).mul(periods + 1).div(2));
  } else if (repayMethod === 'interest_only') {
    const r = effectiveApr.div(100).div(12);
    monthlyPayment = principal.mul(r); // monthly interest
    totalRepayment = principal.plus(monthlyPayment.mul(periods));
  }

  const totalInterest = Decimal.max(0, totalRepayment.minus(principal));

  return {
    monthlyPayment: toMoney2(monthlyPayment),
    totalRepayment: toMoney2(totalRepayment),
    totalInterest: toMoney2(totalInterest),
    effectiveAprPct: effectiveApr.toFixed(2),
    payload,
  };
}

// ================= Auto Kill-Line Diagnosis & Liquidity Rescue =================

export type RescueTargetLevel = 'kill_line' | 'reserve' | 'zero';

export interface AutoKillLineResult {
  mode: KillLineMode;
  /** Resolved personal Kill-Line display amount (auto-calculated monthly survival cost by default; never 0 unless ledger has 0 outflows or mode === 'zero') */
  killLineAmount: string;
  /** Threshold that triggers an active Kill-Line breach alarm (¥0 cash-gap in default auto_survival/zero; killLineAmount in strict auto_full_rigid/custom) */
  breachFloor: string;
  /** 1-month basic survival cost (rent + living + commute; falls back to 0.5x rigid if none) */
  monthlySurvivalOutflow: string;
  /** 1-month full rigid obligations (survival + all installments & financing payments, excl. optional DCA) */
  avgMonthlyRigidOutflow: string;
  /** Transparent human formula describing how killLineAmount was calculated */
  formulaLabel: string;
}

/**
 * Single source of truth for computing the user's personal Kill-Line directly from their ledger.
 * Used identically by Overview charts, Mobile sparklines, and the Kill-Line Rescue workbench.
 */
export function computeAutoKillLine(
  entries: Entry[],
  monthlyViews: CalculationResult['monthlyViews'],
  pool?: LiquidityPoolConfig | null,
): AutoKillLineResult {
  // 1. Average monthly full rigid outflow across first 6 regular periods (excluding voluntary DCA inv_* outflows)
  const regularMonths = monthlyViews.filter((m) => m.periodIndex >= 1).slice(0, 6);
  const avgRigidOutflow =
    regularMonths.length > 0
      ? regularMonths
          .reduce((sum, mv) => {
            let invColOut = new Decimal(0);
            for (const [colKey, amt] of Object.entries(mv.outflowByColumn)) {
              if (colKey.startsWith('inv_')) invColOut = invColOut.plus(D(amt));
            }
            return sum.plus(Decimal.max(0, D(mv.totalOutflow).minus(invColOut)));
          }, new Decimal(0))
          .div(regularMonths.length)
      : new Decimal(0);

  // 2. Basic 1-month survival cost: active recurring rent + living + commute normalized to monthly
  let basicSurvival = new Decimal(0);
  for (const e of entries) {
    if (!e.isActive || e.kind !== 'recurring') continue;
    const p = e.payload as RecurringPayload;
    if (p.subKind !== 'rent' && p.subKind !== 'living' && p.subKind !== 'commute') continue;
    const raw = getEffectiveRecurringAmount(p);
    const freq = p.frequency ?? 'monthly';
    const monthly = freq === 'yearly' ? raw.div(12) : freq === 'quarterly' ? raw.div(3) : raw;
    basicSurvival = basicSurvival.plus(monthly);
  }
  const hasExplicitSurvival = basicSurvival.gt('0.01');
  if (!hasExplicitSurvival && avgRigidOutflow.gt('0.01')) {
    basicSurvival = avgRigidOutflow.mul('0.5');
  }

  // 3. Resolve mode: default to 'auto_survival' so the Kill-Line ALWAYS reflects the ledger's
  // true monthly survival cost (rent + living + commute, e.g. ¥3,600), NEVER a confusing ¥0!
  // Meanwhile, breach triggering in default 'auto_survival' checks actual monthly cash gaps (< ¥0)
  // so already-paid monthly bills are NEVER double-counted into false red alarms.
  const mode: KillLineMode =
    pool?.killLineMode ??
    (pool?.customKillLineFloor && D(pool.customKillLineFloor).gt(0)
      ? 'custom'
      : 'auto_survival');

  let killVal: Decimal;
  let formulaLabel: string;
  if (mode === 'auto_full_rigid') {
    killVal = avgRigidOutflow;
    formulaLabel = '月全刚性支出（生存+全部月供，严格压测）';
  } else if (mode === 'auto_survival') {
    killVal = basicSurvival;
    formulaLabel = hasExplicitSurvival
      ? '月基本生存支出（房租+生活费，断层触发）'
      : '月半刚性生存支出（断层触发）';
  } else if (mode === 'custom') {
    killVal = Decimal.max(0, D(pool?.customKillLineFloor || '0'));
    formulaLabel = '自定义硬底线';
  } else {
    killVal = new Decimal(0);
    formulaLabel = '现金归零硬断流线（当月必付已按日扣除）';
  }

  const breachFloorVal =
    mode === 'auto_survival' || mode === 'zero' ? new Decimal(0) : killVal;

  return {
    mode,
    killLineAmount: toMoney2(killVal),
    breachFloor: toMoney2(breachFloorVal),
    monthlySurvivalOutflow: toMoney2(basicSurvival),
    avgMonthlyRigidOutflow: toMoney2(avgRigidOutflow),
    formulaLabel,
  };
}

export interface KillLineDiagnosis {
  status: 'breached' | 'caution' | 'healthy';
  /** Active calculation mode for the personal Kill-Line */
  killLineMode: KillLineMode;
  /** Human-readable transparent formula label */
  killLineFormula: string;
  /** Resolved personal Kill-Line amount (auto-calculated from ledger by default!) */
  hardKillLine: string;
  /** Locked emergency reserve line from ledger */
  reserveLine: string;
  /** Auto-computed 1-month basic survival cost (rent + living + commute) */
  monthlySurvivalOutflow: string;
  /** Auto-computed average monthly full rigid outflow (excluding optional DCA) */
  avgMonthlyRigidOutflow: string;
  /** Auto-computed reference reserve (0.5x monthly rigid outflow when user hasn't set reserve) */
  referenceCautionFloor: string;
  /** Cash survival runway in days if income stopped today */
  survivalRunwayDays: number;
  /** Minimum cash balance across forecast */
  minCashBalance: string;
  minCashDate: string;
  minAvailableBuffer: string;
  /** minCashBalance - hardKillLine (negative = breaches kill line!) */
  cashHeadroomToKillLine: string;
  /** Extra Month-1 auto cash advance triggered */
  extraCashAdvance: string;
  /** True if cash literally drops below ¥0 */
  breachesZero: boolean;
  breachesKillLine: boolean;
  breachesReserve: boolean;
  firstKillBreachDate: string | null;
  killBreachDays: number;
  /** Exact shortfall needed to bring minimum cash back to hardKillLine (incl. cash advance) */
  maxCashDeficit: string;
  /** Exact shortfall needed to keep available buffer >= 0 (reserve intact) */
  maxReserveShortfall: string;
  /** Colliding outflows within ±5 days of minCashDate */
  minDateConflicts: QuickSpendConflictEvent[];
  /** Total non-debt own liquidity registered by user (housing fund + liquid assets) */
  totalOwnLiquidityRegistered: string;
  /** Comprehensive cushion = cashHeadroomToKillLine + totalOwnLiquidityRegistered */
  comprehensiveMinCushion: string;
  /** True if cash breaches hardKillLine, yet own registered buffers cover the deficit */
  coveredByOwnPool: boolean;
  /** True if ledger already has an active housing_fund income entry (warn against double-counting) */
  hasExistingHousingFundEntry: boolean;
  /** First turning point where monthly rigid obligations drop */
  nextReliefTurningPoint: TurningPoint | null;
  /** Recommended optimal drawdown date right before first shortfall */
  recommendedDrawdownDate: string;
}

export interface OwnBufferActivationResult {
  activated: boolean;
  housingFundAdded: string;
  liquidAssetsAdded: string;
  dcaPausedMonths: number;
  dcaCashSaved: string;
  totalCashFreed: string;
  minCashBefore: string;
  minCashAfter: string;
  minAvailBefore: string;
  minAvailAfter: string;
  solvesKillLineAlone: boolean;
  solvesReserveAlone: boolean;
  residualKillDeficit: string;
  residualReserveShortfall: string;
  syntheticEntries: Entry[];
  entriesAfterBuffer: Entry[];
  calcAfterBuffer: CalculationResult;
}

export interface IdealFinancingOption {
  periods: number;
  feasible: boolean;
  /** Minimum principal required to clear targetLevel (exact to 0.01) */
  minPrincipal: string | null;
  monthlyPayment: string | null;
  totalInterest: string | null;
  referenceAprPct: string;
  /** Highest tolerable APR % before later monthly payments cause a secondary breach */
  maxTolerableAprPct: string | null;
  /** Resulting min available buffer at minPrincipal */
  minAvailAfter: string | null;
  /** If infeasible, the month/date where monthly repayment backlash still breaks the floor */
  backlashDate: string | null;
  /** Suggested RealFinancingOffer template ready for 1-click load into Stage B */
  suggestedOffer: RealFinancingOffer | null;
}

export interface EarlySettlementRoute {
  offerName: string;
  recommendedMonth: string;
  periodIndex: number;
  remainingPrincipal: string;
  penaltyAmount: string;
  totalPayoffCost: string;
  interestPaidSoFar: string;
  interestSaved: string;
  cashAfterSettlement: string;
}

export interface RealFinancingEvaluation {
  activeOfferCount: number;
  verdict: 'solved_full' | 'solved_kill_only' | 'backlash' | 'residual_gap' | 'no_offers';
  identityPassed: boolean;
  totalPrincipal: string;
  peakMonthlyPayment: string;
  totalInterest: string;
  weightedEffectiveAprPct: string;
  perOfferSummary: Array<{
    id: string;
    name: string;
    principal: string;
    periods: number;
    monthlyPayment: string;
    totalInterest: string;
    effectiveAprPct: string;
  }>;
  minCashAfter: string;
  minDateAfter: string;
  minAvailAfter: string;
  belowReserveDays: number;
  killBreachDays: number;
  /** When verdict === 'backlash', the later date newly pushed below kill-line by monthly payments */
  backlashDate: string | null;
  /** When verdict === 'residual_gap' or 'backlash', exact remaining deficit to hardKillLine */
  residualKillDeficit: string;
  /** Exact remaining shortfall to reserve line */
  residualReserveShortfall: string;
  residualBreachDate: string | null;
  residualConflicts: QuickSpendConflictEvent[];
  /** Auto-scanned optimal early settlement month leveraging ledger turning points */
  earlySettlementRoute: EarlySettlementRoute | null;
  /** Ready-to-persist financing entries (plus any activated housing fund / liquid asset entries) */
  financingEntryInputs: Array<
    Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>
  >;
  calcAfterReal: CalculationResult;
}

export interface KillLineRescueReport {
  diagnosis: KillLineDiagnosis;
  ownBuffer: OwnBufferActivationResult;
  idealMatrix: IdealFinancingOption[];
  realEval: RealFinancingEvaluation;
  overlaySeries: Array<{
    periodIndex: number;
    monthKey: string;
    label: string;
    baselineClosing: string;
    ownBufferClosing: string;
    realRescueClosing: string;
  }>;
}

export interface KillLineRescueOptions {
  pool?: LiquidityPoolConfig | null;
  /** Target level for Stage A ideal solver (default 'reserve' if reserve > 0 else 'kill_line') */
  targetLevel?: RescueTargetLevel;
  /** Override drawdown date for Stage A ideal solver */
  idealDrawdownDate?: string;
  /** Reference APR % for Stage A matrix (default '6.0') */
  idealAprPct?: string;
  /** Periods to evaluate in Stage A matrix (default [6, 12, 24, 36]) */
  idealPeriods?: number[];
  /** Whether to activate housing fund buffer in simulation */
  activateHousingFund?: boolean;
  /** Whether to activate liquid assets in simulation */
  activateLiquidAssets?: boolean;
  /** Whether to activate DCA auto-pause in simulation */
  activatePauseDca?: boolean;
  /** Stage B real offers to evaluate (falls back to pool.realOffers) */
  realOffers?: RealFinancingOffer[];
  /** Optional precomputed baseline calculation */
  baseCalc?: CalculationResult;
}

function computeKillBreachStats(
  calc: CalculationResult,
  hardKillLine: Decimal,
): { firstBreachDate: string | null; breachDays: number; belowReserveDays: number } {
  const reserveVal = D(calc.summary.reserveAmount);
  const reserveCheckFrom = calc.summary.reserveCheckFrom;
  let firstBreachDate: string | null = null;
  let breachDays = 0;
  let belowReserveDays = 0;

  if (calc.events.length > 0) {
    const dayCloses: Array<{ date: string; bal: Decimal }> = [];
    for (const ev of calc.events) {
      const b = D(ev.balanceAfter);
      if (dayCloses.length > 0 && dayCloses[dayCloses.length - 1].date === ev.date) {
        dayCloses[dayCloses.length - 1].bal = b;
      } else {
        dayCloses.push({ date: ev.date, bal: b });
      }
    }

    let inKill = false;
    let killStart: string | null = null;
    let inRes = false;
    let resStart: string | null = null;

    for (const cur of dayCloses) {
      const belowKill = cur.bal.lt(hardKillLine.minus('0.005'));
      if (belowKill && !inKill) {
        inKill = true;
        killStart = cur.date;
        if (!firstBreachDate) firstBreachDate = cur.date;
      } else if (!belowKill && inKill) {
        inKill = false;
        if (killStart) breachDays += Math.max(1, diffDays(killStart, cur.date));
        killStart = null;
      }

      const checkActive = !reserveCheckFrom || cur.date >= reserveCheckFrom;
      const belowRes = reserveVal.gt(0) && checkActive && cur.bal.lt(reserveVal.minus('0.005'));
      if (belowRes && !inRes) {
        inRes = true;
        resStart = cur.date;
      } else if (!belowRes && inRes) {
        inRes = false;
        if (resStart) belowReserveDays += Math.max(1, diffDays(resStart, cur.date));
        resStart = null;
      }
    }

    const lastEnd = calc.monthlyViews[calc.monthlyViews.length - 1]?.endDate ?? calc.events[calc.events.length - 1].date;
    if (inKill && killStart) breachDays += Math.max(1, diffDays(killStart, lastEnd));
    if (inRes && resStart) belowReserveDays += Math.max(1, diffDays(resStart, lastEnd));
  }

  // Also flag Month-1 auto cash advance as a kill-line breach if triggered
  if (!firstBreachDate && D(calc.summary.checkpoints.month1CashAdvance).gt('0.005')) {
    const caEv = calc.events.find((e) => e.entryCode === 'cash_advance_draw');
    firstBreachDate = caEv?.date ?? calc.summary.globalMinDate;
    breachDays = Math.max(breachDays, 1);
  }

  return { firstBreachDate, breachDays, belowReserveDays };
}

function collectConflictsAroundDate(
  calc: CalculationResult,
  targetDate: string,
  excludeCodes: Set<string>,
): QuickSpendConflictEvent[] {
  return calc.events
    .filter(
      (ev) =>
        (!ev.entryCode || !excludeCodes.has(ev.entryCode)) &&
        (ev.flowType === 'outflow' || ev.flowType === 'repayment') &&
        Math.abs(diffDays(ev.date, targetDate)) <= 5 &&
        D(ev.amount).gt(0),
    )
    .sort((a, b) => D(b.amount).comparedTo(D(a.amount)))
    .slice(0, 4)
    .map((ev) => ({
      date: ev.date,
      title: ev.title,
      amount: toMoney2(ev.amount),
      columnLabel: ev.columnLabel,
    }));
}

function balanceAsOf(calc: CalculationResult, startCash: string, date: string): Decimal {
  let bal = D(startCash);
  for (const ev of calc.events) {
    if (ev.date <= date) bal = D(ev.balanceAfter);
    else break;
  }
  return bal;
}

function buildHousingFundSyntheticEntry(
  ledger: Ledger,
  prePeriod: PrePeriod,
  hf: HousingFundBufferConfig,
  fallbackDate: string,
): { entry: Entry | null; totalAdded: Decimal } {
  const startBal = Decimal.max(0, D(hf.withdrawableBalance || '0'));
  const accrual = Decimal.max(0, D(hf.monthlyAccrual || '0'));
  const cap = hf.maxPerWithdrawal && D(hf.maxPerWithdrawal).gt(0) ? D(hf.maxPerWithdrawal) : null;
  if (startBal.lte(0) && accrual.lte(0)) {
    return { entry: null, totalAdded: new Decimal(0) };
  }

  const now = ledger.updatedAt || new Date().toISOString();
  const earliest = hf.earliestDate && hf.earliestDate >= ledger.startDate ? hf.earliestDate : fallbackDate;
  const firstMonthKey = prePeriod.endDate.slice(0, 7);

  if (hf.cadence === 'once') {
    const draw = cap ? Decimal.min(startBal, cap) : startBal;
    if (draw.lte(0)) return { entry: null, totalAdded: new Decimal(0) };
    const entry: Entry = {
      id: `${ledger.id}-rescue-hf`,
      ledgerId: ledger.id,
      code: 'rescue_housing_fund',
      kind: 'income',
      name: '公积金应急提取',
      source: '自有流动性缓冲池',
      isActive: true,
      confirmedStatus: 'assumed',
      branchMode: 'certain',
      probability: 100,
      altAmount: null,
      effectiveDate: null,
      endDate: null,
      notes: `从公积金可提余额提取 ${toMoney2(draw)}`,
      sortOrder: 980,
      payload: {
        subKind: 'housing_fund',
        amount: toMoney2(draw),
        frequency: 'once',
        date: earliest,
      } as IncomePayload,
      createdAt: now,
      updatedAt: now,
    };
    return { entry, totalAdded: draw };
  }

  // Monthly or quarterly withdrawals drawing strictly from remaining balance + accrual
  const step = hf.cadence === 'quarterly' ? 3 : 1;
  const scheduled: Array<{ date: string; amount: string }> = [];
  let poolBal = startBal;
  let totalAdded = new Decimal(0);
  const startMonthOffset = Math.max(0, Math.min(ledger.horizonMonths - 1, 0));

  for (let m = 1; m <= ledger.horizonMonths; m++) {
    if (m > 1) poolBal = poolBal.plus(accrual);
    const ym = addMonths(firstMonthKey, m - 1);
    const dt = makeMonthDate(ym, Math.min(ledger.paydayDay, 28));
    if (dt < earliest) continue;
    if ((m - 1 - startMonthOffset) % step !== 0) continue;
    const draw = cap ? Decimal.min(poolBal, cap) : poolBal;
    if (draw.gt('0.01')) {
      scheduled.push({ date: dt, amount: toMoney2(draw) });
      poolBal = poolBal.minus(draw);
      totalAdded = totalAdded.plus(draw);
    }
  }

  if (scheduled.length === 0) return { entry: null, totalAdded: new Decimal(0) };

  const entry: Entry = {
    id: `${ledger.id}-rescue-hf`,
    ledgerId: ledger.id,
    code: 'rescue_housing_fund',
    kind: 'income',
    name: '公积金应急提取',
    source: '自有流动性缓冲池',
    isActive: true,
    confirmedStatus: 'assumed',
    branchMode: 'certain',
    probability: 100,
    altAmount: null,
    effectiveDate: null,
    endDate: null,
    notes: `${hf.cadence === 'quarterly' ? '按季' : '按月'}提取共 ${scheduled.length} 次，合计 ${toMoney2(totalAdded)}`,
    sortOrder: 980,
    payload: {
      subKind: 'housing_fund',
      amount: '0',
      frequency: 'once',
      date: scheduled[0].date,
      monthlyAccrual: toMoney2(accrual),
      scheduledWithdrawals: scheduled,
    } as IncomePayload,
    createdAt: now,
    updatedAt: now,
  };
  return { entry, totalAdded };
}

/**
 * Master Kill-Line Diagnosis, Own Liquidity Pool Activation, Stage-A Ideal Financing Solver,
 * and Stage-B Real Financing Offer Evaluation engine.
 */
export function analyzeKillLineAndRescue(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  options: KillLineRescueOptions = {},
): KillLineRescueReport {
  const pool = options.pool ?? ledger.liquidityPool ?? null;
  const baseCalc = options.baseCalc ?? calculateCashflow(ledger, prePeriod, entries);
  const autoKill = computeAutoKillLine(entries, baseCalc.monthlyViews, pool);
  const hardKillLine = D(autoKill.killLineAmount);
  const breachFloor = D(autoKill.breachFloor);
  const avgRigidOutflow = D(autoKill.avgMonthlyRigidOutflow);
  const firstMonthKey = prePeriod.endDate.slice(0, 7);
  const now = ledger.updatedAt || new Date().toISOString();

  // 1. Auto-computed personal Kill-Line metrics
  const reserveLine = D(baseCalc.summary.reserveAmount);

  const referenceCautionFloor = reserveLine.gt(0)
    ? reserveLine
    : avgRigidOutflow.mul('0.5').toDecimalPlaces(2);

  const survivalRunwayDays = avgRigidOutflow.gt(0)
    ? Math.max(0, Math.round(D(ledger.startingCash).div(avgRigidOutflow.div(30)).toNumber()))
    : 999;

  const baseKillStats = computeKillBreachStats(baseCalc, breachFloor);
  const absMinCash = D(baseCalc.summary.absoluteMinBalance);
  const minCash = D(baseCalc.summary.globalMinBalance);
  const effectiveMinCash = minCash;
  const effectiveMinCashDate = baseCalc.summary.globalMinDate;
  const minAvail = D(baseCalc.summary.globalMinAvailableBuffer);
  const baseExtraCa = D(baseCalc.summary.checkpoints.month1CashAdvance);
  const cashHeadroom = effectiveMinCash.minus(breachFloor);
  const breachesZero =
    baseCalc.summary.firstNegativeDate !== null || absMinCash.lt('-0.005');
  const breachesKillLine = cashHeadroom.lt('-0.005') || breachesZero;
  const breachesReserve = minAvail.lt('-0.005');
  const maxCashDeficit = Decimal.max(
    Decimal.max(0, breachFloor.minus(effectiveMinCash)),
    Decimal.max(0, absMinCash.neg()),
  );
  const maxReserveShortfall = Decimal.max(0, minAvail.neg());

  const hfBal =
    pool?.housingFund?.enabled
      ? Decimal.max(0, D(pool.housingFund.withdrawableBalance || '0'))
      : new Decimal(0);
  const assetsBal = (pool?.liquidAssets ?? [])
    .filter((a) => a.enabled && D(a.amount || '0').gt(0))
    .reduce(
      (s, a) =>
        s.plus(
          D(a.amount)
            .mul(Math.max(1, Math.min(100, a.haircutPct ?? 100)))
            .div(100),
        ),
      new Decimal(0),
    );
  const totalOwnRegistered = hfBal.plus(assetsBal);
  const comprehensiveMinCushion = cashHeadroom.plus(totalOwnRegistered);

  const hasExistingHousingFundEntry = entries.some(
    (e) =>
      e.isActive &&
      e.kind === 'income' &&
      (e.payload as IncomePayload).subKind === 'housing_fund',
  );

  // Recommend optimal drawdown date right before first breach (never earlier than ledger.startDate)
  const breachAnchor =
    baseCalc.summary.firstNegativeDate ??
    baseKillStats.firstBreachDate ??
    effectiveMinCashDate;
  let recommendedDrawdownDate = ledger.startDate;
  if (breachAnchor > ledger.startDate) {
    const minus2 = addDays(breachAnchor, -2);
    recommendedDrawdownDate = minus2 >= ledger.startDate ? minus2 : ledger.startDate;
  }

  const diagnosis: KillLineDiagnosis = {
    status: breachesKillLine ? 'breached' : breachesReserve ? 'caution' : 'healthy',
    killLineMode: autoKill.mode,
    killLineFormula: autoKill.formulaLabel,
    hardKillLine: toMoney2(hardKillLine),
    reserveLine: toMoney2(reserveLine),
    monthlySurvivalOutflow: autoKill.monthlySurvivalOutflow,
    avgMonthlyRigidOutflow: toMoney2(avgRigidOutflow),
    referenceCautionFloor: toMoney2(referenceCautionFloor),
    survivalRunwayDays,
    minCashBalance: toMoney2(effectiveMinCash),
    minCashDate: effectiveMinCashDate,
    minAvailableBuffer: toMoney2(minAvail),
    cashHeadroomToKillLine: toMoney2(cashHeadroom),
    extraCashAdvance: toMoney2(baseExtraCa),
    breachesZero,
    breachesKillLine,
    breachesReserve,
    firstKillBreachDate: baseCalc.summary.firstNegativeDate ?? baseKillStats.firstBreachDate,
    killBreachDays: baseKillStats.breachDays,
    maxCashDeficit: toMoney2(maxCashDeficit),
    maxReserveShortfall: toMoney2(maxReserveShortfall),
    minDateConflicts: collectConflictsAroundDate(
      baseCalc,
      effectiveMinCashDate,
      new Set(),
    ),
    totalOwnLiquidityRegistered: toMoney2(totalOwnRegistered),
    comprehensiveMinCushion: toMoney2(comprehensiveMinCushion),
    coveredByOwnPool: breachesKillLine && comprehensiveMinCushion.gte('-0.005'),
    hasExistingHousingFundEntry,
    nextReliefTurningPoint: baseCalc.summary.turningPoints[0] ?? null,
    recommendedDrawdownDate,
  };

  // 2. Apply Own Liquidity Buffer Pool (Housing Fund / Liquid Assets / Auto-Pause DCA)
  const activateHf = options.activateHousingFund ?? Boolean(pool?.housingFund?.enabled);
  const activateAssets =
    options.activateLiquidAssets ??
    Boolean(pool?.liquidAssets?.some((a) => a.enabled && D(a.amount || '0').gt(0)));
  const activatePauseDca = options.activatePauseDca ?? Boolean(pool?.pauseDcaDuringShortfall);

  const syntheticOwnEntries: Entry[] = [];
  let hfAdded = new Decimal(0);
  let assetsAdded = new Decimal(0);

  if (activateHf && pool?.housingFund?.enabled) {
    const hfRes = buildHousingFundSyntheticEntry(
      ledger,
      prePeriod,
      pool.housingFund,
      recommendedDrawdownDate,
    );
    if (hfRes.entry) {
      syntheticOwnEntries.push(hfRes.entry);
      hfAdded = hfRes.totalAdded;
    }
  }

  if (activateAssets && pool?.liquidAssets) {
    for (const item of pool.liquidAssets) {
      if (!item.enabled || D(item.amount || '0').lte(0)) continue;
      const pct = Math.max(1, Math.min(100, item.haircutPct ?? 100));
      const realizable = D(item.amount).mul(pct).div(100);
      if (realizable.lte(0)) continue;
      assetsAdded = assetsAdded.plus(realizable);
      const dt =
        item.availableDate && item.availableDate >= ledger.startDate
          ? item.availableDate
          : recommendedDrawdownDate;
      syntheticOwnEntries.push({
        id: `${ledger.id}-rescue-asset-${item.id}`,
        ledgerId: ledger.id,
        code: `rescue_asset_${item.id}`,
        kind: 'income',
        name: `${item.name || '可变现缓冲'}（应急变现）`,
        source: '自有流动性缓冲池',
        isActive: true,
        confirmedStatus: 'assumed',
        branchMode: 'certain',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: `按 ${pct}% 变现率释放 ${toMoney2(realizable)}`,
        sortOrder: 985,
        payload: {
          subKind: 'rebate',
          amount: toMoney2(realizable),
          frequency: 'once',
          date: dt,
        } as IncomePayload,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  let baseEntriesWithDcaPause = entries;
  if (activatePauseDca) {
    baseEntriesWithDcaPause = entries.map((e) => {
      if (!e.isActive || e.kind !== 'investment') return e;
      const p = e.payload as InvestmentPayload;
      if (p.pauseWhenBelowReserve) return e;
      return {
        ...e,
        payload: { ...p, pauseWhenBelowReserve: true },
      };
    });
  }

  const entriesAfterBuffer = [...baseEntriesWithDcaPause, ...syntheticOwnEntries];
  const ownActivated =
    syntheticOwnEntries.length > 0 ||
    (activatePauseDca && entries.some((e) => e.isActive && e.kind === 'investment'));

  const calcAfterBuffer = ownActivated
    ? calculateCashflow(ledger, prePeriod, entriesAfterBuffer)
    : baseCalc;

  const basePausedMonths = (baseCalc.summary.investmentSummary?.plans ?? []).reduce(
    (s, p) => s + (p.pausedCount ?? 0),
    0,
  );
  const afterPausedMonths = (calcAfterBuffer.summary.investmentSummary?.plans ?? []).reduce(
    (s, p) => s + (p.pausedCount ?? 0),
    0,
  );
  const dcaPausedMonths = Math.max(0, afterPausedMonths - basePausedMonths);
  const baseInvPrin = D(baseCalc.summary.investmentSummary?.totalPrincipal ?? '0');
  const afterInvPrin = D(calcAfterBuffer.summary.investmentSummary?.totalPrincipal ?? '0');
  const dcaCashSaved = Decimal.max(0, baseInvPrin.minus(afterInvPrin));

  const bufMinCash = D(calcAfterBuffer.summary.globalMinBalance);
  const bufAbsMinCash = D(calcAfterBuffer.summary.absoluteMinBalance);
  const bufMinAvail = D(calcAfterBuffer.summary.globalMinAvailableBuffer);
  const bufExtraCa = D(calcAfterBuffer.summary.checkpoints.month1CashAdvance);
  const residualKillDeficit = Decimal.max(
    Decimal.max(0, breachFloor.minus(bufMinCash)),
    Decimal.max(0, bufAbsMinCash.neg()),
  );
  const residualReserveShortfall = Decimal.max(0, bufMinAvail.neg());

  const ownBuffer: OwnBufferActivationResult = {
    activated: ownActivated,
    housingFundAdded: toMoney2(hfAdded),
    liquidAssetsAdded: toMoney2(assetsAdded),
    dcaPausedMonths,
    dcaCashSaved: toMoney2(dcaCashSaved),
    totalCashFreed: toMoney2(hfAdded.plus(assetsAdded).plus(dcaCashSaved)),
    minCashBefore: toMoney2(effectiveMinCash),
    minCashAfter: toMoney2(bufMinCash),
    minAvailBefore: toMoney2(minAvail),
    minAvailAfter: toMoney2(bufMinAvail),
    solvesKillLineAlone:
      residualKillDeficit.lte('0.005') && calcAfterBuffer.summary.firstNegativeDate === null,
    solvesReserveAlone:
      residualReserveShortfall.lte('0.005') &&
      residualKillDeficit.lte('0.005') &&
      calcAfterBuffer.summary.firstNegativeDate === null,
    residualKillDeficit: toMoney2(residualKillDeficit),
    residualReserveShortfall: toMoney2(residualReserveShortfall),
    syntheticEntries: syntheticOwnEntries,
    entriesAfterBuffer,
    calcAfterBuffer,
  };

  // 3. Stage A: Ideal Financing Buffer Feasibility Matrix (with monthly-payment backlash detection)
  const targetLevel: RescueTargetLevel = options.targetLevel ?? 'kill_line';
  const idealDrawdown =
    options.idealDrawdownDate && options.idealDrawdownDate >= ledger.startDate
      ? options.idealDrawdownDate
      : recommendedDrawdownDate;
  const idealFirstRepayMonth = (() => {
    const nextMo = addMonths(idealDrawdown.slice(0, 7), 1);
    return nextMo < firstMonthKey ? firstMonthKey : nextMo;
  })();
  const refApr = Decimal.max(0, D(options.idealAprPct || '6.0'));
  const periodsList = options.idealPeriods ?? [6, 12, 24, 36];

  const meetsTarget = (c: CalculationResult): boolean => {
    // Must not trigger NEW cash advance beyond whatever already existed prior to drawdown
    if (D(c.summary.checkpoints.month1CashAdvance).gt(bufExtraCa.plus('0.005'))) return false;
    if (c.summary.firstNegativeDate !== null) return false;
    if (targetLevel === 'zero') {
      return Decimal.min(D(c.summary.absoluteMinBalance), D(c.summary.globalMinBalance)).gte('-0.005');
    }
    if (targetLevel === 'reserve') {
      return D(c.summary.globalMinAvailableBuffer).gte('-0.005');
    }
    // targetLevel === 'kill_line': check against active breachFloor (cash-gap ¥0 in auto_survival, or strict custom/rigid floor)
    const checkFloor = D(c.summary.globalMinBalance);
    return checkFloor.gte(breachFloor.minus('0.005'));
  };

  const makeIdealProbeEntry = (principal: Decimal, periods: number, apr: Decimal): Entry => ({
    id: 'rescue-ideal-probe',
    ledgerId: ledger.id,
    code: 'rescue_ideal_probe',
    kind: 'financing',
    name: `融资缓冲（${periods}期）`,
    source: '斩杀线解危反推',
    isActive: true,
    confirmedStatus: 'assumed',
    branchMode: 'certain',
    probability: 100,
    altAmount: null,
    effectiveDate: null,
    endDate: null,
    notes: '',
    sortOrder: 990,
    payload: {
      principal: toMoney2(principal),
      periods,
      repaymentMethod: 'equal_installment',
      annualInterestRate: apr.toFixed(4),
      drawdownDate: idealDrawdown,
      firstPaymentMonth: idealFirstRepayMonth,
      paymentDayOfMonth: ledger.paydayDay,
      earlySettlement: {
        mode: 'equal_installment_irr',
        penaltyRate: '0',
      },
    } as FinancingPayload,
    createdAt: now,
    updatedAt: now,
  });

  const evalIdeal = (principal: Decimal, periods: number, apr: Decimal): CalculationResult => {
    if (principal.lte(0)) return calcAfterBuffer;
    return calculateCashflow(ledger, prePeriod, [
      ...entriesAfterBuffer,
      makeIdealProbeEntry(principal, periods, apr),
    ]);
  };

  const targetGapSeed =
    targetLevel === 'reserve'
      ? residualReserveShortfall
      : targetLevel === 'zero'
        ? Decimal.max(0, bufMinCash.neg())
        : residualKillDeficit;
  const alreadySolved = meetsTarget(calcAfterBuffer);

  const idealMatrix: IdealFinancingOption[] = periodsList.map((periods) => {
    if (alreadySolved) {
      return {
        periods,
        feasible: true,
        minPrincipal: '0.00',
        monthlyPayment: '0.00',
        totalInterest: '0.00',
        referenceAprPct: refApr.toFixed(1),
        maxTolerableAprPct: '36.0',
        minAvailAfter: toMoney2(bufMinAvail),
        backlashDate: null,
        suggestedOffer: null,
      };
    }

    // Step 1: Non-monotone-safe coarse scan to locate smallest passing principal
    const seed = Decimal.max(targetGapSeed, new Decimal(1000));
    const multipliers = [0.6, 0.85, 1.0, 1.05, 1.12, 1.2, 1.35, 1.55, 1.85, 2.2, 2.8, 3.6, 5.0, 7.5, 12.0];
    let passP: Decimal | null = null;
    let failBelow = new Decimal(0);
    let bestFailCalc: CalculationResult = calcAfterBuffer;
    let bestFailMin = D(calcAfterBuffer.summary.globalMinAvailableBuffer);

    for (const mult of multipliers) {
      const cand = seed.mul(mult).toDecimalPlaces(2);
      const res = evalIdeal(cand, periods, refApr);
      if (meetsTarget(res)) {
        passP = cand;
        break;
      } else {
        failBelow = cand;
        const m = D(res.summary.globalMinAvailableBuffer);
        if (m.gt(bestFailMin)) {
          bestFailMin = m;
          bestFailCalc = res;
        }
      }
    }

    if (!passP) {
      return {
        periods,
        feasible: false,
        minPrincipal: null,
        monthlyPayment: null,
        totalInterest: null,
        referenceAprPct: refApr.toFixed(1),
        maxTolerableAprPct: null,
        minAvailAfter: toMoney2(bestFailMin),
        backlashDate: bestFailCalc.summary.globalMinDate,
        suggestedOffer: null,
      };
    }

    // Step 2: 20-iter binary search on [failBelow, passP] for exact minimum necessary principal
    let lo = failBelow;
    let hi = passP;
    for (let i = 0; i < 20; i++) {
      const mid = lo.plus(hi).div(2);
      if (meetsTarget(evalIdeal(mid, periods, refApr))) hi = mid;
      else lo = mid;
    }
    const minP = hi.toDecimalPlaces(2, Decimal.ROUND_UP);
    const minCalc = evalIdeal(minP, periods, refApr);
    const probeEntry = makeIdealProbeEntry(minP, periods, refApr);
    const monthlyPmt = computeFinancingMonthlyPayment(probeEntry.payload as FinancingPayload);
    const totalInt = Decimal.max(0, monthlyPmt.mul(periods).minus(minP));

    // Step 3: Find highest tolerable APR % (up to 36%) where a feasible principal (up to 1.25× minP) still exists
    let aprLo = refApr;
    let aprHi = new Decimal(36);
    const canSurviveApr = (testApr: Decimal): boolean => {
      if (meetsTarget(evalIdeal(minP, periods, testApr))) return true;
      if (meetsTarget(evalIdeal(minP.mul('1.12').toDecimalPlaces(2), periods, testApr))) return true;
      if (meetsTarget(evalIdeal(minP.mul('1.25').toDecimalPlaces(2), periods, testApr))) return true;
      return false;
    };
    let maxApr = refApr;
    if (canSurviveApr(aprHi)) {
      maxApr = aprHi;
    } else {
      for (let i = 0; i < 10; i++) {
        const mid = aprLo.plus(aprHi).div(2);
        if (canSurviveApr(mid)) aprLo = mid;
        else aprHi = mid;
      }
      maxApr = aprLo.toDecimalPlaces(1, Decimal.ROUND_DOWN);
    }

    const suggestedOffer: RealFinancingOffer = {
      id: `ideal-${periods}`,
      name: `融资缓冲（${periods}期）`,
      enabled: true,
      principal: toMoney2(minP),
      periods,
      quoteMode: 'apr',
      aprPct: refApr.toFixed(1),
      monthlyPer10k: minP.gt(0) ? monthlyPmt.div(minP).mul(10000).toFixed(2) : '0',
      monthlyFeePct: '0.50',
      repaymentMethod: 'equal_installment',
      drawdownDate: idealDrawdown,
      firstPaymentMonth: idealFirstRepayMonth,
      paymentDayOfMonth: ledger.paydayDay,
      allowEarlySettlement: true,
      earlyPenaltyPct: '0',
    };

    return {
      periods,
      feasible: true,
      minPrincipal: toMoney2(minP),
      monthlyPayment: toMoney2(monthlyPmt),
      totalInterest: toMoney2(totalInt),
      referenceAprPct: refApr.toFixed(1),
      maxTolerableAprPct: maxApr.toFixed(1),
      minAvailAfter: toMoney2(minCalc.summary.globalMinAvailableBuffer),
      backlashDate: null,
      suggestedOffer,
    };
  });

  // 4. Stage B: Real Financing Offers Evaluation (1–2 real user-provided channels)
  const activeRealOffers = (options.realOffers ?? pool?.realOffers ?? []).filter(
    (o) => o.enabled && D(o.principal || '0').gt(0),
  );

  let realEval: RealFinancingEvaluation;

  if (activeRealOffers.length === 0) {
    const bufKill = computeKillBreachStats(calcAfterBuffer, breachFloor);
    realEval = {
      activeOfferCount: 0,
      verdict: 'no_offers',
      identityPassed: calcAfterBuffer.identityCheck.passed,
      totalPrincipal: '0.00',
      peakMonthlyPayment: '0.00',
      totalInterest: '0.00',
      weightedEffectiveAprPct: '0.00',
      perOfferSummary: [],
      minCashAfter: toMoney2(bufMinCash),
      minDateAfter: calcAfterBuffer.summary.globalMinDate,
      minAvailAfter: toMoney2(bufMinAvail),
      belowReserveDays: bufKill.belowReserveDays,
      killBreachDays: bufKill.breachDays,
      backlashDate: null,
      residualKillDeficit: toMoney2(residualKillDeficit),
      residualReserveShortfall: toMoney2(residualReserveShortfall),
      residualBreachDate: bufKill.firstBreachDate,
      residualConflicts: bufKill.firstBreachDate
        ? collectConflictsAroundDate(calcAfterBuffer, bufKill.firstBreachDate, new Set())
        : [],
      earlySettlementRoute: null,
      financingEntryInputs: [],
      calcAfterReal: calcAfterBuffer,
    };
  } else {
    const realSyntheticEntries: Entry[] = [];
    const financingEntryInputs: Array<
      Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>
    > = [];
    const perOfferSummary: RealFinancingEvaluation['perOfferSummary'] = [];

    let totalPrin = new Decimal(0);
    let peakMonthly = new Decimal(0);
    let totalInt = new Decimal(0);
    let weightedAprNum = new Decimal(0);

    activeRealOffers.forEach((offer, idx) => {
      const norm = normalizeFinancingOfferQuote(offer, firstMonthKey);
      const prin = D(offer.principal);
      totalPrin = totalPrin.plus(prin);
      peakMonthly = peakMonthly.plus(D(norm.monthlyPayment));
      totalInt = totalInt.plus(D(norm.totalInterest));
      weightedAprNum = weightedAprNum.plus(prin.mul(D(norm.effectiveAprPct)));

      const title = offer.name.trim() || `融资通道 ${idx + 1}`;
      perOfferSummary.push({
        id: offer.id,
        name: title,
        principal: toMoney2(prin),
        periods: offer.periods,
        monthlyPayment: norm.monthlyPayment,
        totalInterest: norm.totalInterest,
        effectiveAprPct: norm.effectiveAprPct,
      });

      const input: Omit<
        Entry,
        'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'
      > = {
        kind: 'financing',
        name: title,
        source: '真实融资缓冲',
        isActive: true,
        confirmedStatus: 'assumed',
        branchMode: 'certain',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: `${offer.periods}期 · 折算年化 ${norm.effectiveAprPct}% · 月供 ${norm.monthlyPayment}`,
        payload: norm.payload,
      };
      financingEntryInputs.push(input);
      realSyntheticEntries.push({
        ...input,
        id: `rescue-real-${idx}-${offer.id}`,
        ledgerId: ledger.id,
        code: `rescue_real_${idx}`,
        sortOrder: 991 + idx,
        createdAt: now,
        updatedAt: now,
      });
    });

    const combinedEntries = [...entriesAfterBuffer, ...realSyntheticEntries];
    const calcAfterReal = calculateCashflow(ledger, prePeriod, combinedEntries);
    const realStats = computeKillBreachStats(calcAfterReal, breachFloor);
    const realMinCash = D(calcAfterReal.summary.globalMinBalance);
    const realAbsMinCash = D(calcAfterReal.summary.absoluteMinBalance);
    const realMinAvail = D(calcAfterReal.summary.globalMinAvailableBuffer);
    const realExtraCa = D(calcAfterReal.summary.checkpoints.month1CashAdvance);
    const addedCa = Decimal.max(0, realExtraCa.minus(bufExtraCa));
    const realKillDef = Decimal.max(
      Decimal.max(0, breachFloor.minus(realMinCash)),
      Decimal.max(0, realAbsMinCash.neg()),
    ).plus(addedCa);
    const realResShort = Decimal.max(0, realMinAvail.neg()).plus(addedCa);

    const stillBreachesKill =
      realKillDef.gt('0.005') ||
      calcAfterReal.summary.firstNegativeDate !== null ||
      realAbsMinCash.lt('-0.005');
    const stillBreachesRes = realResShort.gt('0.005');

    // Detect secondary repayment backlash: original breach date is now safe, yet a later date drops below breachFloor!
    let backlashDate: string | null = null;
    if (stillBreachesKill && baseKillStats.firstBreachDate && realStats.firstBreachDate) {
      const origBalNow = balanceAsOf(calcAfterReal, ledger.startingCash, baseKillStats.firstBreachDate);
      if (
        origBalNow.gte(breachFloor.minus('0.005')) &&
        realStats.firstBreachDate > baseKillStats.firstBreachDate
      ) {
        backlashDate = realStats.firstBreachDate;
      }
    }

    const verdict: RealFinancingEvaluation['verdict'] = !stillBreachesKill
      ? !stillBreachesRes
        ? 'solved_full'
        : 'solved_kill_only'
      : backlashDate
        ? 'backlash'
        : 'residual_gap';

    // Turning-Point Early Settlement Route for primary early-settleable real offer
    let earlySettlementRoute: EarlySettlementRoute | null = null;
    const primaryOfferIdx = activeRealOffers.findIndex((o) => o.allowEarlySettlement);
    if (primaryOfferIdx >= 0 && !stillBreachesKill) {
      const primaryEntry = realSyntheticEntries[primaryOfferIdx];
      const tpMonths = new Set(calcAfterReal.summary.turningPoints.map((tp) => tp.monthKey));
      const candidateMonths = calcAfterReal.monthlyViews
        .filter((mv) => mv.periodIndex >= 2)
        .filter((mv) => tpMonths.has(mv.monthKey) || mv.periodIndex % 3 === 0 || mv.periodIndex >= 6);

      for (const mv of candidateMonths) {
        try {
          const quote = calculateEarlySettlement(
            calcAfterReal,
            combinedEntries,
            primaryEntry.id,
            mv.monthKey,
          );
          if (
            quote &&
            D(quote.remainingPrincipal).gt('0.01') &&
            D(quote.savedInterest).gt('1.00') &&
            D(quote.balanceAfterSettlement).gte(reserveLine.minus('0.005'))
          ) {
            // Double-check settling in this month doesn't break any FUTURE month!
            const settledEntries = combinedEntries.map((e) =>
              e.id === primaryEntry.id
                ? {
                    ...e,
                    payload: {
                      ...(e.payload as FinancingPayload),
                      plannedSettlementMonth: mv.monthKey,
                    },
                  }
                : e,
            );
            const verifySettled = calculateCashflow(ledger, prePeriod, settledEntries);
            if (
              D(verifySettled.summary.globalMinBalance).gte(hardKillLine.minus('0.005')) &&
              (reserveLine.lte(0) || D(verifySettled.summary.globalMinAvailableBuffer).gte('-0.005'))
            ) {
              earlySettlementRoute = {
                offerName: primaryEntry.name,
                recommendedMonth: mv.monthKey,
                periodIndex: mv.periodIndex,
                remainingPrincipal: quote.remainingPrincipal,
                penaltyAmount: quote.penaltyAmount,
                totalPayoffCost: quote.totalPayoffNeeded,
                interestPaidSoFar: quote.paidInterest,
                interestSaved: quote.savedInterest,
                cashAfterSettlement: quote.balanceAfterSettlement,
              };
              break;
            }
          }
        } catch {
          // skip months before loan start or after payoff
        }
      }
    }

    const residualAnchor = backlashDate ?? realStats.firstBreachDate ?? calcAfterReal.summary.globalMinDate;
    const excludeCodes = new Set(realSyntheticEntries.map((e) => e.code));

    realEval = {
      activeOfferCount: activeRealOffers.length,
      verdict,
      identityPassed: calcAfterReal.identityCheck.passed,
      totalPrincipal: toMoney2(totalPrin),
      peakMonthlyPayment: toMoney2(peakMonthly),
      totalInterest: toMoney2(totalInt),
      weightedEffectiveAprPct: totalPrin.gt(0)
        ? weightedAprNum.div(totalPrin).toFixed(2)
        : '0.00',
      perOfferSummary,
      minCashAfter: toMoney2(realMinCash),
      minDateAfter: calcAfterReal.summary.globalMinDate,
      minAvailAfter: toMoney2(realMinAvail),
      belowReserveDays: realStats.belowReserveDays,
      killBreachDays: realStats.breachDays,
      backlashDate,
      residualKillDeficit: toMoney2(realKillDef),
      residualReserveShortfall: toMoney2(realResShort),
      residualBreachDate: stillBreachesKill ? residualAnchor : null,
      residualConflicts: stillBreachesKill
        ? collectConflictsAroundDate(calcAfterReal, residualAnchor, excludeCodes)
        : [],
      earlySettlementRoute,
      financingEntryInputs,
      calcAfterReal,
    };
  }

  // 5. Three-curve comparison series (Baseline vs Own Buffers vs Real Financing Rescue)
  const overlaySeries = baseCalc.monthlyViews.map((bmv, idx) => {
    const omv = calcAfterBuffer.monthlyViews[idx] ?? bmv;
    const rmv = realEval.calcAfterReal.monthlyViews[idx] ?? omv;
    return {
      periodIndex: bmv.periodIndex,
      monthKey: bmv.monthKey,
      label: bmv.label,
      baselineClosing: bmv.closingBalance,
      ownBufferClosing: omv.closingBalance,
      realRescueClosing: rmv.closingBalance,
    };
  });

  return {
    diagnosis,
    ownBuffer,
    idealMatrix,
    realEval,
    overlaySeries,
  };
}
