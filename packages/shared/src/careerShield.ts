import { D, Decimal, isNonEmptyDecimal, toExactStr, toMoney2 } from './decimal.js';
import {
  addMonths,
  applyPlanGroupFilter,
  calculateCashflow,
  computeFinancingMonthlyPayment,
  diffDays,
  getEffectiveRecurringAmount,
  makeMonthDate,
  monthDiff,
  toMonthKey,
} from './engine.js';
import type {
  CalculationResult,
  Entry,
  FinancingPayload,
  IncomePayload,
  InvestmentPayload,
  Ledger,
  LiabilityPayload,
  PrePeriod,
  RecurringPayload,
} from './types.js';

// ================= 1. Survival Salary Floor ("保命最低月薪红线") =================

export interface SurvivalSalaryFloorReport {
  /** Current steady monthly own income (monthly salaries + annualized quarterly/yearly avg) */
  currentMonthlyIncome: string;
  /** Current monthly take-home required to pay rent + living + commute + ALL active debt payments without draining cash */
  currentSurvivalFloor: string;
  /** Monthly take-home required AFTER all finite debts/installments clear (rent + essential living + commute) */
  postDebtSurvivalFloor: string;
  /** Extreme lean floor (post-debt with 20% discretionary cut on non-rent living spend) */
  leanSurvivalFloor: string;
  /** Comfortable floor (current survival + 15% buffer) */
  comfortFloor: string;
  /** Monthly debt burden right now (liability + financing) */
  currentMonthlyDebt: string;
  /** Monthly fixed living (rent + living + commute) */
  currentMonthlyLiving: string;
  /** Current survival floor as % of current monthly income (null if income == 0) */
  currentFloorRatioPct: number | null;
  /** Post-debt survival floor as % of current monthly income (null if income == 0) */
  postDebtFloorRatioPct: number | null;
  /** Month YYYY-MM when finite installments clear (null if no debt or beyond horizon) */
  debtFreeMonthKey: string | null;
  debtFreePeriodIndex: number | null;
  /** True when user currently has active finite debts whose clearance meaningfully lowers the floor */
  hasDebtDrop: boolean;
}

export function computeSurvivalSalaryFloor(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  precomputedCalc?: CalculationResult,
): SurvivalSalaryFloorReport {
  const activeEntries = applyPlanGroupFilter(ledger, entries).filter((e) => e.isActive);
  const calc = precomputedCalc ?? calculateCashflow(ledger, prePeriod, entries);

  let monthlyIncome = new Decimal(0);
  let monthlyRent = new Decimal(0);
  let monthlyNonRentLiving = new Decimal(0);
  let monthlyDebt = new Decimal(0);

  for (const e of activeEntries) {
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      const amt = D(p.amount || '0');
      if (p.frequency === 'monthly') monthlyIncome = monthlyIncome.plus(amt);
      else if (p.frequency === 'quarterly') monthlyIncome = monthlyIncome.plus(amt.div(3));
      else if (p.frequency === 'yearly') monthlyIncome = monthlyIncome.plus(amt.div(12));
    } else if (e.kind === 'recurring') {
      const p = e.payload as RecurringPayload;
      const freq = p.frequency ?? 'monthly';
      const raw = getEffectiveRecurringAmount(p);
      const monthlyEq =
        freq === 'monthly' ? raw : freq === 'quarterly' ? raw.div(3) : raw.div(12);
      if (p.subKind === 'rent') {
        monthlyRent = monthlyRent.plus(monthlyEq);
      } else if (freq === 'monthly') {
        monthlyNonRentLiving = monthlyNonRentLiving.plus(monthlyEq);
      }
    } else if (e.kind === 'liability') {
      const p = e.payload as LiabilityPayload;
      if ((p.remainingPeriods ?? 0) > 0) {
        monthlyDebt = monthlyDebt.plus(D(p.monthly || '0'));
      }
    } else if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      if ((p.periods ?? 0) > 0) {
        monthlyDebt = monthlyDebt.plus(computeFinancingMonthlyPayment(p));
      }
    }
  }

  const currentMonthlyLiving = monthlyRent.plus(monthlyNonRentLiving);
  const currentSurvival = currentMonthlyLiving.plus(monthlyDebt);
  const postDebtSurvival = currentMonthlyLiving;
  const leanSurvival = monthlyRent.plus(monthlyNonRentLiving.mul('0.8'));
  const comfortFloor = currentSurvival.mul('1.15');

  const dfMs = (calc.summary.milestones ?? []).find((m) => m.kind === 'debt_free') ?? null;

  const currentFloorRatioPct = monthlyIncome.gt(0)
    ? Math.round(currentSurvival.div(monthlyIncome).mul(100).toNumber())
    : null;
  const postDebtFloorRatioPct = monthlyIncome.gt(0)
    ? Math.round(postDebtSurvival.div(monthlyIncome).mul(100).toNumber())
    : null;

  return {
    currentMonthlyIncome: toMoney2(monthlyIncome),
    currentSurvivalFloor: toMoney2(currentSurvival),
    postDebtSurvivalFloor: toMoney2(postDebtSurvival),
    leanSurvivalFloor: toMoney2(leanSurvival),
    comfortFloor: toMoney2(comfortFloor),
    currentMonthlyDebt: toMoney2(monthlyDebt),
    currentMonthlyLiving: toMoney2(currentMonthlyLiving),
    currentFloorRatioPct,
    postDebtFloorRatioPct,
    debtFreeMonthKey: dfMs?.monthKey ?? null,
    debtFreePeriodIndex: dfMs?.periodIndex ?? null,
    hasDebtDrop: monthlyDebt.gt('1'),
  };
}

