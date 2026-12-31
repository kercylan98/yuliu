import { D, Decimal, toMoney2 } from './decimal.js';
import {
  computeFinancingMonthlyPayment,
  getEffectiveRecurringAmount,
  resolveInvestmentCategory,
} from './engine.js';
import { runMonteCarloAndStressTest, type MonteCarloPoint } from './decisions.js';
import { computeAutoKillLine } from './rescue.js';
import type {
  CalculationResult,
  Entry,
  FinancingPayload,
  IncomePayload,
  InvestmentPayload,
  Ledger,
  LiabilityPayload,
  MonthlyView,
  PrePeriod,
  RecurringPayload,
  RetirementProfileConfig,
} from './types.js';

export type PensionEstimatorMode = 'cn_formula' | 'direct';

export interface RetirementPlanInput {
  /** User's current age (18..75) */
  currentAge: number;
  /** Target age to stop main work (currentAge..75, e.g. 30, 35, 45, 55, 60) */
  retireAge: number;
  /** Statutory age when public pension payments actually begin (50..75, e.g. 55, 60, 63, 65, 67) */
  pensionStartAge: number;
  /** Planning horizon end age (retireAge+5..105, default 90) */
  lifeExpectancy: number;
  /** Current total investable assets (liquid cash + investments) */
  currentAssets: string;
  /** Monthly net savings / investment contributions while working */
  monthlySavings: string;
  /** Nominal annual return % during working/accumulation years */
  preRetireReturnPct: string;
  /** Nominal annual return % after stopping work (typically more conservative) */
  postRetireReturnPct: string;
  /** Expected annual inflation % (default '2.5') */
  inflationPct: string;
  /** Desired monthly retirement lifestyle spend in TODAY's purchasing power */
  targetMonthlyPensionToday: string;

  /** Statutory pension modeling mode */
  pensionMode: PensionEstimatorMode;
  /** Used when pensionMode === 'direct': estimated public/corporate monthly pension in TODAY's money starting at pensionStartAge */
  directMonthlyPensionToday: string;

  /** China statutory social security formula inputs (when pensionMode === 'cn_formula') */
  cnLocalAvgWage: string; // e.g. '9000'
  cnContribIndex: string; // 0.6..3.0, e.g. '1.0'
  cnPaidYearsNow: number; // years already contributed
  cnMinContribYears: number; // e.g. 15 or 20
  cnPersonalAccountNow: string; // existing personal pension account balance
  cnMonthlyPersonalContrib: string; // 8% of wage base going into personal account while working
  /** If stopping work before reaching cnMinContribYears, whether to self-pay flexible social security during bridge gap */
  cnSelfPayBridgeToMinYears: boolean;
  /** Monthly self-pay flexible social security + medical cost in TODAY's money during bridge gap (until min years reached) */
  cnBridgeSelfPayMonthlyToday: string;

  /** Optional light side income / Barista FIRE monthly income during bridge gap (retireAge..pensionStartAge) in TODAY's money */
  bridgeSideIncomeToday: string;
  /** Optional healthcare step-up: +15% real living/medical spend from age 65, +30% from age 75 */
  healthcareStepUp: boolean;
  /** Stress test: -25% bear market drop in the first year immediately after stopping work */
  earlyBearShock: boolean;
  /** Annual portfolio volatility % for 500-path Monte Carlo (default 14) */
  annualVolatilityPct: number;
  /** Optional Household Partner dual-member pension stream */
  partnerEnabled?: boolean;
  partnerAgeOffset?: number; // partnerAge - primaryAge (e.g. -2 means partner is 2 years younger)
  partnerPensionStartAge?: number;
  partnerMonthlyPensionToday?: string;
}

export interface RetirementYearPoint {
  age: number;
  calendarYear: number;
  phase: 'accumulating' | 'bridge' | 'pension';
  startAssetsReal: number;
  endAssetsReal: number;
  endAssetsNominal: number;
  annualSavingsReal: number;
  annualExpenseReal: number;
  annualPensionReal: number;
  annualSideIncomeReal: number;
  annualSocialSelfPayReal: number;
  annualInvestmentGainReal: number;
  netChangeReal: number;
  /** Monte Carlo real percentiles at end of this age */
  p10Real: number;
  p50Real: number;
  p90Real: number;
}

export type RetirementOutcomeStatus =
  | 'perpetual_growth'
  | 'soft_landing'
  | 'depletes_early';

export interface RetirementPlanReport {
  input: RetirementPlanInput;
  baseYear: number;
  yearsToRetire: number;
  bridgeYears: number;
  pensionYears: number;
  totalPostWorkYears: number;

  /** Statutory pension summary (all real values expressed in TODAY's purchasing power) */
  pension: {
    totalPaidYearsAtClaim: number;
    meetsMinYears: boolean;
    selfPaidBridgeYears: number;
    estimatedMonthlyToday: string;
    estimatedMonthlyNominalAtClaim: string;
    basicPartToday: string;
    personalPartToday: string;
    divisorMonths: number;
  };

  /** Retirement day & max sustainable monthly payout */
  atRetire: {
    assetsAtRetireReal: string;
    assetsAtRetireNominal: string;
    /** Exact maximum sustainable monthly spending (in TODAY's money) from retireAge to lifeExpectancy */
    sustainableMonthlyToday: string;
    sustainableMonthlyNominalAtRetire: string;
    /** Monthly payout in TODAY's money during bridge gap (self-draw + side income) vs after pensionStartAge */
    bridgeMonthlyBudgetToday: string;
    postPensionMonthlyBudgetToday: string;
    /** Target monthly spend in nominal money on retirement day (illustrates inflation reality) */
    targetMonthlyNominalAtRetire: string;
  };

  /** Post-work survival & growth analysis */
  survival: {
    status: RetirementOutcomeStatus;
    survivesToLifeExpectancy: boolean;
    /** Exact fractional age when assets cross 0, or null if survives */
    depletionAge: number | null;
    /** Years post-work before depletion (or totalPostWorkYears if survives) */
    sustainableYearsAfterRetire: number;
    /** Number of post-work years where portfolio actually grows after covering expenses */
    postWorkGrowthYears: number;
    endAssetsReal: string;
    endAssetsNominal: string;
    peakAssetsReal: string;
    peakAssetsAge: number;
    /** Immediate post-retire year-1 annual passive return vs annual living expense (real) */
    year1PassiveCoverPct: number;
    /** 500-path deterministic Monte Carlo results */
    monteCarlo: {
      simulations: number;
      survivalRatePct: number;
      p10EndAssetsReal: string;
      p50EndAssetsReal: string;
      p90EndAssetsReal: string;
    };
  };

