import { D, Decimal, toChartNumber, toMoney2 } from './decimal.js';
import {
  addMonths,
  calculateCashflow,
  computeFinancingMonthlyPayment,
  diffDays,
  formatIsoDate,
  getEffectiveRecurringAmount,
  makeMonthDate,
} from './engine.js';
import { runMonteCarloAndStressTest } from './decisions.js';
import type {
  Entry,
  FinancingPayload,
  IncomePayload,
  InvestmentPayload,
  Ledger,
  LiabilityPayload,
  OneoffPayload,
  PrePeriod,
  RecurringPayload,
  ReservePayload,
} from './types.js';

export type FateCardKind = 'reef' | 'leap' | 'runway' | 'freedom';

export type FateArchetypeId =
  | 'tightrope'
  | 'bleeding'
  | 'phoenix'
  | 'snowball'
  | 'fortress';

export type MilestoneTierKey =
  | '10w'
  | '30w'
  | '50w'
  | '100w'
  | '300w'
  | '500w'
  | '1000w'
  | 'custom';

export interface MilestoneTierOption {
  key: Exclude<MilestoneTierKey, 'custom'>;
  amount: number;
  zhLabel: string;
}

export const MILESTONE_TIERS: MilestoneTierOption[] = [
  { key: '10w', amount: 100_000, zhLabel: '10 万' },
  { key: '30w', amount: 300_000, zhLabel: '30 万' },
  { key: '50w', amount: 500_000, zhLabel: '50 万' },
  { key: '100w', amount: 1_000_000, zhLabel: '100 万' },
  { key: '300w', amount: 3_000_000, zhLabel: '300 万' },
  { key: '500w', amount: 5_000_000, zhLabel: '500 万' },
  { key: '1000w', amount: 10_000_000, zhLabel: '1000 万' },
];

export interface QuizAnswers {
  currentCash: string;
  monthlyIncome: string;
  monthlyExpense: string;
  debtMonthly: string;
  debtMonthsLeft: number; // 0 = no debt
  goalMode: 'baseline' | 'invest' | 'big_spend';
  investMonthly?: string;
  investAprPct?: string;
  bigSpendAmount?: string;
  bigSpendMonthsLater?: number;
  targetNetWorth?: string;
}

export interface QuizLedgerBundle {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
}

export interface FateCurvePoint {
  periodIndex: number;
  monthKey: string;
  label: string;
  balance: number;
  netWorth: number;
  reserve: number;
}

export interface FateCardReport {
  generatedAt: string;
  baseDate: string;
  horizonMonths: number;
  primaryCard: FateCardKind;
  archetypeId: FateArchetypeId;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  healthScore: number;

  reef: {
    willGoNegative: boolean;
    willBreachReserve: boolean;
    firstNegativeDate: string | null;
    daysUntilNegative: number | null;
    firstReserveBreachDate: string | null;
    daysUntilReserveBreach: number | null;
    minBalance: string;
    minBalanceDate: string;
    reserveAmount: string;
    monthlyFixToSurvive: string;
    lumpSumBufferToSurvive: string;
  };

  leap: {
    currentNetWorth: string;
    targetNetWorth: string;
    targetTierKey: MilestoneTierKey;
    reachedWithinHorizon: boolean;
    reachable: boolean;
    leapDate: string | null;
    monthsUntilLeap: number | null;
    daysUntilLeap: number | null;
    projected5YNetWorth: string;
    projectedEndNetWorth: string;
    projectedEndBalance: string;
    projectedEndInvestment: string;
    passiveCrossoverMonth: number | null;
    steadyMonthlySurplus: string;
  };

  runway: {
    runwayDays: number;
    runwayDaysLean: number;
    runwayMonths: string;
    liquidCash: string;
    monthlyBurn: string;
  };

  freedom: {
    hasDebt: boolean;
    freedomDate: string | null;
    daysUntilFreedom: number | null;
    monthsUntilFreedom: number | null;
    monthlyReleased: string;
    freeCashflowBoostPct: number;
  };

  curvePoints: FateCurvePoint[];
}