// ================= 2. Workplace Career Shock 4-Scenario Engine =================

export type CareerShockKind = 'layoff' | 'pay_cut' | 'ai_pivot_jcurve' | 'single_pillar_loss';

export interface CareerShockSpec {
  kind: CareerShockKind;
  /** Month YYYY-MM when the career shock begins */
  startMonth: string;
  /** Duration of layoff / gap / pillar-loss in months (ignored for permanent pay_cut if null) */
  gapMonths?: number;
  /** N / N+1 lump-sum severance landed on startMonth (for layoff) */
  severanceAmount?: string;
  /** Monthly unemployment insurance payout during layoff (e.g. '2000') */
  unemploymentBenefitMonthly?: string;
  /** Months of unemployment benefit eligibility (e.g. 6) */
  unemploymentBenefitMonths?: number;
  /** Monthly flexible-employment self-paid medical + social security cost during layoff (e.g. '1200') */
  selfPaySocialMonthly?: string;
  /** Permanent or temporary structural pay cut % (e.g. 20, 35, 50) for 'pay_cut' */
  payCutPct?: number;
  /** For 'ai_pivot_jcurve': months of full-time reskilling at 0% income (e.g. 4) */
  studyMonths?: number;
  /** For 'ai_pivot_jcurve': months of ramping side/new-role income (e.g. 4) */
  rampMonths?: number;
  /** For 'ai_pivot_jcurve': income % during rampMonths (e.g. 45) */
  rampIncomePct?: number;
  /** For 'ai_pivot_jcurve': stabilized income % after pivot completes (e.g. 100 or 115) */
  postPivotIncomePct?: number;
  /** Optional one-off reskilling / hardware / transition cost */
  transitionCost?: string;
  /** For 'single_pillar_loss': share of total monthly household income lost (default 50%) */
  lostIncomeSharePct?: number;
  /** Hemorrhage-stop kit controls */
  cutLivingPct?: number; // 0..60% cut on non-rent living spend
  pauseInvestments?: boolean;
  useHousingFundBuffer?: boolean;
}

export interface CareerShockOverlayPoint {
  periodIndex: number;
  monthKey: string;
  label: string;
  baseCash: string;
  shockCash: string;
  baseNetWorth: string;
  shockNetWorth: string;
}

export interface CareerShockReport {
  spec: CareerShockSpec;
  survivesWithoutGap: boolean;
  /** Exact days from shockStartDate until cash first drops < 0 (or full simulated span if solvent) */
  runwayDays: number;
  runwayMonths: number;
  /** Baseline runway days WITHOUT hemorrhage-stop kit (cutLiving=0, pauseInv=false, useHousingFund=false) */
  baselineRunwayDays: number;
  /** Extra days gained purely from turning on the hemorrhage-stop kit */
  hemorrhageKitExtraDays: number;
  /** True when cash stays solvent through the entire simulated horizon */
  solventEntireHorizon: boolean;
  firstZeroDate: string | null;
  minCashDuringHorizon: string;
  minCashDate: string;
  /** Extra liquid buffer required today to survive without hitting ¥0 */
  cashRequiredToSurvive: string;
  /** Average monthly cash burn during shock window (negative = bleeding, positive = still saving) */
  avgMonthlyNetDuringShock: string;
  endingNetWorthDelta: string;
  survivalFloor: SurvivalSalaryFloorReport;
  overlaySeries: CareerShockOverlayPoint[];
  identityPassed: boolean;
}