  /** 4-Lever Reverse-Solver: How to achieve targetMonthlyPensionToday at retireAge */
  reversePlan: {
    /** Exact real startup nest egg (in TODAY's money) required on retireAge birthday */
    requiredAssetsAtRetireReal: string;
    /** Positive = shortfall, <= 0 = already on track with surplus */
    gapAtRetireReal: string;
    isAlreadyOnTrack: boolean;
    /** Lever A: Exact monthly savings required from currentAge to retireAge */
    requiredMonthlySavings: string;
    extraMonthlySavingsNeeded: string;
    /** Lever B: Earliest age (currentAge..75) user can safely retire without changing savings or target spend */
    earliestSafeRetireAge: number | null;
    delayYearsNeeded: number | null;
    /** Lever C: Barista FIRE — monthly side income during bridge gap (retireAge..pensionStartAge) to close gap */
    bridgeSideIncomeToCloseGapToday: string | null;
    /** How much startup capital is saved per 1,000/mo of bridge side income (or total saved by Barista plan) */
    fireReductionBySideIncomeReal: string;
    /** Lever D: Nominal annual return % needed if keeping savings & retireAge unchanged (null if > 20% or 0 yrs to retire) */
    requiredAnnualReturnPct: string | null;
    /** Max target monthly pension achievable right now without changing plan */
    currentTrajectoryMonthlyToday: string;
  };

  trajectory: RetirementYearPoint[];
}

/** Official China statutory personal pension account divisor months by claim age */
const CN_DIVISOR_TABLE: Array<[number, number]> = [
  [50, 195],
  [55, 170],
  [58, 152],
  [60, 139],
  [61, 132],
  [62, 125],
  [63, 117],
  [64, 109],
  [65, 101],
  [66, 93],
  [67, 84],
  [68, 75],
  [69, 65],
  [70, 56],
];

export function getCnDivisorMonths(claimAge: number): number {
  const clamped = Math.max(50, Math.min(70, Math.round(claimAge)));
  for (let i = 0; i < CN_DIVISOR_TABLE.length; i++) {
    if (CN_DIVISOR_TABLE[i][0] === clamped) return CN_DIVISOR_TABLE[i][1];
    if (CN_DIVISOR_TABLE[i][0] > clamped && i > 0) {
      const [a0, d0] = CN_DIVISOR_TABLE[i - 1];
      const [a1, d1] = CN_DIVISOR_TABLE[i];
      const t = (clamped - a0) / (a1 - a0);
      return Math.round(d0 + t * (d1 - d0));
    }
  }
  return 139;
}

export function createDefaultRetirementInput(): RetirementPlanInput {
  return {
    currentAge: 28,
    retireAge: 42,
    pensionStartAge: 63,
    lifeExpectancy: 90,
    currentAssets: '150000',
    monthlySavings: '6000',
    preRetireReturnPct: '6.5',
    postRetireReturnPct: '4.5',
    inflationPct: '2.5',
    targetMonthlyPensionToday: '7000',
    pensionMode: 'cn_formula',
    directMonthlyPensionToday: '3800',
    cnLocalAvgWage: '9500',
    cnContribIndex: '1.0',
    cnPaidYearsNow: 5,
    cnMinContribYears: 20,
    cnPersonalAccountNow: '35000',
    cnMonthlyPersonalContrib: '760',
    cnSelfPayBridgeToMinYears: true,
    cnBridgeSelfPayMonthlyToday: '1400',
    bridgeSideIncomeToday: '0',
    healthcareStepUp: true,
    earlyBearShock: false,
    annualVolatilityPct: 14,
  };
}

/**
 * Computes exact integer age in years from an ISO birth date (`YYYY-MM-DD`) relative to
 * `referenceDate` (defaults to today's local date). Returns `null` if invalid or out of 0..120.
 */
export function computeAgeFromBirthDate(
  birthDate?: string | null,
  referenceDate?: string | null,
): number | null {
  if (!birthDate) return null;
  const m = birthDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const by = Number(m[1]);
  const bm = Number(m[2]);
  const bd = Number(m[3]);
  if (bm < 1 || bm > 12 || bd < 1 || bd > 31) return null;

  let ry: number;
  let rm: number;
  let rd: number;
  const refMatch = referenceDate?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (refMatch) {
    ry = Number(refMatch[1]);
    rm = Number(refMatch[2]);
    rd = Number(refMatch[3]);
  } else {
    const now = new Date();
    ry = now.getFullYear();
    rm = now.getMonth() + 1;
    rd = now.getDate();
  }

  let age = ry - by;
  if (rm < bm || (rm === bm && rd < bd)) age -= 1;
  if (age < 0 || age > 120) return null;
  return age;
}