/** Pick the next aspirational asset leap tier strictly above current net worth. */
export function recommendNextMilestone(currentNetWorth: number | string | Decimal): {
  amount: number;
  tierKey: MilestoneTierKey;
} {
  const cur = Math.max(0, Number(D(currentNetWorth).toFixed(2)));
  const floor = Math.max(100_000, cur * 1.35);
  for (const tier of MILESTONE_TIERS) {
    if (tier.amount >= floor) {
      return { amount: tier.amount, tierKey: tier.key };
    }
  }
  const rounded = Math.ceil((cur * 1.5) / 1_000_000) * 1_000_000;
  return { amount: Math.max(20_000_000, rounded), tierKey: 'custom' };
}

function resolveTierKey(amount: number): MilestoneTierKey {
  const found = MILESTONE_TIERS.find((t) => Math.abs(t.amount - amount) < 1);
  return found ? found.key : 'custom';
}

function nextPaydaySchedule(baseDate: Date, paydayDay: number) {
  const y = baseDate.getFullYear();
  const m = baseDate.getMonth() + 1;
  const d = baseDate.getDate();
  const startDate = formatIsoDate(y, m, d);
  const currMonth = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
  const firstMonth = d < paydayDay ? currMonth : addMonths(currMonth, 1);
  const preEndDate = `${firstMonth}-${String(paydayDay).padStart(2, '0')}`;
  const preDays = Math.max(0, diffDays(startDate, preEndDate));
  return { startDate, preEndDate, firstMonth, preDays };
}

/**
 * Converts 5-step viral Quiz answers into a 100% real, valid Yuliu Ledger + PrePeriod + Entries.
 * Works both for instant fate simulation AND one-click import into the full workspace!
 */