function buildShockSimulation(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  spec: CareerShockSpec,
  disableHemorrhageKit = false,
): { calc: CalculationResult; shockStartIso: string; shockEndMonthKey: string } {
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  const startMonth = spec.startMonth && /^\d{4}-\d{2}$/.test(spec.startMonth) ? spec.startMonth : firstMonthKey;
  const startPeriodIdx = Math.max(1, monthDiff(firstMonthKey, startMonth) + 1);
  const simHorizon = Math.max(ledger.horizonMonths, startPeriodIdx + 24);
  const simLedger: Ledger = {
    ...structuredClone(ledger),
    horizonMonths: Math.min(600, simHorizon),
  };

  const cutLivingPct = disableHemorrhageKit ? 0 : Math.max(0, Math.min(60, Math.round(spec.cutLivingPct ?? 0)));
  const pauseInvestments = disableHemorrhageKit ? false : Boolean(spec.pauseInvestments);
  const useHf = disableHemorrhageKit ? false : Boolean(spec.useHousingFundBuffer);

  // Determine shock window length in months
  const gapMonths = Math.max(1, Math.min(48, Math.round(spec.gapMonths ?? 6)));
  const studyMonths = Math.max(1, Math.min(24, Math.round(spec.studyMonths ?? 4)));
  const rampMonths = Math.max(0, Math.min(24, Math.round(spec.rampMonths ?? 4)));
  const shockSpanMonths =
    spec.kind === 'layoff' || spec.kind === 'single_pillar_loss'
      ? gapMonths
      : spec.kind === 'ai_pivot_jcurve'
        ? studyMonths + rampMonths
        : Math.max(12, simLedger.horizonMonths - startPeriodIdx + 1);
  const shockEndMonthKey = addMonths(startMonth, Math.max(0, shockSpanMonths - 1));
  const shockStartIso = makeMonthDate(startMonth, 1);

  const clonedEntries: Entry[] = structuredClone(entries);
  const now = ledger.updatedAt;

  // 1. Transform recurring salary/income entries based on scenario kind
  for (const e of clonedEntries) {
    if (!e.isActive) continue;
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      if (p.frequency !== 'monthly') continue;
      const baseAmt = D(p.amount || '0');
      if (baseAmt.lte(0)) continue;
      const overrides: Record<string, string> = { ...(p.monthlyOverrides ?? {}) };

      if (spec.kind === 'layoff') {
        for (let m = 0; m < gapMonths; m++) {
          overrides[addMonths(startMonth, m)] = '0';
        }
      } else if (spec.kind === 'pay_cut') {
        const keepRatio = new Decimal(100 - Math.max(0, Math.min(95, spec.payCutPct ?? 30))).div(100);
        const cutAmt = baseAmt.mul(keepRatio).toFixed(2);
        const monthsLeft = Math.max(1, simLedger.horizonMonths - startPeriodIdx + 2);
        for (let m = 0; m < monthsLeft; m++) {
          overrides[addMonths(startMonth, m)] = cutAmt;
        }
      } else if (spec.kind === 'ai_pivot_jcurve') {
        const rampRatio = new Decimal(Math.max(0, Math.min(100, spec.rampIncomePct ?? 45))).div(100);
        const postRatio = new Decimal(Math.max(0, Math.min(200, spec.postPivotIncomePct ?? 100))).div(100);
        const monthsLeft = Math.max(1, simLedger.horizonMonths - startPeriodIdx + 2);
        for (let m = 0; m < monthsLeft; m++) {
          const mk = addMonths(startMonth, m);
          if (m < studyMonths) {
            overrides[mk] = '0';
          } else if (m < studyMonths + rampMonths) {
            overrides[mk] = baseAmt.mul(rampRatio).toFixed(2);
          } else if (!postRatio.eq(1)) {
            overrides[mk] = baseAmt.mul(postRatio).toFixed(2);
          }
        }
      } else if (spec.kind === 'single_pillar_loss') {
        const lostPct = Math.max(10, Math.min(90, spec.lostIncomeSharePct ?? 50));
        const keepAmt = baseAmt.mul(new Decimal(100 - lostPct).div(100)).toFixed(2);
        for (let m = 0; m < gapMonths; m++) {
          overrides[addMonths(startMonth, m)] = keepAmt;
        }
      }
      p.monthlyOverrides = overrides;
    } else if (e.kind === 'recurring' && cutLivingPct > 0) {
      const p = e.payload as RecurringPayload;
      if (p.subKind !== 'rent' && (p.frequency ?? 'monthly') === 'monthly') {
        const baseAmt = getEffectiveRecurringAmount(p);
        const reduced = baseAmt.mul(new Decimal(100 - cutLivingPct).div(100)).toFixed(2);
        const stages = [...(p.amountStages ?? [])];
        stages.push({
          id: `shock-cut-${e.id}`,
          fromMonth: startPeriodIdx,
          toMonth: spec.kind === 'pay_cut' ? null : startPeriodIdx + shockSpanMonths - 1,
          mode: 'fixed',
          amount: reduced,
          label: '应急压缩开支',
        });
        p.amountStages = stages;
      }
    } else if (e.kind === 'investment' && pauseInvestments) {
      const p = e.payload as InvestmentPayload;
      const stages = [...(p.contributionStages ?? [])];
      stages.push({
        id: `shock-pause-inv-${e.id}`,
        fromMonth: startPeriodIdx,
        toMonth: spec.kind === 'pay_cut' ? null : startPeriodIdx + shockSpanMonths - 1,
        mode: 'fixed',
        amount: '0',
        label: '应急暂停定投',
      });
      p.contributionStages = stages;
    }
  }

  // 2. Add scenario-specific inflows/outflows (severance, unemployment benefit, self-pay social/medical, transition cost, housing fund)
  let synthIdx = 1;
  const addSynthetic = (
    code: string,
    kind: Entry['kind'],
    name: string,
    payload: Entry['payload'],
  ) => {
    clonedEntries.push({
      id: `shock-syn-${synthIdx++}-${code}`,
      ledgerId: simLedger.id,
      code,
      kind,
      name,
      source: '职场抗冲击沙盘',
      isActive: true,
      confirmedStatus: 'assumed',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 900 + synthIdx,
      payload,
      createdAt: now,
      updatedAt: now,
    });
  };

  if (spec.kind === 'layoff') {
    const sev = D(spec.severanceAmount || '0');
    if (sev.gt(0)) {
      addSynthetic('shock_severance', 'income', '裁员 N+1 赔偿金', {
        subKind: 'windfall',
        amount: sev.toFixed(2),
        frequency: 'once',
        date: makeMonthDate(startMonth, ledger.paydayDay),
      });
    }
    const uiAmt = D(spec.unemploymentBenefitMonthly || '0');
    const uiMos = Math.max(0, Math.min(24, Math.round(spec.unemploymentBenefitMonths ?? 0)));
    if (uiAmt.gt(0) && uiMos > 0) {
      addSynthetic('shock_unemp_benefit', 'income', '失业保险金', {
        subKind: 'other',
        amount: uiAmt.toFixed(2),
        frequency: 'monthly',
        dayOfMonth: Math.min(28, ledger.paydayDay + 5),
        startMonth,
        endMonth: addMonths(startMonth, Math.min(gapMonths, uiMos) - 1),
      });
    }
    const selfSocial = D(spec.selfPaySocialMonthly || '0');
    if (selfSocial.gt(0)) {
      addSynthetic('shock_self_social', 'recurring', '灵活就业医保社保自缴', {
        subKind: 'other',
        amount: selfSocial.toFixed(2),
        frequency: 'monthly',
        dayOfMonth: 15,
        startMonth,
        endMonth: addMonths(startMonth, gapMonths - 1),
      });
    }
  }

  if (spec.kind === 'ai_pivot_jcurve') {
    const cost = D(spec.transitionCost || '0');
    if (cost.gt(0)) {
      addSynthetic('shock_pivot_cost', 'oneoff', 'AI转型学习与过渡投入', {
        subKind: 'other',
        amount: cost.toFixed(2),
        date: makeMonthDate(startMonth, 10),
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
      });
    }
    const selfSocial = D(spec.selfPaySocialMonthly || '0');
    if (selfSocial.gt(0)) {
      addSynthetic('shock_pivot_social', 'recurring', '脱产期医保社保自缴', {
        subKind: 'other',
        amount: selfSocial.toFixed(2),
        frequency: 'monthly',
        dayOfMonth: 15,
        startMonth,
        endMonth: addMonths(startMonth, studyMonths - 1),
      });
    }
  }

  if (useHf && ledger.liquidityPool?.housingFund) {
    const hfBal = D(ledger.liquidityPool.housingFund.withdrawableBalance || '0');
    if (hfBal.gt(0)) {
      addSynthetic('shock_hf_rescue', 'income', '公积金应急提取', {
        subKind: 'housing_fund',
        amount: hfBal.toFixed(2),
        frequency: 'once',
        date: makeMonthDate(startMonth, Math.min(28, ledger.paydayDay + 3)),
      });
    }
  }

  const calc = calculateCashflow(simLedger, prePeriod, clonedEntries);
  return { calc, shockStartIso, shockEndMonthKey };
}