/** Seed realistic defaults automatically from the user's active Yuliu Ledger + saved retirementProfile */
export function seedRetirementInputFromLedger(
  ledger: Ledger,
  _prePeriod: PrePeriod,
  entries: Entry[],
  referenceDate?: string | null,
): RetirementPlanInput {
  const base = createDefaultRetirementInput();
  let initialInv = new Decimal(0);
  let monthlyIncome = new Decimal(0);
  let monthlyLiving = new Decimal(0);
  let monthlyDca = new Decimal(0);
  let weightedReturnNum = new Decimal(0);
  let pensionInitial = new Decimal(0);
  let pensionMonthly = new Decimal(0);
  let hasPensionEntries = false;

  for (const e of entries) {
    if (!e.isActive) continue;
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      const amt = D(p.amount || '0');
      if (p.frequency === 'monthly') monthlyIncome = monthlyIncome.plus(amt);
      else if (p.frequency === 'quarterly') monthlyIncome = monthlyIncome.plus(amt.div(3));
      else if (p.frequency === 'yearly') monthlyIncome = monthlyIncome.plus(amt.div(12));
    } else if (e.kind === 'recurring') {
      const p = e.payload as RecurringPayload;
      const eff = getEffectiveRecurringAmount(p);
      if (p.frequency === 'monthly') monthlyLiving = monthlyLiving.plus(eff);
      else if (p.frequency === 'quarterly') monthlyLiving = monthlyLiving.plus(eff.div(3));
      else if (p.frequency === 'yearly') monthlyLiving = monthlyLiving.plus(eff.div(12));
    } else if (e.kind === 'investment') {
      const p = e.payload as InvestmentPayload;
      const cat = resolveInvestmentCategory(e.name, p);
      const initVal = D(p.initialPrincipal || '0');
      const amt = D(p.amount || '0');
      const mAmt = p.frequency === 'yearly' ? amt.div(12) : amt;
      if (cat === 'pension') {
        hasPensionEntries = true;
        pensionInitial = pensionInitial.plus(initVal);
        pensionMonthly = pensionMonthly.plus(mAmt);
      } else {
        initialInv = initialInv.plus(initVal);
        monthlyDca = monthlyDca.plus(mAmt);
        const r =
          p.returnRatePeriod === 'monthly'
            ? D(p.returnRate || '0').mul(12)
            : D(p.returnRate || '0');
        weightedReturnNum = weightedReturnNum.plus(mAmt.mul(r));
      }
    }
  }

  if (hasPensionEntries) {
    base.cnPersonalAccountNow = pensionInitial.toFixed(0);
    if (pensionMonthly.gt(0)) {
      base.cnMonthlyPersonalContrib = pensionMonthly.toFixed(0);
    }
  }

  const totalAssets = Decimal.max(0, D(ledger.startingCash || '0').plus(initialInv));
  const rawNetSave = Decimal.max(0, monthlyIncome.minus(monthlyLiving));
  const suggestedMonthlySavings = monthlyDca.gt(0)
    ? Decimal.max(monthlyDca, rawNetSave)
    : rawNetSave;

  if (totalAssets.gt(0)) {
    base.currentAssets = totalAssets.toFixed(0);
  }
  if (suggestedMonthlySavings.gt(0)) {
    base.monthlySavings = suggestedMonthlySavings.toFixed(0);
  }
  if (monthlyLiving.gt(500)) {
    base.targetMonthlyPensionToday = monthlyLiving.toFixed(0);
  }
  if (monthlyDca.gt(0) && weightedReturnNum.gt(0)) {
    const avgApr = Decimal.min(15, Decimal.max(2, weightedReturnNum.div(monthlyDca)));
    base.preRetireReturnPct = avgApr.toFixed(1);
  }

  // Merge user's persisted ledger.retirementProfile while keeping live ledger metrics synced unless explicitly overridden
  const saved: RetirementProfileConfig | undefined = ledger.retirementProfile;
  if (saved) {
    if (saved.currentAge !== undefined) base.currentAge = saved.currentAge;
    if (saved.retireAge !== undefined) base.retireAge = saved.retireAge;
    if (saved.pensionStartAge !== undefined) base.pensionStartAge = saved.pensionStartAge;
    if (saved.lifeExpectancy !== undefined) base.lifeExpectancy = saved.lifeExpectancy;
    if (saved.postRetireReturnPct !== undefined) base.postRetireReturnPct = saved.postRetireReturnPct;
    if (saved.inflationPct !== undefined) base.inflationPct = saved.inflationPct;
    if (saved.pensionMode !== undefined) base.pensionMode = saved.pensionMode;
    if (saved.directMonthlyPensionToday !== undefined)
      base.directMonthlyPensionToday = saved.directMonthlyPensionToday;
    if (saved.cnLocalAvgWage !== undefined) base.cnLocalAvgWage = saved.cnLocalAvgWage;
    if (saved.cnContribIndex !== undefined) base.cnContribIndex = saved.cnContribIndex;
    if (saved.cnPaidYearsNow !== undefined) base.cnPaidYearsNow = saved.cnPaidYearsNow;
    if (saved.cnMinContribYears !== undefined) base.cnMinContribYears = saved.cnMinContribYears;
    if (saved.cnPersonalAccountNow !== undefined) base.cnPersonalAccountNow = saved.cnPersonalAccountNow;
    if (saved.cnMonthlyPersonalContrib !== undefined)
      base.cnMonthlyPersonalContrib = saved.cnMonthlyPersonalContrib;
    if (saved.cnSelfPayBridgeToMinYears !== undefined)
      base.cnSelfPayBridgeToMinYears = saved.cnSelfPayBridgeToMinYears;
    if (saved.cnBridgeSelfPayMonthlyToday !== undefined)
      base.cnBridgeSelfPayMonthlyToday = saved.cnBridgeSelfPayMonthlyToday;
    if (saved.bridgeSideIncomeToday !== undefined)
      base.bridgeSideIncomeToday = saved.bridgeSideIncomeToday;
    if (saved.healthcareStepUp !== undefined) base.healthcareStepUp = saved.healthcareStepUp;
    if (saved.earlyBearShock !== undefined) base.earlyBearShock = saved.earlyBearShock;
    if (saved.annualVolatilityPct !== undefined) base.annualVolatilityPct = saved.annualVolatilityPct;
    if (saved.overrideCurrentAssets) base.currentAssets = saved.overrideCurrentAssets;
    if (saved.overrideMonthlySavings) base.monthlySavings = saved.overrideMonthlySavings;
    if (saved.overrideTargetMonthlyToday)
      base.targetMonthlyPensionToday = saved.overrideTargetMonthlyToday;
    if (saved.overridePreRetireReturnPct)
      base.preRetireReturnPct = saved.overridePreRetireReturnPct;
  }

  // If the ledger has an explicit birthDate, ALWAYS derive currentAge from it as the single source of truth!
  const derivedAge = computeAgeFromBirthDate(ledger.birthDate, referenceDate);
  if (derivedAge !== null) {
    base.currentAge = Math.max(18, Math.min(75, derivedAge));
    if (saved?.retireAge === undefined && base.retireAge <= base.currentAge) {
      base.retireAge = Math.min(75, Math.max(base.currentAge + 5, 55));
    } else if (base.retireAge < base.currentAge) {
      base.retireAge = base.currentAge;
    }
    if (base.lifeExpectancy < Math.max(base.retireAge, base.pensionStartAge) + 5) {
      base.lifeExpectancy = Math.min(105, Math.max(base.retireAge, base.pensionStartAge) + 5);
    }
  }

  // Seed household dual-member partner pension stream if enabled on ledger
  if (ledger.partnerProfile?.enabled) {
    const pp = ledger.partnerProfile;
    const partnerCurrentAge = computeAgeFromBirthDate(pp.birthDate, referenceDate);
    base.partnerEnabled = true;
    base.partnerAgeOffset =
      partnerCurrentAge !== null ? partnerCurrentAge - base.currentAge : 0;
    base.partnerPensionStartAge = Math.max(50, Math.min(75, Math.round(pp.pensionStartAge ?? 58)));
    base.partnerMonthlyPensionToday = pp.estimatedMonthlyPensionToday || '0';
  }

  return base;
}

export interface LedgerGlobalSnapshot {
  killLineAmount: string;
  hitsKillLine: boolean;
  runwayDays: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  healthScore: number;
  stressSeries: MonteCarloPoint[];
  stressGoalSuccessRatePct: number | null;
  hasCashFluctuation: boolean;
  hasPensionEntries: boolean;
  hasProvidentEntries: boolean;
  retirement: RetirementPlanReport;
}

/**
 * Computes ONE unified global analysis snapshot directly driven by the active Ledger.
 * Every edit to any entry in the ledger automatically refreshes Kill-Line, Runway, Resilience Grade & Retirement!
 */