export function buildLedgerFromQuiz(
  answers: QuizAnswers,
  options?: {
    ledgerId?: string;
    userId?: string;
    baseDate?: Date;
    ledgerName?: string;
    horizonMonths?: number;
  },
): QuizLedgerBundle {
  const baseDate = options?.baseDate ?? new Date();
  const now = baseDate.toISOString();
  const ledgerId = options?.ledgerId ?? `quiz-ledger-${Date.now().toString(36)}`;
  const userId = options?.userId ?? 'local-user';
  const paydayDay = 10;
  const horizonMonths = Math.max(12, Math.min(240, options?.horizonMonths ?? 60));
  const { startDate, preEndDate, firstMonth, preDays } = nextPaydaySchedule(baseDate, paydayDay);

  const cash = Decimal.max(0, D(answers.currentCash || '0'));
  const income = Decimal.max(0, D(answers.monthlyIncome || '0'));
  const expense = Decimal.max(0, D(answers.monthlyExpense || '0'));
  const debtMonthly = Decimal.max(0, D(answers.debtMonthly || '0'));
  const debtMonthsLeft = Math.max(0, Math.min(360, Math.round(answers.debtMonthsLeft || 0)));

  // Pre-period living spend proportional to days before first paycheck
  const preSpend =
    preDays > 0 && expense.gt(0)
      ? expense.mul(preDays).div(30).toDecimalPlaces(2)
      : new Decimal(0);

  // Sensible safety reserve: 1x monthly rigid expense (capped softly if starting cash is tiny)
  const reserveTarget = expense.gt(0)
    ? expense.toDecimalPlaces(2)
    : Decimal.max(new Decimal(3000), cash.mul('0.2').toDecimalPlaces(2));

  const ledger: Ledger = {
    id: ledgerId,
    userId,
    name: options?.ledgerName ?? '我的命运签账本',
    description: '由 30 秒财务命运签快速生成，可随时增删改每一笔收支',
    startDate,
    startingCash: toMoney2(cash),
    paydayDay,
    horizonMonths,
    cashAdvanceConfig: {
      enabled: false,
      dailyRate: '0.0005',
      interestDays: 30,
      repayDelayMonths: 2,
      repayDay: paydayDay,
      interestAppliesToWholeCardWhenCashAdvanced: false,
      applyMonths: [],
      sourceLabel: '信用卡应急周转',
    },
    createdAt: now,
    updatedAt: now,
  };

  const prePeriod: PrePeriod = {
    id: `${ledgerId}-pre`,
    ledgerId,
    startDate,
    endDate: preEndDate,
    actualSpent: toMoney2(preSpend),
    confirmedStatus: 'confirmed',
    sensitivityValues: ['0', toMoney2(preSpend), toMoney2(preSpend.mul('1.5'))],
    notes: '起算日至首个发薪日过渡期',
    updatedAt: now,
  };

  const entries: Entry[] = [];
  let idx = 1;
  const pushEntry = (
    code: string,
    kind: Entry['kind'],
    name: string,
    payload: Entry['payload'],
    notes = '',
  ) => {
    entries.push({
      id: `${ledgerId}-q-${idx}`,
      ledgerId,
      code,
      kind,
      name,
      source: '快测问卷',
      isActive: true,
      confirmedStatus: 'confirmed',
      probability: 100,
      altAmount: null,
      effectiveDate: startDate,
      endDate: null,
      notes,
      sortOrder: idx * 10,
      payload,
      createdAt: now,
      updatedAt: now,
    });
    idx += 1;
  };

  // 1. Monthly Income
  if (income.gt(0)) {
    const incPayload: IncomePayload = {
      subKind: 'salary',
      amount: toMoney2(income),
      frequency: 'monthly',
      dayOfMonth: paydayDay,
      monthlyOverrides: {},
    };
    pushEntry('quiz_income', 'income', '每月稳定收入', incPayload);
  }

  // 2. Monthly Fixed Living + Rent Expense
  if (expense.gt(0)) {
    const recPayload: RecurringPayload = {
      subKind: 'living',
      amount: toMoney2(expense),
      frequency: 'monthly',
      dayOfMonth: paydayDay,
      lowTierAmount: toMoney2(expense),
      highTierAmount: toMoney2(expense.mul('1.2')),
      tierMode: 'low',
      adjustWithInflation: false,
    };
    pushEntry('quiz_expense', 'recurring', '房租与生活固定开支', recPayload);
  }

  // 3. Active Installment / Debt
  if (debtMonthly.gt(0) && debtMonthsLeft > 0) {
    const liabPayload: LiabilityPayload = {
      monthly: toMoney2(debtMonthly),
      remainingPeriods: debtMonthsLeft,
      startMonth: firstMonth,
      dayOfMonth: Math.min(28, paydayDay + 5),
      institution: '分期 / 贷款',
    };
    pushEntry('quiz_debt', 'liability', '分期 / 贷款月供', liabPayload);
  }

  // 4. Goal Mode Specific Entry (Invest OR Big Spend)
  if (answers.goalMode === 'invest') {
    const invAmt = Decimal.max(0, D(answers.investMonthly || '0'));
    const apr = Decimal.max(0, D(answers.investAprPct || '7'));
    if (invAmt.gt(0)) {
      const target = answers.targetNetWorth
        ? Decimal.max(0, D(answers.targetNetWorth))
        : new Decimal(recommendNextMilestone(cash).amount);
      const invPayload: InvestmentPayload = {
        amount: toMoney2(invAmt),
        frequency: 'monthly',
        dayOfMonth: Math.min(28, paydayDay + 2),
        returnRate: apr.toFixed(2),
        returnRatePeriod: 'annual',
        initialPrincipal: '0',
        targetAmount: toMoney2(target),
        pauseWhenBelowReserve: true,
      };
      pushEntry('quiz_invest', 'investment', '每月复利定投', invPayload);
    }
  } else if (answers.goalMode === 'big_spend') {
    const bigAmt = Decimal.max(0, D(answers.bigSpendAmount || '0'));
    const monthsLater = Math.max(1, Math.min(48, Math.round(answers.bigSpendMonthsLater ?? 6)));
    if (bigAmt.gt(0)) {
      const spendMonth = addMonths(firstMonth, monthsLater - 1);
      const oneoffPayload: OneoffPayload = {
        subKind: 'other',
        amount: toMoney2(bigAmt),
        date: makeMonthDate(spendMonth, 15),
        canUseCreditCard: false,
        useCreditCard: false,
        creditCardRepayMonth: null,
        refundable: false,
      };
      pushEntry('quiz_big_spend', 'oneoff', '计划大额支出', oneoffPayload);
    }
  }

  // 5. Safety Reserve
  const resPayload: ReservePayload = {
    amount: toMoney2(reserveTarget),
    checkFrom: preEndDate,
  };
  pushEntry('quiz_reserve', 'reserve', '安全备用金', resPayload);

  return { ledger, prePeriod, entries };
}