export function evaluateCareerShockScenario(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  spec: CareerShockSpec,
  precomputedBaseCalc?: CalculationResult,
): CareerShockReport {
  const firstMonthKey = toMonthKey(prePeriod.endDate);
  const startMonth = spec.startMonth && /^\d{4}-\d{2}$/.test(spec.startMonth) ? spec.startMonth : firstMonthKey;
  const startPeriodIdx = Math.max(1, monthDiff(firstMonthKey, startMonth) + 1);
  const simHorizon = Math.min(600, Math.max(ledger.horizonMonths, startPeriodIdx + 24));
  const baseCalc =
    precomputedBaseCalc && precomputedBaseCalc.monthlyViews.length > simHorizon
      ? precomputedBaseCalc
      : calculateCashflow({ ...ledger, horizonMonths: simHorizon }, prePeriod, entries);

  const survivalFloor = computeSurvivalSalaryFloor(ledger, prePeriod, entries, baseCalc);

  const withKit = buildShockSimulation(ledger, prePeriod, entries, spec, false);
  const hasAnyKit =
    Math.max(0, Math.round(spec.cutLivingPct ?? 0)) > 0 ||
    Boolean(spec.pauseInvestments) ||
    Boolean(spec.useHousingFundBuffer);
  const withoutKit = hasAnyKit
    ? buildShockSimulation(ledger, prePeriod, entries, spec, true)
    : withKit;

  const measureRunway = (sim: ReturnType<typeof buildShockSimulation>) => {
    const evsFromShock = sim.calc.events.filter((ev) => ev.date >= sim.shockStartIso);
    const firstNeg = evsFromShock.find((ev) => D(ev.balanceAfter).lt('-0.005')) ?? null;
    const horizonEnd = sim.calc.monthlyViews[sim.calc.monthlyViews.length - 1]?.endDate ?? sim.shockStartIso;
    const days = firstNeg
      ? Math.max(0, diffDays(sim.shockStartIso, firstNeg.date))
      : Math.max(30, diffDays(sim.shockStartIso, horizonEnd));
    let minCash = new Decimal(Infinity);
    let minDate = sim.shockStartIso;
    for (const ev of evsFromShock) {
      const b = D(ev.balanceAfter);
      if (b.lt(minCash)) {
        minCash = b;
        minDate = ev.date;
      }
    }
    if (!minCash.isFinite()) {
      const prevMv = sim.calc.monthlyViews[Math.max(0, startPeriodIdx - 1)];
      minCash = D(prevMv?.closingBalance ?? ledger.startingCash);
    }
    return { firstNegDate: firstNeg?.date ?? null, days, minCash, minDate };
  };

  const rWith = measureRunway(withKit);
  const rBase = measureRunway(withoutKit);

  const shockWindowViews = withKit.calc.monthlyViews.filter(
    (mv) => mv.periodIndex >= startPeriodIdx && mv.monthKey <= withKit.shockEndMonthKey,
  );
  const avgNet =
    shockWindowViews.length > 0
      ? shockWindowViews
          .reduce((s, mv) => s.plus(D(mv.ownNetCashflow)), new Decimal(0))
          .div(shockWindowViews.length)
      : new Decimal(0);

  const baseLast = baseCalc.monthlyViews[Math.min(baseCalc.monthlyViews.length - 1, ledger.horizonMonths)];
  const shockLast = withKit.calc.monthlyViews[Math.min(withKit.calc.monthlyViews.length - 1, ledger.horizonMonths)];
  const endingNetWorthDelta = D(shockLast?.endingNetWorth ?? shockLast?.closingBalance ?? '0').minus(
    D(baseLast?.endingNetWorth ?? baseLast?.closingBalance ?? '0'),
  );

  const displayLen = Math.min(
    baseCalc.monthlyViews.length,
    withKit.calc.monthlyViews.length,
    Math.max(25, ledger.horizonMonths + 1),
  );
  const overlaySeries: CareerShockOverlayPoint[] = [];
  for (let i = 0; i < displayLen; i++) {
    const b = baseCalc.monthlyViews[i];
    const s = withKit.calc.monthlyViews[i];
    overlaySeries.push({
      periodIndex: b.periodIndex,
      monthKey: b.monthKey,
      label: b.label,
      baseCash: toMoney2(b.closingBalance),
      shockCash: toMoney2(s.closingBalance),
      baseNetWorth: toMoney2(b.endingNetWorth ?? b.closingBalance),
      shockNetWorth: toMoney2(s.endingNetWorth ?? s.closingBalance),
    });
  }

  return {
    spec,
    survivesWithoutGap: rWith.firstNegDate === null,
    runwayDays: rWith.days,
    runwayMonths: Number((rWith.days / 30).toFixed(1)),
    baselineRunwayDays: rBase.days,
    hemorrhageKitExtraDays: Math.max(0, rWith.days - rBase.days),
    solventEntireHorizon: rWith.firstNegDate === null,
    firstZeroDate: rWith.firstNegDate,
    minCashDuringHorizon: toMoney2(rWith.minCash),
    minCashDate: rWith.minDate,
    cashRequiredToSurvive: rWith.minCash.lt(0) ? toMoney2(rWith.minCash.neg()) : '0.00',
    avgMonthlyNetDuringShock: toMoney2(avgNet),
    endingNetWorthDelta: toMoney2(endingNetWorthDelta),
    survivalFloor,
    overlaySeries,
    identityPassed: withKit.calc.identityCheck.passed,
  };
}