export function computeLedgerGlobalSnapshot(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  monthlyViews: MonthlyView[],
  globalMinBalance: string,
  firstNegativeDate: string | null,
  baseCalc?: CalculationResult,
): LedgerGlobalSnapshot {
  const autoKill = computeAutoKillLine(entries, monthlyViews, ledger.liquidityPool);
  const hitsKillLine =
    D(globalMinBalance).lt(D(autoKill.breachFloor).minus('0.005')) ||
    firstNegativeDate !== null;

  let monthlyBurn = new Decimal(0);
  for (const e of entries) {
    if (!e.isActive) continue;
    if (e.kind === 'recurring') {
      const p = e.payload as RecurringPayload;
      const eff = getEffectiveRecurringAmount(p);
      if (p.frequency === 'monthly') monthlyBurn = monthlyBurn.plus(eff);
      else if (p.frequency === 'quarterly') monthlyBurn = monthlyBurn.plus(eff.div(3));
      else if (p.frequency === 'yearly') monthlyBurn = monthlyBurn.plus(eff.div(12));
    } else if (e.kind === 'liability') {
      const p = e.payload as LiabilityPayload;
      if ((p.remainingPeriods ?? 0) > 0) monthlyBurn = monthlyBurn.plus(D(p.monthly || '0'));
    } else if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      if ((p.periods ?? 0) > 0) monthlyBurn = monthlyBurn.plus(computeFinancingMonthlyPayment(p));
    }
  }
  const liquidStart = Decimal.max(0, D(ledger.startingCash || '0'));
  const runwayDays = monthlyBurn.gt(0)
    ? Math.min(3650, Math.max(0, Math.round(liquidStart.div(monthlyBurn).mul(30).toNumber())))
    : 999;

  const stress = runMonteCarloAndStressTest(ledger, prePeriod, entries, {
    simulations: 120,
    annualVolatilityPct: 14,
    baseCalc,
  });

  // Use exact day-level zero-income simulation runway from stress engine (avoids bogus "0天" when ledger starts near payday with small startingCash)
  const effectiveRunwayDays = Math.max(stress.runwayDaysLean, runwayDays);

  const retireInput = seedRetirementInputFromLedger(ledger, prePeriod, entries);
  const retirement = evaluateRetirementPlan(retireInput);
  const hasPensionEntries = entries.some(
    (e) =>
      e.isActive &&
      e.kind === 'investment' &&
      resolveInvestmentCategory(e.name, e.payload as InvestmentPayload) === 'pension',
  );
  const hasProvidentEntries = entries.some(
    (e) =>
      e.isActive &&
      e.kind === 'investment' &&
      resolveInvestmentCategory(e.name, e.payload as InvestmentPayload) === 'provident_fund',
  );

  return {
    killLineAmount: autoKill.killLineAmount,
    hitsKillLine,
    runwayDays: effectiveRunwayDays,
    grade: stress.grade,
    healthScore: stress.score,
    stressSeries: stress.monteCarlo.series,
    stressGoalSuccessRatePct: stress.monteCarlo.goalSuccessRatePct,
    hasCashFluctuation: Boolean(stress.monteCarlo.hasCashFluctuation),
    hasPensionEntries,
    hasProvidentEntries,
    retirement,
  };
}

function sanitizeInput(raw: RetirementPlanInput): RetirementPlanInput {
  const currentAge = Math.max(18, Math.min(75, Math.round(raw.currentAge || 28)));
  const retireAge = Math.max(currentAge, Math.min(75, Math.round(raw.retireAge || currentAge)));
  const pensionStartAge = Math.max(50, Math.min(75, Math.round(raw.pensionStartAge || 60)));
  const lifeExpectancy = Math.max(
    Math.max(retireAge + 5, pensionStartAge + 5),
    Math.min(105, Math.round(raw.lifeExpectancy || 90)),
  );
  return {
    ...raw,
    currentAge,
    retireAge,
    pensionStartAge,
    lifeExpectancy,
    cnPaidYearsNow: Math.max(0, Math.min(45, Math.round(raw.cnPaidYearsNow || 0))),
    cnMinContribYears: Math.max(10, Math.min(35, Math.round(raw.cnMinContribYears || 20))),
    annualVolatilityPct: Math.max(0, Math.min(35, Number(raw.annualVolatilityPct) || 0)),
  };
}

function computeStatutoryPension(input: RetirementPlanInput) {
  const inf = Math.max(0, Math.min(0.15, (Number(input.inflationPct) || 0) / 100));
  const yearsToRetire = Math.max(0, input.retireAge - input.currentAge);
  const yearsToClaim = Math.max(0, input.pensionStartAge - input.currentAge);
  const workingYearsBeforeClaim = Math.max(
    0,
    Math.min(input.retireAge, input.pensionStartAge) - input.currentAge,
  );
  const bridgeYears = Math.max(0, input.pensionStartAge - input.retireAge);
  const divisorMonths = getCnDivisorMonths(input.pensionStartAge);

  if (input.pensionMode === 'direct') {
    const monthlyToday = Math.max(0, Number(D(input.directMonthlyPensionToday || '0').toFixed(2)));
    const nominalAtClaim = monthlyToday * Math.pow(1 + inf, yearsToClaim);
    return {
      totalPaidYearsAtClaim: input.cnPaidYearsNow + workingYearsBeforeClaim,
      meetsMinYears: monthlyToday > 0,
      selfPaidBridgeYears: 0,
      monthlyToday,
      nominalAtClaim,
      basicPartToday: monthlyToday,
      personalPartToday: 0,
      divisorMonths,
    };
  }

  // China statutory employee pension formula (expressed cleanly in TODAY's purchasing power):
  // Real wage growth approx equals inflation (real wage growth ~ 0.5% conservative -> 0% conservative baseline in real terms)
  // Personal account grows at statutory bookkeeping interest rate (~3.5%-4% nominal -> ~1.5% real)
  const paidByWorkStop = input.cnPaidYearsNow + workingYearsBeforeClaim;
  const deficitYears = Math.max(0, input.cnMinContribYears - paidByWorkStop);
  const selfPaidBridgeYears =
    input.cnSelfPayBridgeToMinYears && bridgeYears > 0
      ? Math.min(bridgeYears, deficitYears)
      : 0;
  const totalPaidYearsAtClaim = paidByWorkStop + selfPaidBridgeYears;
  const meetsMinYears = totalPaidYearsAtClaim >= input.cnMinContribYears;

  const avgWage = Math.max(0, Number(D(input.cnLocalAvgWage || '9000').toFixed(2)));
  const idx = Math.max(0.6, Math.min(3.0, Number(D(input.cnContribIndex || '1').toFixed(2))));
  const personalNow = Math.max(0, Number(D(input.cnPersonalAccountNow || '0').toFixed(2)));
  const monthlyPersonal = Math.max(0, Number(D(input.cnMonthlyPersonalContrib || '0').toFixed(2)));
  // Flexible self-pay allocates ~40% of self-pay into personal account (8% of 20% flexible rate)
  const selfPayPersonalMonthly = Math.max(
    0,
    Number(D(input.cnBridgeSelfPayMonthlyToday || '0').toFixed(2)) * 0.4,
  );

  // Project personal account in real terms using conservative ~1.5% real statutory interest
  const personalRealRate = 0.015;
  let accReal = personalNow;
  for (let y = 0; y < yearsToClaim; y++) {
    accReal *= 1 + personalRealRate;
    if (y < workingYearsBeforeClaim) {
      accReal += monthlyPersonal * 12;
    } else if (y < workingYearsBeforeClaim + selfPaidBridgeYears) {
      accReal += selfPayPersonalMonthly * 12;
    }
  }

  if (!meetsMinYears) {
    // Below minimum statutory years: no monthly basic pension; personal account lump-sum amortized modestly or 0 monthly
    return {
      totalPaidYearsAtClaim,
      meetsMinYears: false,
      selfPaidBridgeYears,
      monthlyToday: 0,
      nominalAtClaim: 0,
      basicPartToday: 0,
      personalPartToday: 0,
      divisorMonths,
    };
  }

  const basicPartToday = avgWage * ((1 + idx) / 2) * totalPaidYearsAtClaim * 0.01;
  const personalPartToday = accReal / divisorMonths;
  const monthlyToday = basicPartToday + personalPartToday;
  const nominalAtClaim = monthlyToday * Math.pow(1 + inf, yearsToClaim);

  return {
    totalPaidYearsAtClaim,
    meetsMinYears: true,
    selfPaidBridgeYears,
    monthlyToday,
    nominalAtClaim,
    basicPartToday,
    personalPartToday,
    divisorMonths,
  };
}