/**
 * Evaluates a full Fate Card Report from ANY Ledger + PrePeriod + Entries
 * (works identically for the 5-step Quiz AND for existing users' detailed ledgers!).
 */
export function evaluateFateCard(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  options?: {
    targetNetWorth?: string;
    /** Extend horizon up to this many months to search for long-term asset leaps */
    analysisHorizonMonths?: number;
  },
): FateCardReport {
  const analysisHorizon = Math.max(
    ledger.horizonMonths,
    Math.min(120, options?.analysisHorizonMonths ?? 120),
  );
  const extendedLedger: Ledger = {
    ...ledger,
    horizonMonths: analysisHorizon,
  };

  const calc = calculateCashflow(extendedLedger, prePeriod, entries);
  const stress = runMonteCarloAndStressTest(ledger, prePeriod, entries, {
    simulations: 150,
    annualVolatilityPct: 14,
  });

  // 1. Reef / Bankruptcy Countdown
  const reserveEntry = entries.find((e) => e.isActive && e.kind === 'reserve');
  const reservePayload = reserveEntry ? (reserveEntry.payload as ReservePayload) : null;
  const reserveAmt = reservePayload ? Decimal.max(0, D(reservePayload.amount)) : new Decimal(0);
  const reserveCheckFrom = reservePayload?.checkFrom ?? prePeriod.endDate;

  let firstNegativeDate: string | null = null;
  let firstReserveBreachDate: string | null = null;
  let minBalance = D(ledger.startingCash);
  let minBalanceDate = ledger.startDate;

  for (const ev of calc.events) {
    const bal = D(ev.balanceAfter);
    if (bal.lt(minBalance)) {
      minBalance = bal;
      minBalanceDate = ev.date;
    }
    if (!firstNegativeDate && bal.lt(0)) {
      firstNegativeDate = ev.date;
    }
    if (!firstReserveBreachDate && reserveAmt.gt(0) && ev.date >= reserveCheckFrom && bal.lt(reserveAmt)) {
      firstReserveBreachDate = ev.date;
    }
  }
  for (const mv of calc.monthlyViews) {
    const low = D(mv.minIntradayBalance);
    if (low.lt(minBalance)) {
      minBalance = low;
      minBalanceDate = mv.minIntradayDate ?? mv.endDate;
    }
  }

  const daysUntilNegative = firstNegativeDate
    ? Math.max(0, diffDays(ledger.startDate, firstNegativeDate))
    : null;
  const daysUntilReserveBreach = firstReserveBreachDate
    ? Math.max(0, diffDays(ledger.startDate, firstReserveBreachDate))
    : null;

  let monthlyFixToSurvive = new Decimal(0);
  let lumpSumBufferToSurvive = new Decimal(0);
  if (minBalance.lt(0)) {
    const deficit = minBalance.abs();
    lumpSumBufferToSurvive = deficit.div(100).ceil().mul(100);
    const monthsToBottom = Math.max(1, Math.ceil(Math.max(1, diffDays(ledger.startDate, minBalanceDate)) / 30));
    monthlyFixToSurvive = deficit.div(monthsToBottom).div(10).ceil().mul(10);
  }

  // 2. Debt Freedom Countdown
  let latestDebtDate: string | null = null;
  let totalMonthlyDebt = new Decimal(0);
  let hasDebt = false;

  for (const e of entries) {
    if (!e.isActive) continue;
    if (e.kind === 'liability') {
      const p = e.payload as LiabilityPayload;
      const periods = Math.max(0, Math.round(p.remainingPeriods || 0));
      const monthly = Decimal.max(0, D(p.monthly || '0'));
      if (periods > 0 && monthly.gt(0)) {
        hasDebt = true;
        totalMonthlyDebt = totalMonthlyDebt.plus(monthly);
        const lastMonth = addMonths(p.startMonth, periods - 1);
        const endDate = makeMonthDate(lastMonth, p.dayOfMonth ?? ledger.paydayDay);
        if (!latestDebtDate || endDate > latestDebtDate) {
          latestDebtDate = endDate;
        }
      }
    } else if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      const periods = Math.max(0, Math.round(p.periods || 0));
      const pmt = computeFinancingMonthlyPayment(p);
      if (periods > 0 && pmt.gt(0)) {
        hasDebt = true;
        totalMonthlyDebt = totalMonthlyDebt.plus(pmt);
        const endMonth = p.plannedSettlementMonth || addMonths(p.firstPaymentMonth, periods - 1);
        const endDate = makeMonthDate(endMonth, p.paymentDayOfMonth ?? ledger.paydayDay);
        if (!latestDebtDate || endDate > latestDebtDate) {
          latestDebtDate = endDate;
        }
      }
    }
  }

  const daysUntilFreedom = latestDebtDate
    ? Math.max(0, diffDays(ledger.startDate, latestDebtDate))
    : null;
  const monthsUntilFreedom = daysUntilFreedom !== null ? Math.max(1, Math.ceil(daysUntilFreedom / 30.4)) : null;

  // Estimate monthly income & fixed expense for surplus & boost %
  let approxMonthlyIncome = new Decimal(0);
  let approxMonthlyLiving = new Decimal(0);
  for (const e of entries) {
    if (!e.isActive) continue;
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      if (p.frequency === 'monthly') approxMonthlyIncome = approxMonthlyIncome.plus(D(p.amount));
      else if (p.frequency === 'quarterly') approxMonthlyIncome = approxMonthlyIncome.plus(D(p.amount).div(3));
      else if (p.frequency === 'yearly') approxMonthlyIncome = approxMonthlyIncome.plus(D(p.amount).div(12));
    } else if (e.kind === 'recurring') {
      const p = e.payload as RecurringPayload;
      const eff = getEffectiveRecurringAmount(p);
      if (p.frequency === 'monthly') approxMonthlyLiving = approxMonthlyLiving.plus(eff);
      else if (p.frequency === 'quarterly') approxMonthlyLiving = approxMonthlyLiving.plus(eff.div(3));
      else if (p.frequency === 'yearly') approxMonthlyLiving = approxMonthlyLiving.plus(eff.div(12));
    }
  }

  let freeCashflowBoostPct = 0;
  if (hasDebt && totalMonthlyDebt.gt(0)) {
    const preFree = approxMonthlyIncome.minus(approxMonthlyLiving).minus(totalMonthlyDebt);
    if (preFree.gt(100)) {
      freeCashflowBoostPct = Math.min(999, Math.round(totalMonthlyDebt.div(preFree).mul(100).toNumber()));
    } else if (approxMonthlyIncome.gt(0)) {
      freeCashflowBoostPct = Math.min(100, Math.round(totalMonthlyDebt.div(approxMonthlyIncome).mul(100).toNumber()));
    }
  }

  // 3. Asset Leap / Milestone Countdown
  const initialInv = entries
    .filter((e) => e.isActive && e.kind === 'investment')
    .reduce((acc, e) => acc.plus(D((e.payload as InvestmentPayload).initialPrincipal || '0')), new Decimal(0));
  const currentNetWorth = D(ledger.startingCash).plus(initialInv);

  let targetNum: number;
  let targetTierKey: MilestoneTierKey;
  if (options?.targetNetWorth && D(options.targetNetWorth).gt(currentNetWorth)) {
    targetNum = Number(D(options.targetNetWorth).toFixed(2));
    targetTierKey = resolveTierKey(targetNum);
  } else {
    const rec = recommendNextMilestone(currentNetWorth);
    targetNum = rec.amount;
    targetTierKey = rec.tierKey;
  }
  const targetDec = new Decimal(targetNum);

  let leapDate: string | null = null;
  let monthsUntilLeap: number | null = null;
  let daysUntilLeap: number | null = null;
  let reachedWithinHorizon = false;
  let passiveCrossoverMonth: number | null = null;
  let prevInvGain = new Decimal(0);

  for (const mv of calc.monthlyViews) {
    if (mv.periodIndex === 0) continue;
    const nw = D(mv.endingNetWorth ?? mv.closingBalance);
    if (!reachedWithinHorizon && nw.gte(targetDec)) {
      reachedWithinHorizon = true;
      leapDate = mv.endDate;
      monthsUntilLeap = mv.periodIndex;
      daysUntilLeap = Math.max(1, diffDays(ledger.startDate, mv.endDate));
    }
    const gain = D(mv.endingInvestmentGain ?? '0');
    const monthlyGain = gain.minus(prevInvGain);
    prevInvGain = gain;
    if (
      passiveCrossoverMonth === null &&
      approxMonthlyLiving.gt(0) &&
      monthlyGain.gte(approxMonthlyLiving)
    ) {
      passiveCrossoverMonth = mv.periodIndex;
    }
  }

  const lastMv = calc.monthlyViews[calc.monthlyViews.length - 1];
  const mv5y =
    calc.monthlyViews[Math.min(60, calc.monthlyViews.length - 1)] ?? lastMv;
  const projectedEndNetWorth = D(lastMv?.endingNetWorth ?? lastMv?.closingBalance ?? ledger.startingCash);
  const projected5YNetWorth = D(mv5y?.endingNetWorth ?? mv5y?.closingBalance ?? ledger.startingCash);
  const projectedEndBalance = D(lastMv?.closingBalance ?? ledger.startingCash);
  const projectedEndInvestment = D(lastMv?.endingInvestmentBalance ?? '0');

  // Steady-state monthly net surplus over last 6 simulated periods
  const tailViews = calc.monthlyViews.slice(-6).filter((m) => m.periodIndex > 0);
  let steadyMonthlySurplus = new Decimal(0);
  if (tailViews.length >= 2) {
    const firstNw = D(tailViews[0].endingNetWorth ?? tailViews[0].closingBalance);
    const lastNw = D(tailViews[tailViews.length - 1].endingNetWorth ?? tailViews[tailViews.length - 1].closingBalance);
    steadyMonthlySurplus = lastNw.minus(firstNw).div(tailViews.length - 1);
  } else {
    steadyMonthlySurplus = approxMonthlyIncome.minus(approxMonthlyLiving);
  }

  // If not reached within 120 months, estimate extrapolated timeline if net worth is strictly growing
  let reachable = reachedWithinHorizon;
  if (!reachedWithinHorizon && steadyMonthlySurplus.gt(50) && projectedEndNetWorth.lt(targetDec)) {
    const remaining = targetDec.minus(projectedEndNetWorth);
    const extraMonths = Math.ceil(remaining.div(steadyMonthlySurplus).toNumber());
    if (extraMonths > 0 && extraMonths <= 480) {
      reachable = true;
      monthsUntilLeap = analysisHorizon + extraMonths;
      const endMonthKey = lastMv?.monthKey ?? ledger.startDate.slice(0, 7);
      leapDate = makeMonthDate(addMonths(endMonthKey, extraMonths), ledger.paydayDay);
      daysUntilLeap = Math.max(1, diffDays(ledger.startDate, leapDate));
    }
  }

  // 4. Quit-Job / Sabbatical Runway (pauses voluntary DCA, covers living expenses + mandatory debt!)
  const monthlyBurn = approxMonthlyLiving.plus(totalMonthlyDebt);
  const leanBurn = approxMonthlyLiving.mul('0.75').plus(totalMonthlyDebt);
  const liquidStart = Decimal.max(0, D(ledger.startingCash));
  const runwayDays = monthlyBurn.gt(0)
    ? Math.min(3650, Math.max(0, Math.round(liquidStart.div(monthlyBurn).mul(30).toNumber())))
    : 999;
  const runwayDaysLean = leanBurn.gt(0)
    ? Math.min(
        3650,
        Math.max(runwayDays, Math.round(liquidStart.div(leanBurn).mul(30).toNumber())),
      )
    : Math.max(runwayDays, 999);
  const runwayMonthsNum = Number((runwayDays / 30).toFixed(1));

  // 5. Species Archetype & Primary Card Auto-Selection
  const willGoNegative = firstNegativeDate !== null;
  const willBreachReserve = firstReserveBreachDate !== null;

  let archetypeId: FateArchetypeId;
  if (willGoNegative && daysUntilNegative !== null && daysUntilNegative <= 365) {
    archetypeId = 'tightrope';
  } else if (willGoNegative || steadyMonthlySurplus.lt(0)) {
    archetypeId = 'bleeding';
  } else if (hasDebt && daysUntilFreedom !== null && daysUntilFreedom <= 730 && (willBreachReserve || totalMonthlyDebt.gte(approxMonthlyIncome.mul('0.2')))) {
    archetypeId = 'phoenix';
  } else if (runwayDays >= 180 && !willBreachReserve && (stress.grade === 'S' || stress.grade === 'A')) {
    archetypeId = 'fortress';
  } else {
    archetypeId = 'snowball';
  }

  let primaryCard: FateCardKind;
  if (willGoNegative && daysUntilNegative !== null && daysUntilNegative <= 730) {
    primaryCard = 'reef';
  } else if (hasDebt && daysUntilFreedom !== null && daysUntilFreedom <= 730 && freeCashflowBoostPct >= 20) {
    primaryCard = 'freedom';
  } else if (reachable && monthsUntilLeap !== null && monthsUntilLeap <= 180) {
    primaryCard = 'leap';
  } else {
    primaryCard = 'runway';
  }

  // Sample up to 36 smooth curve points (across 60 months or full horizon)
  const displayViews = calc.monthlyViews.slice(0, Math.min(calc.monthlyViews.length, 61));
  const step = Math.max(1, Math.floor(displayViews.length / 32));
  const curvePoints: FateCurvePoint[] = [];
  for (let i = 0; i < displayViews.length; i += step) {
    const mv = displayViews[i];
    curvePoints.push({
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      label: mv.label,
      balance: toChartNumber(mv.closingBalance),
      netWorth: toChartNumber(mv.endingNetWorth ?? mv.closingBalance),
      reserve: toChartNumber(reserveAmt),
    });
  }
  const lastDisplay = displayViews[displayViews.length - 1];
  if (lastDisplay && curvePoints[curvePoints.length - 1]?.periodIndex !== lastDisplay.periodIndex) {
    curvePoints.push({
      periodIndex: lastDisplay.periodIndex,
      monthKey: lastDisplay.monthKey,
      label: lastDisplay.label,
      balance: toChartNumber(lastDisplay.closingBalance),
      netWorth: toChartNumber(lastDisplay.endingNetWorth ?? lastDisplay.closingBalance),
      reserve: toChartNumber(reserveAmt),
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    baseDate: ledger.startDate,
    horizonMonths: analysisHorizon,
    primaryCard,
    archetypeId,
    grade: stress.grade,
    healthScore: stress.score,
    reef: {
      willGoNegative,
      willBreachReserve,
      firstNegativeDate,
      daysUntilNegative,
      firstReserveBreachDate,
      daysUntilReserveBreach,
      minBalance: toMoney2(minBalance),
      minBalanceDate,
      reserveAmount: toMoney2(reserveAmt),
      monthlyFixToSurvive: toMoney2(monthlyFixToSurvive),
      lumpSumBufferToSurvive: toMoney2(lumpSumBufferToSurvive),
    },
    leap: {
      currentNetWorth: toMoney2(currentNetWorth),
      targetNetWorth: toMoney2(targetDec),
      targetTierKey,
      reachedWithinHorizon,
      reachable,
      leapDate,
      monthsUntilLeap,
      daysUntilLeap,
      projected5YNetWorth: toMoney2(projected5YNetWorth),
      projectedEndNetWorth: toMoney2(projectedEndNetWorth),
      projectedEndBalance: toMoney2(projectedEndBalance),
      projectedEndInvestment: toMoney2(projectedEndInvestment),
      passiveCrossoverMonth,
      steadyMonthlySurplus: toMoney2(steadyMonthlySurplus),
    },
    runway: {
      runwayDays,
      runwayDaysLean,
      runwayMonths: runwayMonthsNum.toFixed(1),
      liquidCash: toMoney2(D(ledger.startingCash)),
      monthlyBurn: toMoney2(monthlyBurn),
    },
    freedom: {
      hasDebt,
      freedomDate: latestDebtDate,
      daysUntilFreedom,
      monthsUntilFreedom,
      monthlyReleased: toMoney2(totalMonthlyDebt),
      freeCashflowBoostPct,
    },
    curvePoints,
  };
}