// ================= 3. True IRR Loan Truth Mirror ("真实利率照妖镜") =================

export type LoanQuoteInputMode = 'monthly_payment' | 'monthly_fee_pct' | 'daily_rate' | 'apr';

export interface LoanTruthMirrorInput {
  principal: string;
  periods: number;
  quoteMode: LoanQuoteInputMode;
  /** Exact monthly payment when quoteMode === 'monthly_payment' */
  monthlyPayment?: string;
  /** Flat monthly fee % on original principal (e.g. '0.65' means 0.65%/mo) */
  monthlyFeePct?: string;
  /** Daily interest rate % (e.g. '0.05' means 万分之五 = 0.05%/day) */
  dailyRatePct?: string;
  /** Quoted annual rate % when quoteMode === 'apr' */
  aprPct?: string;
  /** Optional user monthly take-home income to translate interest burned into workdays */
  userMonthlyIncome?: string | null;
}

export type LoanRiskTier = 'fair' | 'moderate' | 'high' | 'trap';

export interface LoanTruthMirrorReport {
  principal: string;
  periods: number;
  monthlyPayment: string;
  totalRepayment: string;
  totalInterest: string;
  /** True annualized effective interest rate (IRR * 12) % */
  trueEffectiveAprPct: string;
  /** Nominal headline rate % advertised by lender (e.g. 0.65%*12 = 7.80%) */
  nominalHeadlineAprPct: string;
  /** Multiplier = trueEffectiveApr / nominalHeadlineApr (e.g. 1.82x for flat monthly fee traps!) */
  illusionMultiplier: number | null;
  riskTier: LoanRiskTier;
  /** Days of labor burned purely on interest (based on monthlyIncome / 22 workdays) */
  extraWorkDaysForInterest: number | null;
  /** True when trueEffectiveAprPct > 14.5% (approaching/exceeding 4x China LPR judicial ceiling) */
  exceedsJudicialWarning: boolean;
}