interface SimOptions {
  overrideMonthlySavings?: number;
  overrideRetireAge?: number;
  overrideTargetMonthlyToday?: number;
  overrideBridgeSideIncomeToday?: number;
  overridePreReturnPct?: number;
  overridePostReturnPct?: number;
  overrideStartAssetsAtRetireReal?: number;
  startFromRetireAgeOnly?: boolean;
  yearlyReturnShocks?: number[]; // additive nominal return shock per simulated year
  /** Reuse precomputed statutory pension when retireAge is unchanged */
  precomputedPensionInfo?: ReturnType<typeof computeStatutoryPension>;
  /** Skip building full RetirementYearPoint row objects (used by binary searches & Monte Carlo) */
  lightweight?: boolean;
  /** Optional output buffer receiving per-year rounded endAssetsReal in lightweight mode */
  outEndAssets?: number[];
}

function healthcareMultiplier(age: number, enabled: boolean): number {
  if (!enabled) return 1;
  if (age >= 75) return 1.3;
  if (age >= 65) return 1.15;
  return 1;
}

/** Core deterministic real-term annual simulation (Fisher exact real return: (1+r)/(1+i) - 1) */
function simulatePath(
  baseInput: RetirementPlanInput,
  baseYear: number,
  opts: SimOptions = {},
) {
  const input: RetirementPlanInput =
    opts.overrideRetireAge !== undefined
      ? { ...baseInput, retireAge: opts.overrideRetireAge }
      : baseInput;
  const pensionInfo = opts.precomputedPensionInfo ?? computeStatutoryPension(input);
  const inf = Math.max(0, Math.min(0.15, (Number(input.inflationPct) || 0) / 100));
  const preNom = (opts.overridePreReturnPct ?? (Number(input.preRetireReturnPct) || 0)) / 100;
  const postNom = (opts.overridePostReturnPct ?? (Number(input.postRetireReturnPct) || 0)) / 100;
  const preRealBase = (1 + preNom) / (1 + inf) - 1;
  const postRealBase = (1 + postNom) / (1 + inf) - 1;

  const monthlySavings =
    opts.overrideMonthlySavings ?? Math.max(0, Number(input.monthlySavings) || 0);
  const targetMonthly =
    opts.overrideTargetMonthlyToday ?? Math.max(0, Number(input.targetMonthlyPensionToday) || 0);
  const bridgeSideMonthly =
    opts.overrideBridgeSideIncomeToday ?? Math.max(0, Number(input.bridgeSideIncomeToday) || 0);
  const bridgeSelfPayMonthly =
    input.pensionMode === 'cn_formula' && input.cnSelfPayBridgeToMinYears
      ? Math.max(0, Number(input.cnBridgeSelfPayMonthlyToday) || 0)
      : 0;
  const partnerMonthly =
    input.partnerEnabled && input.partnerMonthlyPensionToday
      ? Math.max(0, Number(input.partnerMonthlyPensionToday) || 0)
      : 0;
  const partnerAgeOffset = input.partnerAgeOffset ?? 0;
  const partnerClaimAge = input.partnerPensionStartAge ?? 58;

  const startAge = opts.startFromRetireAgeOnly ? input.retireAge : input.currentAge;
  let assetsReal =
    opts.overrideStartAssetsAtRetireReal !== undefined
      ? opts.overrideStartAssetsAtRetireReal
      : Math.max(0, Number(input.currentAssets) || 0);

  let assetsAtRetireReal = assetsReal;
  let depletionAge: number | null = null;
  let postWorkGrowthYears = 0;
  let peakAssetsReal = assetsReal;
  let peakAssetsAge = startAge;
  let year1PassiveCoverPct = 0;

  const lightweight = Boolean(opts.lightweight);
  const outEndAssets = opts.outEndAssets;
  const rows: Omit<RetirementYearPoint, 'p10Real' | 'p50Real' | 'p90Real'>[] = [];
  const totalSteps = Math.max(1, input.lifeExpectancy - startAge);

  for (let i = 0; i < totalSteps; i++) {
    const age = startAge + i;
    const yearsFromNow = age - input.currentAge;
    const isWorking = age < input.retireAge;

    if (age === input.retireAge) {
      assetsAtRetireReal = assetsReal;
    }

    const startAssetsReal = assetsReal;
    let realRate = isWorking ? preRealBase : postRealBase;
    if (opts.yearlyReturnShocks && opts.yearlyReturnShocks[i] !== undefined) {
      const shockedNom = (isWorking ? preNom : postNom) + opts.yearlyReturnShocks[i];
      realRate = (1 + shockedNom) / (1 + inf) - 1;
    }
    if (!isWorking && input.earlyBearShock && age === input.retireAge) {
      realRate = (1 - 0.25) / (1 + inf) - 1;
    }

    let annualSavingsReal = 0;
    let annualExpenseReal = 0;
    let annualPensionReal = 0;
    let annualSideIncomeReal = 0;
    let annualSocialSelfPayReal = 0;

    if (isWorking) {
      annualSavingsReal = monthlySavings * 12;
    } else {
      annualExpenseReal = targetMonthly * 12 * healthcareMultiplier(age, input.healthcareStepUp);
      if (age >= input.pensionStartAge) {
        annualPensionReal = pensionInfo.monthlyToday * 12;
      } else {
        annualSideIncomeReal = bridgeSideMonthly * 12;
        const yearsSinceRetire = age - input.retireAge;
        if (yearsSinceRetire < pensionInfo.selfPaidBridgeYears) {
          annualSocialSelfPayReal = bridgeSelfPayMonthly * 12;
        }
      }
      // Add household partner pension stream once partner reaches their own statutory pensionStartAge!
      if (partnerMonthly > 0 && age + partnerAgeOffset >= partnerClaimAge) {
        annualPensionReal += partnerMonthly * 12;
      }
    }

    const netCashflowReal =
      annualSavingsReal + annualPensionReal + annualSideIncomeReal - annualExpenseReal - annualSocialSelfPayReal;

    // Mid-year cashflow approximation: existing balance compounds full year, cashflow compounds half-year
    const baseForGain = Math.max(0, startAssetsReal + netCashflowReal * 0.5);
    const annualInvestmentGainReal = startAssetsReal > 0 ? baseForGain * realRate : 0;
    const rawEnd = startAssetsReal + netCashflowReal + annualInvestmentGainReal;

    if (!lightweight && !isWorking && age === input.retireAge && annualExpenseReal > 0) {
      year1PassiveCoverPct = Math.round(
        ((Math.max(0, annualInvestmentGainReal) + annualPensionReal + annualSideIncomeReal) /
          (annualExpenseReal + annualSocialSelfPayReal)) *
          100,
      );
    }

    if (rawEnd <= 0 && depletionAge === null && !isWorking) {
      const drop = Math.max(1, startAssetsReal - rawEnd);
      const frac = Math.max(0, Math.min(0.99, startAssetsReal / drop));
      depletionAge = Number((age + frac).toFixed(1));
      if (lightweight && !outEndAssets) {
        return {
          rows,
          pensionInfo,
          assetsAtRetireReal,
          endAssetsReal: 0,
          depletionAge,
          survives: false,
          postWorkGrowthYears,
          peakAssetsReal,
          peakAssetsAge,
          year1PassiveCoverPct,
        };
      }
    }

    const endAssetsReal = Math.max(0, rawEnd);
    if (outEndAssets) {
      outEndAssets[i] = Math.round(endAssetsReal * 100) / 100;
    } else if (!lightweight) {
      const phase: RetirementYearPoint['phase'] = isWorking
        ? 'accumulating'
        : age < input.pensionStartAge
          ? 'bridge'
          : 'pension';
      const netChangeReal = endAssetsReal - startAssetsReal;
      if (!isWorking && netChangeReal > 1 && depletionAge === null) {
        postWorkGrowthYears += 1;
      }
      if (endAssetsReal > peakAssetsReal) {
        peakAssetsReal = endAssetsReal;
        peakAssetsAge = age + 1;
      }

      const infFactor = Math.pow(1 + inf, yearsFromNow + 1);
      rows.push({
        age: age + 1,
        calendarYear: baseYear + yearsFromNow + 1,
        phase,
        startAssetsReal: Number(startAssetsReal.toFixed(2)),
        endAssetsReal: Number(endAssetsReal.toFixed(2)),
        endAssetsNominal: Number((endAssetsReal * infFactor).toFixed(2)),
        annualSavingsReal: Number(annualSavingsReal.toFixed(2)),
        annualExpenseReal: Number(annualExpenseReal.toFixed(2)),
        annualPensionReal: Number(annualPensionReal.toFixed(2)),
        annualSideIncomeReal: Number(annualSideIncomeReal.toFixed(2)),
        annualSocialSelfPayReal: Number(annualSocialSelfPayReal.toFixed(2)),
        annualInvestmentGainReal: Number(annualInvestmentGainReal.toFixed(2)),
        netChangeReal: Number(netChangeReal.toFixed(2)),
      });
    }

    assetsReal = endAssetsReal;
  }

  return {
    rows,
    pensionInfo,
    assetsAtRetireReal,
    endAssetsReal: assetsReal,
    depletionAge,
    survives: depletionAge === null,
    postWorkGrowthYears,
    peakAssetsReal,
    peakAssetsAge,
    year1PassiveCoverPct,
  };
}

/** Deterministic fast PRNG (Mulberry32) + Box-Muller Gaussian for reproducible 500-path Monte Carlo */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runRetirementMonteCarlo(
  input: RetirementPlanInput,
  baseYear: number,
  simulations = 500,
  precomputedPensionInfo?: ReturnType<typeof computeStatutoryPension>,
) {
  const years = Math.max(1, input.lifeExpectancy - input.currentAge);
  const sigma = Math.max(0, input.annualVolatilityPct) / 100;
  const seed =
    (input.currentAge * 997 +
      input.retireAge * 389 +
      input.pensionStartAge * 131 +
      Math.round(Number(input.currentAssets) || 0)) >>>
    0;
  const rand = mulberry32(seed || 20261227);

  const perYearValues: Float64Array[] = Array.from({ length: years }, () => new Float64Array(simulations));
  const shocks = new Array<number>(years);
  const outEndAssets = new Array<number>(years);
  let survivedCount = 0;

  for (let s = 0; s < simulations; s++) {
    for (let y = 0; y < years; y++) {
      if (sigma <= 0.0001) {
        shocks[y] = 0;
      } else {
        const u1 = Math.max(1e-7, rand());
        const u2 = rand();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        // Clamp extreme single-year shocks to realistic [-55%, +65%]
        shocks[y] = Math.max(-0.55, Math.min(0.65, z * sigma));
      }
    }
    const sim = simulatePath(input, baseYear, {
      yearlyReturnShocks: shocks,
      precomputedPensionInfo,
      lightweight: true,
      outEndAssets,
    });
    if (sim.survives) survivedCount += 1;
    for (let y = 0; y < years; y++) {
      perYearValues[y][s] = outEndAssets[y];
    }
  }

  const pct = (arr: Float64Array, p: number) => {
    if (arr.length === 0) return 0;
    const idx = Math.max(0, Math.min(arr.length - 1, Math.floor(arr.length * p)));
    return arr[idx];
  };

  const p10: number[] = [];
  const p50: number[] = [];
  const p90: number[] = [];
  for (let y = 0; y < years; y++) {
    const sorted = perYearValues[y].sort();
    p10.push(Number(pct(sorted, 0.1).toFixed(2)));
    p50.push(Number(pct(sorted, 0.5).toFixed(2)));
    p90.push(Number(pct(sorted, 0.9).toFixed(2)));
  }

  return {
    simulations,
    survivalRatePct: Math.round((survivedCount / simulations) * 100),
    p10Series: p10,
    p50Series: p50,
    p90Series: p90,
    p10EndAssetsReal: p10[p10.length - 1] ?? 0,
    p50EndAssetsReal: p50[p50.length - 1] ?? 0,
    p90EndAssetsReal: p90[p90.length - 1] ?? 0,
  };
}