function solveMonthlyIrrExact(principal: Decimal, monthlyPayment: Decimal, periods: number): Decimal {
  if (principal.lte(0) || periods <= 0) return new Decimal(0);
  const zeroPmt = principal.div(periods);
  if (monthlyPayment.lte(zeroPmt.plus('0.0001'))) return new Decimal(0);

  let lo = 0;
  let hi = 1.0; // up to 100%/mo
  const target = principal.toNumber();
  const pmt = monthlyPayment.toNumber();
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const pv = pmt * ((1 - Math.pow(1 + mid, -periods)) / mid);
    if (pv > target) lo = mid;
    else hi = mid;
  }
  return new Decimal((lo + hi) / 2);
}

export function analyzeLoanTruthMirror(input: LoanTruthMirrorInput): LoanTruthMirrorReport {
  const principal = Decimal.max(0, D(input.principal || '0'));
  const periods = Math.max(1, Math.min(360, Math.round(input.periods || 12)));

  let monthlyPayment = new Decimal(0);
  let nominalHeadlineApr = new Decimal(0);

  if (principal.gt(0)) {
    if (input.quoteMode === 'monthly_payment') {
      monthlyPayment = Decimal.max(0, D(input.monthlyPayment || '0'));
      const totalInt = Decimal.max(0, monthlyPayment.mul(periods).minus(principal));
      nominalHeadlineApr = totalInt.div(principal).div(periods).mul(12).mul(100);
    } else if (input.quoteMode === 'monthly_fee_pct') {
      const feePct = Decimal.max(0, D(input.monthlyFeePct || '0'));
      const monthlyFee = principal.mul(feePct).div(100);
      monthlyPayment = principal.div(periods).plus(monthlyFee);
      nominalHeadlineApr = feePct.mul(12);
    } else if (input.quoteMode === 'daily_rate') {
      const dailyPct = Decimal.max(0, D(input.dailyRatePct || '0'));
      const annualRate = dailyPct.mul(365);
      nominalHeadlineApr = annualRate;
      const r = annualRate.div(100).div(12);
      if (r.gt(0)) {
        const pow = new Decimal(1).plus(r).pow(periods);
        monthlyPayment = principal.mul(r).mul(pow).div(pow.minus(1));
      } else {
        monthlyPayment = principal.div(periods);
      }
    } else {
      const apr = Decimal.max(0, D(input.aprPct || '0'));
      nominalHeadlineApr = apr;
      const r = apr.div(100).div(12);
      if (r.gt(0)) {
        const pow = new Decimal(1).plus(r).pow(periods);
        monthlyPayment = principal.mul(r).mul(pow).div(pow.minus(1));
      } else {
        monthlyPayment = principal.div(periods);
      }
    }
  }

  const totalRepayment = monthlyPayment.mul(periods);
  const totalInterest = Decimal.max(0, totalRepayment.minus(principal));
  const monthlyIrr = solveMonthlyIrrExact(principal, monthlyPayment, periods);
  const trueEffectiveApr = monthlyIrr.mul(12).mul(100);

  const illusionMultiplier =
    input.quoteMode === 'monthly_fee_pct' && nominalHeadlineApr.gt('0.01')
      ? Number(trueEffectiveApr.div(nominalHeadlineApr).toFixed(2))
      : null;

  const aprNum = trueEffectiveApr.toNumber();
  const riskTier: LoanRiskTier =
    aprNum <= 6 ? 'fair' : aprNum <= 12 ? 'moderate' : aprNum <= 15.4 ? 'high' : 'trap';

  const income = isNonEmptyDecimal(input.userMonthlyIncome) ? D(input.userMonthlyIncome) : new Decimal(0);
  const dailyWage = income.gt(0) ? income.div(22) : new Decimal(0);
  const extraWorkDaysForInterest =
    dailyWage.gt(0) && totalInterest.gt(0)
      ? Number(totalInterest.div(dailyWage).toFixed(1))
      : null;

  return {
    principal: toMoney2(principal),
    periods,
    monthlyPayment: toMoney2(monthlyPayment),
    totalRepayment: toMoney2(totalRepayment),
    totalInterest: toMoney2(totalInterest),
    trueEffectiveAprPct: toExactStr(trueEffectiveApr.toDecimalPlaces(2)),
    nominalHeadlineAprPct: toExactStr(nominalHeadlineApr.toDecimalPlaces(2)),
    illusionMultiplier,
    riskTier,
    extraWorkDaysForInterest,
    exceedsJudicialWarning: aprNum >= 14.5,
  };
}