/**
 * Full Retirement Forecast + Post-Work Survival + 4-Lever Reverse-Solver.
 * Supports ANY retirement age (e.g. 30, 35, 45, 60) and ANY statutory pension start age (55..70).
 */
export function evaluateRetirementPlan(
  rawInput: RetirementPlanInput,
  baseYear = new Date().getFullYear(),
): RetirementPlanReport {
  const input = sanitizeInput(rawInput);
  const inf = Math.max(0, Math.min(0.15, (Number(input.inflationPct) || 0) / 100));
  const yearsToRetire = Math.max(0, input.retireAge - input.currentAge);
  const bridgeYears = Math.max(0, input.pensionStartAge - input.retireAge);
  const pensionYears = Math.max(0, input.lifeExpectancy - Math.max(input.retireAge, input.pensionStartAge));
  const totalPostWorkYears = Math.max(1, input.lifeExpectancy - input.retireAge);

  // 1. Baseline deterministic trajectory
  const baseSim = simulatePath(input, baseYear);
  const basePensionInfo = baseSim.pensionInfo;
  const mc = runRetirementMonteCarlo(input, baseYear, 500, basePensionInfo);

  const trajectory: RetirementYearPoint[] = baseSim.rows.map((r, i) => ({
    ...r,
    p10Real: mc.p10Series[i] ?? r.endAssetsReal,
    p50Real: mc.p50Series[i] ?? r.endAssetsReal,
    p90Real: mc.p90Series[i] ?? r.endAssetsReal,
  }));

  // 2. Binary-search EXACT max sustainable monthly payout (today's money) from retireAge..lifeExpectancy
  let loPay = 0;
  let hiPay = Math.max(50_000, baseSim.assetsAtRetireReal / 6 + baseSim.pensionInfo.monthlyToday * 3);
  for (let i = 0; i < 34; i++) {
    const mid = (loPay + hiPay) / 2;
    const probe = simulatePath(input, baseYear, {
      overrideTargetMonthlyToday: mid,
      overrideStartAssetsAtRetireReal: baseSim.assetsAtRetireReal,
      startFromRetireAgeOnly: true,
      precomputedPensionInfo: basePensionInfo,
      lightweight: true,
    });
    if (probe.survives) loPay = mid;
    else hiPay = mid;
  }
  const sustainableMonthlyToday = Math.floor(loPay);

  // 3. Binary-search EXACT required startup assets on retireAge birthday (FIRE Number, today's money)
  let loNeed = 0;
  let hiNeed = Math.max(500_000, Number(input.targetMonthlyPensionToday || '5000') * 12 * totalPostWorkYears * 2);
  for (let i = 0; i < 36; i++) {
    const mid = (loNeed + hiNeed) / 2;
    const probe = simulatePath(input, baseYear, {
      overrideStartAssetsAtRetireReal: mid,
      startFromRetireAgeOnly: true,
      precomputedPensionInfo: basePensionInfo,
      lightweight: true,
    });
    if (probe.survives) hiNeed = mid;
    else loNeed = mid;
  }
  const requiredAssetsAtRetireReal = Math.ceil(hiNeed / 100) * 100;
  const gapAtRetireReal = requiredAssetsAtRetireReal - baseSim.assetsAtRetireReal;
  const isAlreadyOnTrack = baseSim.survives && gapAtRetireReal <= 50;

  // 4. Reverse Lever A: Required Monthly Savings (currentAge -> retireAge)
  const currentMonthlySavings = Math.max(0, Number(D(input.monthlySavings || '0').toFixed(2)));
  let requiredMonthlySavings = currentMonthlySavings;
  if (yearsToRetire > 0 && !isAlreadyOnTrack) {
    let loSave = currentMonthlySavings;
    let hiSave = Math.max(200_000, (requiredAssetsAtRetireReal / (yearsToRetire * 12)) * 2.5);
    for (let i = 0; i < 32; i++) {
      const mid = (loSave + hiSave) / 2;
      const probe = simulatePath(input, baseYear, {
        overrideMonthlySavings: mid,
        precomputedPensionInfo: basePensionInfo,
        lightweight: true,
      });
      if (probe.survives) hiSave = mid;
      else loSave = mid;
    }
    requiredMonthlySavings = Math.ceil(hiSave / 10) * 10;
  } else if (yearsToRetire === 0 && !isAlreadyOnTrack) {
    requiredMonthlySavings = 0;
  }
  const extraMonthlySavingsNeeded = Math.max(0, requiredMonthlySavings - currentMonthlySavings);

  // 5. Reverse Lever B: Earliest Safe Retirement Age (without changing savings or target lifestyle)
  let earliestSafeRetireAge: number | null = null;
  for (let testAge = input.currentAge; testAge <= 75; testAge++) {
    const probe = simulatePath(input, baseYear, {
      overrideRetireAge: testAge,
      lightweight: true,
    });
    if (probe.survives) {
      earliestSafeRetireAge = testAge;
      break;
    }
  }
  const delayYearsNeeded =
    earliestSafeRetireAge !== null ? earliestSafeRetireAge - input.retireAge : null;

  // 6. Reverse Lever C: Barista FIRE — Bridge Side Income during (retireAge..pensionStartAge)
  let bridgeSideIncomeToCloseGapToday: number | null = null;
  let fireReductionBySideIncomeReal = 0;
  const currentBridgeSide = Math.max(0, Number(D(input.bridgeSideIncomeToday || '0').toFixed(2)));
  if (bridgeYears > 0 && !isAlreadyOnTrack) {
    const maxReasonableSide = Math.max(100_000, Number(input.targetMonthlyPensionToday || '5000') * 3);
    const maxCheck = simulatePath(input, baseYear, {
      overrideBridgeSideIncomeToday: maxReasonableSide,
      precomputedPensionInfo: basePensionInfo,
      lightweight: true,
    });
    if (maxCheck.survives) {
      let loSide = currentBridgeSide;
      let hiSide = maxReasonableSide;
      for (let i = 0; i < 30; i++) {
        const mid = (loSide + hiSide) / 2;
        const probe = simulatePath(input, baseYear, {
          overrideBridgeSideIncomeToday: mid,
          precomputedPensionInfo: basePensionInfo,
          lightweight: true,
        });
        if (probe.survives) hiSide = mid;
        else loSide = mid;
      }
      bridgeSideIncomeToCloseGapToday = Math.ceil(hiSide / 50) * 50;

      // Also compute how much less nest egg is required with this Barista side income
      let loNeedSide = 0;
      let hiNeedSide = requiredAssetsAtRetireReal;
      for (let i = 0; i < 30; i++) {
        const mid = (loNeedSide + hiNeedSide) / 2;
        const probe = simulatePath(input, baseYear, {
          overrideBridgeSideIncomeToday: bridgeSideIncomeToCloseGapToday,
          overrideStartAssetsAtRetireReal: mid,
          startFromRetireAgeOnly: true,
          precomputedPensionInfo: basePensionInfo,
          lightweight: true,
        });
        if (probe.survives) hiNeedSide = mid;
        else loNeedSide = mid;
      }
      fireReductionBySideIncomeReal = Math.max(0, requiredAssetsAtRetireReal - hiNeedSide);
    }
  }

  // 7. Reverse Lever D: Required Nominal Annual Return % (shifting pre & post return together)
  let requiredAnnualReturnPct: string | null = null;
  if (!isAlreadyOnTrack) {
    const basePre = Number(input.preRetireReturnPct) || 0;
    const basePost = Number(input.postRetireReturnPct) || 0;
    const maxDelta = 20 - basePre;
    if (maxDelta > 0) {
      const hiCheck = simulatePath(input, baseYear, {
        overridePreReturnPct: basePre + maxDelta,
        overridePostReturnPct: basePost + maxDelta,
        precomputedPensionInfo: basePensionInfo,
        lightweight: true,
      });
      if (hiCheck.survives) {
        let loD = 0;
        let hiD = maxDelta;
        for (let i = 0; i < 28; i++) {
          const mid = (loD + hiD) / 2;
          const probe = simulatePath(input, baseYear, {
            overridePreReturnPct: basePre + mid,
            overridePostReturnPct: basePost + mid,
            precomputedPensionInfo: basePensionInfo,
            lightweight: true,
          });
          if (probe.survives) hiD = mid;
          else loD = mid;
        }
        requiredAnnualReturnPct = (basePre + hiD).toFixed(1);
      }
    }
  } else {
    requiredAnnualReturnPct = Number(input.preRetireReturnPct || '0').toFixed(1);
  }

  // Classify post-work asset fate
  let status: RetirementOutcomeStatus;
  if (!baseSim.survives) {
    status = 'depletes_early';
  } else if (baseSim.endAssetsReal >= baseSim.assetsAtRetireReal * 1.05) {
    status = 'perpetual_growth';
  } else {
    status = 'soft_landing';
  }

  const infToRetire = Math.pow(1 + inf, yearsToRetire);
  const infToEnd = Math.pow(1 + inf, input.lifeExpectancy - input.currentAge);
  const sustainableYearsAfterRetire =
    baseSim.depletionAge !== null
      ? Number(Math.max(0, baseSim.depletionAge - input.retireAge).toFixed(1))
      : totalPostWorkYears;

  const targetNum = Math.max(0, Number(D(input.targetMonthlyPensionToday || '0').toFixed(2)));
  const bridgeBudget = Math.min(targetNum, sustainableMonthlyToday);
  const postPensionBudget = Math.max(sustainableMonthlyToday, baseSim.pensionInfo.monthlyToday);

  return {
    input,
    baseYear,
    yearsToRetire,
    bridgeYears,
    pensionYears,
    totalPostWorkYears,
    pension: {
      totalPaidYearsAtClaim: baseSim.pensionInfo.totalPaidYearsAtClaim,
      meetsMinYears: baseSim.pensionInfo.meetsMinYears,
      selfPaidBridgeYears: baseSim.pensionInfo.selfPaidBridgeYears,
      estimatedMonthlyToday: toMoney2(baseSim.pensionInfo.monthlyToday),
      estimatedMonthlyNominalAtClaim: toMoney2(baseSim.pensionInfo.nominalAtClaim),
      basicPartToday: toMoney2(baseSim.pensionInfo.basicPartToday),
      personalPartToday: toMoney2(baseSim.pensionInfo.personalPartToday),
      divisorMonths: baseSim.pensionInfo.divisorMonths,
    },
    atRetire: {
      assetsAtRetireReal: toMoney2(baseSim.assetsAtRetireReal),
      assetsAtRetireNominal: toMoney2(baseSim.assetsAtRetireReal * infToRetire),
      sustainableMonthlyToday: toMoney2(sustainableMonthlyToday),
      sustainableMonthlyNominalAtRetire: toMoney2(sustainableMonthlyToday * infToRetire),
      bridgeMonthlyBudgetToday: toMoney2(bridgeBudget),
      postPensionMonthlyBudgetToday: toMoney2(postPensionBudget),
      targetMonthlyNominalAtRetire: toMoney2(targetNum * infToRetire),
    },
    survival: {
      status,
      survivesToLifeExpectancy: baseSim.survives,
      depletionAge: baseSim.depletionAge,
      sustainableYearsAfterRetire,
      postWorkGrowthYears: baseSim.postWorkGrowthYears,
      endAssetsReal: toMoney2(baseSim.endAssetsReal),
      endAssetsNominal: toMoney2(baseSim.endAssetsReal * infToEnd),
      peakAssetsReal: toMoney2(baseSim.peakAssetsReal),
      peakAssetsAge: baseSim.peakAssetsAge,
      year1PassiveCoverPct: baseSim.year1PassiveCoverPct,
      monteCarlo: {
        simulations: mc.simulations,
        survivalRatePct: mc.survivalRatePct,
        p10EndAssetsReal: toMoney2(mc.p10EndAssetsReal),
        p50EndAssetsReal: toMoney2(mc.p50EndAssetsReal),
        p90EndAssetsReal: toMoney2(mc.p90EndAssetsReal),
      },
    },
    reversePlan: {
      requiredAssetsAtRetireReal: toMoney2(requiredAssetsAtRetireReal),
      gapAtRetireReal: toMoney2(gapAtRetireReal),
      isAlreadyOnTrack,
      requiredMonthlySavings: toMoney2(requiredMonthlySavings),
      extraMonthlySavingsNeeded: toMoney2(extraMonthlySavingsNeeded),
      earliestSafeRetireAge,
      delayYearsNeeded,
      bridgeSideIncomeToCloseGapToday:
        bridgeSideIncomeToCloseGapToday !== null
          ? toMoney2(bridgeSideIncomeToCloseGapToday)
          : null,
      fireReductionBySideIncomeReal: toMoney2(fireReductionBySideIncomeReal),
      requiredAnnualReturnPct,
      currentTrajectoryMonthlyToday: toMoney2(sustainableMonthlyToday),
    },
    trajectory,
  };
}
