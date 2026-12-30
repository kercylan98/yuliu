export type ConfirmedStatus = 'confirmed' | 'assumed';

export type EntryBranchMode = 'certain' | 'choice' | 'probability';

export type EntryKind =
  | 'income'
  | 'liability'
  | 'recurring'
  | 'oneoff'
  | 'financing'
  | 'investment'
  | 'reserve';

export type FlowType =
  | 'own_inflow'
  | 'financing_inflow'
  | 'outflow'
  | 'repayment';

export interface CashAdvanceConfig {
  enabled: boolean;
  /** Daily interest rate, e.g. '0.0005' (万分之五) */
  dailyRate: string;
  /** Billing interest days, e.g. 30 */
  interestDays: number;
  /** Delay in months before repayment (e.g. 2 => Month 1 repaid in Month 3) */
  repayDelayMonths: number;
  /** Day of month for repayment (e.g. 5) */
  repayDay: number;
  /** Whether interest applies to total same-month credit card occupation when cash advance > 0 */
  interestAppliesToWholeCardWhenCashAdvanced: boolean;
  /** Period indices (1-based) eligible for auto cash advance cover; empty means all months */
  applyMonths: number[];
  /** Label shown in events */
  sourceLabel: string;
}

export interface UnexpectedBufferConfig {
  enabled: boolean;
  /** 'fixed' adds a fixed monthly reserve; 'pct_living' adds a percentage of active living/non-rent recurring spend */
  mode: 'fixed' | 'pct_living';
  /** Fixed monthly amount when mode === 'fixed' (e.g. '300') */
  fixedAmount: string;
  /** Percentage of living spend when mode === 'pct_living' (e.g. '15' for +15%) */
  pctOfLiving: string;
  /** Day of month to charge the buffer (default 28) */
  dayOfMonth?: number;
}

export interface HousingFundBufferConfig {
  enabled: boolean;
  /** Currently withdrawable balance in housing fund account */
  withdrawableBalance: string;
  /** Optional monthly new accrual (employee + employer) */
  monthlyAccrual: string;
  /** Withdrawal cadence: 'once' (lump sum), 'quarterly', or 'monthly' (e.g. rent withdrawal) */
  cadence: 'once' | 'quarterly' | 'monthly';
  /** Optional cap per withdrawal; null/empty means withdraw full available balance */
  maxPerWithdrawal?: string | null;
  /** Earliest date cash can land (YYYY-MM-DD) */
  earliestDate?: string | null;
  /** When true, monthly accrual & cadence withdrawals automatically flow into the live cashflow engine */
  autoWithdrawToCash?: boolean;
}

export interface LiquidAssetBufferItem {
  id: string;
  name: string;
  /** Gross asset value */
  amount: string;
  /** Realizable percentage (1–100, e.g. 100 for cash deposit, 90 for 10% haircut) */
  haircutPct: number;
  /** Earliest date cash can arrive (YYYY-MM-DD) */
  availableDate?: string | null;
  /** Optional term-deposit maturity date (YYYY-MM-DD); locked until maturity, counts in total wealth */
  maturityDate?: string | null;
  /** When true and maturityDate is set, unlocks into spendable cash as an inflow on maturityDate */
  autoReleaseToCash?: boolean;
  enabled: boolean;
}

export type FinancingQuoteMode = 'apr' | 'monthly_per_10k' | 'monthly_fee_pct';

export interface RealFinancingOffer {
  id: string;
  name: string;
  enabled: boolean;
  /** Real approved / planned principal */
  principal: string;
  /** Repayment periods in months (3..60) */
  periods: number;
  /** How lender quoted the cost */
  quoteMode: FinancingQuoteMode;
  /** Annual interest rate % when quoteMode === 'apr' */
  aprPct: string;
  /** Monthly payment per 10,000 yuan borrowed when quoteMode === 'monthly_per_10k' */
  monthlyPer10k: string;
  /** Flat monthly fee % on original principal when quoteMode === 'monthly_fee_pct' */
  monthlyFeePct: string;
  /** Repayment structure */
  repaymentMethod: 'equal_installment' | 'equal_principal' | 'interest_only';
  /** Drawdown date YYYY-MM-DD */
  drawdownDate: string;
  /** First repayment month YYYY-MM */
  firstPaymentMonth: string;
  /** Repayment day of month */
  paymentDayOfMonth: number;
  /** Whether early payoff is permitted */
  allowEarlySettlement: boolean;
  /** Early settlement penalty % of remaining principal (e.g. '0' or '1') */
  earlyPenaltyPct: string;
}

export type KillLineMode = 'auto_survival' | 'auto_full_rigid' | 'zero' | 'custom';

export interface LiquidityPoolConfig {
  /** How the personal Kill-Line is computed (defaults to 'zero' = hard cashflow break after all monthly bills are deducted; 'auto_survival' / 'auto_full_rigid' are opt-in no-income stress modes) */
  killLineMode?: KillLineMode;
  /** Custom hard cash kill-line floor when killLineMode === 'custom' */
  customKillLineFloor?: string;
  /** Housing fund buffer details (defaults empty/disabled) */
  housingFund?: HousingFundBufferConfig;
  /** Other liquid assets (time deposits, refundable deposits, idle assets) */
  liquidAssets?: LiquidAssetBufferItem[];
  /** Whether to test pausing active DCA investments during tight months */
  pauseDcaDuringShortfall?: boolean;
  /** User-entered real financing offers (1–2 channels) for Stage B analysis */
  realOffers?: RealFinancingOffer[];
}

export interface RetirementProfileConfig {
  currentAge?: number;
  retireAge?: number;
  pensionStartAge?: number;
  lifeExpectancy?: number;
  postRetireReturnPct?: string;
  inflationPct?: string;
  pensionMode?: 'cn_formula' | 'direct';
  directMonthlyPensionToday?: string;
  cnLocalAvgWage?: string;
  cnContribIndex?: string;
  cnPaidYearsNow?: number;
  cnMinContribYears?: number;
  cnPersonalAccountNow?: string;
  cnMonthlyPersonalContrib?: string;
  cnSelfPayBridgeToMinYears?: boolean;
  cnBridgeSelfPayMonthlyToday?: string;
  bridgeSideIncomeToday?: string;
  healthcareStepUp?: boolean;
  earlyBearShock?: boolean;
  annualVolatilityPct?: number;
  overrideTargetMonthlyToday?: string | null;
  overrideMonthlySavings?: string | null;
  overrideCurrentAssets?: string | null;
  overridePreRetireReturnPct?: string | null;
}

export type DailyExpenseCategory =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'medical'
  | 'other';

export type DailyExpensePayMethod = 'cash' | 'credit_card';

export interface DailyExpenseItem {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** Positive decimal string */
  amount: string;
  category: DailyExpenseCategory;
  /** Payment channel: cash/debit deducts in current month; credit_card overspend shifts to next month's bill */
  payMethod?: DailyExpensePayMethod;
  /** Optional specific CreditCardAccount ID for exact statement-day / repay-day billing cycle */
  creditCardId?: string | null;
  note: string;
  createdAt: string;
}

export type PlanGroupColor = 'teal' | 'violet' | 'sky' | 'amber' | 'rose';

/**
 * Optional overlay plan pack / group attached to a Ledger (e.g. "投资规划", "买车方案").
 * Base living entries keep groupId = null (flat, zero forced grouping); grouped entries
 * are active by default and can be excluded in charts/tables or audited for Kill-Line safety.
 */
export interface PlanGroup {
  id: string;
  name: string;
  /** Default true; when false, all entries in this group pause cleanly as a unit */
  enabled: boolean;
  color: PlanGroupColor;
  notes?: string;
  /** Optional mutually exclusive scenario set key (e.g. 'housing'); enabling one pauses rivals in same set */
  exclusiveSet?: string | null;
  /** Optional base entry IDs automatically suppressed when this PlanGroup is active (e.g. buying house suppresses rent!) */
  replacesEntryIds?: string[];
  /** Optional YYYY-MM from which replacesEntryIds are suppressed (defaults to earliest entry start in group) */
  replacesFromMonth?: string | null;
  createdAt: string;
}

export interface RollingForecastSnapshot {
  date: string;
  actualCash: string;
  plannedCash: string;
  variance: string;
  note?: string;
}

export interface RollingForecastAnchor {
  /** Verified balance date YYYY-MM-DD; history <= anchorDate is reconciled and future rolls forward from actualCash */
  anchorDate: string;
  actualCash: string;
  plannedCashAtAnchor: string;
  variance: string;
  note?: string;
  history?: RollingForecastSnapshot[];
}

export interface LifeMilestoneGoal {
  id: string;
  name: string;
  /** 'net_worth' checks total net worth target; 'cash_spend' tracks earmarked cash goal (can deduct from cashflow for domino effect!) */
  kind: 'net_worth' | 'cash_spend';
  targetAmount: string;
  targetAge?: number | null;
  targetMonth?: string | null;
  enabled: boolean;
  /** When kind === 'cash_spend' and true, deducts targetAmount on targetMonth so downstream goals feel the real domino shift */
  deductFromCashflow?: boolean;
  color?: PlanGroupColor;
}

export interface FixedAssetItem {
  id: string;
  name: string;
  category: 'property' | 'vehicle' | 'other';
  /** Market valuation or purchase price (Decimal string) */
  currentValue: string;
  /** Annual appreciation (+) or depreciation (-) %, e.g. '1.5' or '-12' */
  annualChangePct: string;
  /** Optional acquisition month YYYY-MM (null = already owned at startDate) */
  acquireMonth?: string | null;
  /** Optional linked mortgage/loan entry ID to display exact equity */
  linkedDebtEntryId?: string | null;
  /** Optional monthly rental/dividend cash inflow (Decimal string) */
  monthlyRentalIncome?: string | null;
  rentalDayOfMonth?: number;
  /** Optional PlanGroup ID so toggling a scenario (e.g. "买房方案") toggles this asset atomically */
  groupId?: string | null;
  enabled: boolean;
}

export interface CreditCardAccount {
  id: string;
  name: string;
  /** Statement closing day 1..28 (账单日) */
  statementDay: number;
  /** Payment due day 1..28 (还款日) */
  repayDay: number;
  /** Credit limit (Decimal string) */
  creditLimit: string;
  /** Optional initial billed/unbilled used balance at startDate */
  initialUsed?: string;
  enabled: boolean;
}

export interface CreditCardCycleAlert {
  cardId: string;
  cardName: string;
  repayMonth: string;
  repayDate: string;
  cycleSpend: string;
  creditLimit: string;
  overLimitAmount: string;
}

export interface HouseholdPartnerProfile {
  enabled: boolean;
  name: string;
  birthDate?: string | null;
  retireAge?: number;
  pensionStartAge?: number;
  estimatedMonthlyPensionToday?: string;
}

/**
 * Optional anchored wealth target on the Panorama chart (e.g. "35岁 攒到 ¥60万")
 * used to reverse-solve safe, debt-aware investment pacing without breaching cashflow.
 */
export interface WealthGoalTarget {
  /** Target total net worth (Decimal string, e.g. '600000') */
  targetNetWorth: string;
  /** Target owner age (used with Ledger.birthDate to derive exact targetMonth) */
  targetAge?: number | null;
  /** Explicit target month YYYY-MM (fallback when birthDate is unset) */
  targetMonth?: string | null;
  /** Optional custom label */
  label?: string;
}

export interface Ledger {
  id: string;
  userId: string;
  name: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  /** Optional owner birth date (YYYY-MM-DD) used to auto-derive current age for retirement & pension planning */
  birthDate?: string | null;
  startingCash: string; // Decimal string
  paydayDay: number; // e.g. 5
  horizonMonths: number; // e.g. 26
  cashAdvanceConfig: CashAdvanceConfig;
  unexpectedBuffer?: UnexpectedBufferConfig;
  liquidityPool?: LiquidityPoolConfig;
  retirementProfile?: RetirementProfileConfig;
  /** Optional modular overlay plan packs (default ON; exclude in charts/tables or stress-check against Kill-Line) */
  planGroups?: PlanGroup[];
  /** Optional anchored wealth milestone goal on Panorama chart + investment pacing solver */
  wealthGoal?: WealthGoalTarget | null;
  /** Lightweight daily spending logs reconciled against the monthly living budget pool */
  dailyExpenses?: DailyExpenseItem[];
  /** Optional explicit monthly discretionary spending budget override (otherwise auto-linked to living/commute recurring entries) */
  dailyBudgetMonthlyOverride?: string | null;
  /** Optional Rolling Forecast balance anchor (freezes history & rolls future forward from real balance) */
  rollingAnchor?: RollingForecastAnchor | null;
  /** Optional chained multi-milestone life goals (e.g. Debt-Free -> Car/Wedding -> Downpayment -> FIRE) */
  lifeGoals?: LifeMilestoneGoal[];
  /** Optional fixed assets (property, vehicle, rental equity) for full Balance Sheet net worth */
  fixedAssets?: FixedAssetItem[];
  /** Optional multi-credit-card accounts with exact statementDay / repayDay billing cycles & credit limits */
  creditCards?: CreditCardAccount[];
  /** Optional household partner profile for dual-member age & retirement/pension trajectories */
  partnerProfile?: HouseholdPartnerProfile | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrePeriod {
  id: string;
  ledgerId: string;
  startDate: string; // inclusive, e.g. 2026-12-25
  endDate: string; // exclusive payday date, e.g. 2027-01-05 (11 days: Dec 25..Jan 4)
  actualSpent: string | null; // Decimal string, null if assumed/blank
  sensitivityValues: string[];
  confirmedStatus: ConfirmedStatus;
  notes: string;
  updatedAt: string;
}

export interface RateStage {
  id: string;
  /** 1-based month index inclusive (e.g. 1 = Month 1 / Year 1 start, 121 = Month 121 / Year 11 start) */
  fromMonth: number;
  /** 1-based month index inclusive; null means through horizon end */
  toMonth: number | null;
  /** Growth/return rate percentage string (e.g. '10', '-10', '0') */
  rate: string;
  /** Rate period: annualized ('annual') or monthly ('monthly') */
  period: 'annual' | 'monthly';
  /** Optional human label */
  label?: string;
}

/**
 * Unified stage rule supporting BOTH absolute amount steps (including '0' to pause)
 * and compound percentage growth/decline across any recurring cashflow type.
 */
export interface AmountStage {
  id: string;
  /** 1-based month index inclusive */
  fromMonth: number;
  /** 1-based month index inclusive; null means through horizon end */
  toMonth: number | null;
  /** 'fixed' sets an exact amount for the stage (0 = pause); 'rate' compounds by rate/period */
  mode: 'fixed' | 'rate';
  /** Exact amount when mode === 'fixed' */
  amount?: string;
  /** Percentage rate string when mode === 'rate' (e.g. '8', '-10', '0') */
  rate?: string;
  /** Rate period when mode === 'rate' */
  period?: 'annual' | 'monthly';
  label?: string;
}

export interface LiabilityPrepayment {
  id: string;
  /** Month YYYY-MM in which the lump-sum principal prepayment occurs */
  month: string;
  /** Prepayment principal amount */
  amount: string;
  /** 'shorten_term' keeps monthly payment and reduces remaining periods; 'reduce_payment' lowers monthly payment */
  mode: 'shorten_term' | 'reduce_payment';
  label?: string;
}

export interface OneoffMilestone {
  id: string;
  /** Payment date YYYY-MM-DD */
  date: string;
  /** Payment amount (in today's terms if priceGrowthAnnual is set) */
  amount: string;
  label?: string;
}

export interface InvestmentOneoffEvent {
  id: string;
  /** Target month YYYY-MM */
  month: string;
  /** 'topup' = lump-sum extra buy; 'redeem' = partial sell back to cash; 'shock' = sudden portfolio price/NAV % jump or drop */
  kind: 'topup' | 'redeem' | 'shock';
  /** Amount in yuan for 'topup' or 'redeem' */
  amount?: string;
  /** Percentage shock (e.g. '-30' for a 30% market drawdown, '+20' for a rally) for 'shock' */
  shockPct?: string;
  label?: string;
}

export interface IncomePayload {
  subKind:
    | 'salary'
    | 'bonus'
    | 'project_bonus'
    | 'side_income'
    | 'dividend'
    | 'windfall'
    | 'housing_fund'
    | 'rebate'
    | 'other';
  amount: string | null;
  frequency: 'monthly' | 'quarterly' | 'yearly' | 'once';
  dayOfMonth?: number;
  /** Month of year (1-12) for 'yearly', or cycle anchor month (1-3) for 'quarterly' */
  payMonth?: number;
  /** Optional start/end month bounds (YYYY-MM) for recurring income */
  startMonth?: string | null;
  endMonth?: string | null;
  date?: string; // YYYY-MM-DD when frequency === 'once'
  monthlyOverrides?: Record<string, string>; // YYYY-MM -> amount
  /** Legacy multi-stage growth/decline schedule (still honored if amountStages is empty) */
  growthStages?: RateStage[];
  /** Unified multi-stage schedule supporting fixed amount steps, pauses, and % growth/decline */
  amountStages?: AmountStage[];
  /** Optional monthly fluctuation ±% (e.g. '10' = ±10% monthly variance in stress/volatility band) */
  fluctuationPct?: string | null;
  /** Optional explicit monthly lower bound (overrides -fluctuationPct when set) */
  fluctuationMin?: string | null;
  /** Optional explicit monthly upper bound (overrides +fluctuationPct when set) */
  fluctuationMax?: string | null;
  /** Informational monthly accrual (e.g. housing fund 510/mo), not counted unless withdrawal scheduled */
  monthlyAccrual?: string | null;
  /** Optional scheduled withdrawal dates/months for accrual items */
  scheduledWithdrawals?: Array<{ date: string; amount: string }>;
  /** Reference upside/downside for assumption impact range (e.g. 13th salary 13095) */
  potentialAmount?: string | null;
  impactMin?: string | null;
  impactMax?: string | null;
}

export interface LiabilityPayload {
  monthly: string | null;
  remainingPeriods: number | null;
  startMonth: string; // YYYY-MM, e.g. 2027-01
  dayOfMonth: number; // e.g. 5
  institution?: string;
  /** Optional real remaining loan principal (enables pro mortgage amortization, LPR repricing & exact equity!) */
  principalBalance?: string | null;
  /** Optional annual interest rate % (e.g. '3.6' for mortgage APR) */
  annualRatePct?: string | null;
  /** Optional repayment structure when principalBalance is set (defaults to 'equal_installment') */
  repaymentMethod?: 'equal_installment' | 'equal_principal';
  /** Optional multi-stage annual interest rate schedule (e.g. LPR repricing from 3.6% to 3.1%) */
  rateStages?: RateStage[];
  /** Optional monthly housing fund auto-offset deducted from housing fund instead of cash */
  housingFundOffsetMonthly?: string | null;
  /** Optional multi-stage payment adjustments (e.g. LPR floating repricing or grace period) */
  paymentStages?: AmountStage[];
  /** Optional planned lump-sum prepayments that shorten term or reduce monthly payment */
  prepayments?: LiabilityPrepayment[];
}

export interface RecurringPayload {
  subKind: 'rent' | 'living' | 'commute' | 'other';
  amount: string | null;
  /** Recurrence cadence (defaults to 'monthly' when omitted) */
  frequency?: 'monthly' | 'quarterly' | 'yearly';
  dayOfMonth: number;
  /** Month of year (1-12) for 'yearly', or cycle anchor month (1-3) for 'quarterly' */
  chargeMonth?: number;
  /** Optional start/end month bounds (YYYY-MM) */
  startMonth?: string | null;
  endMonth?: string | null;
  tierMode?: 'low' | 'high';
  lowTierAmount?: string | null;
  highTierAmount?: string | null;
  breakdown?: Array<{ label: string; amount: string }>;
  /** Legacy multi-stage growth/decline schedule */
  growthStages?: RateStage[];
  /** Unified multi-stage schedule supporting fixed amount steps, pauses, and % growth/decline */
  amountStages?: AmountStage[];
  /** Optional automatic annual inflation adjustment when no custom stages are configured */
  adjustWithInflation?: boolean;
  inflationRateAnnual?: string;
  /** Optional monthly fluctuation ±% (e.g. '15' = ±15% monthly living spend variance) */
  fluctuationPct?: string | null;
  /** Optional explicit monthly lower bound */
  fluctuationMin?: string | null;
  /** Optional explicit monthly upper bound */
  fluctuationMax?: string | null;
}

export interface OneoffPayload {
  subKind: 'bill' | 'transport' | 'red_envelope' | 'other';
  amount: string | null;
  date: string; // YYYY-MM-DD
  canUseCreditCard: boolean;
  useCreditCard: boolean;
  creditCardRepayMonth?: string | null; // YYYY-MM
  creditCardRepayDay?: number | null;
  creditCardInterestFree?: boolean;
  /** Optional CreditCardAccount ID for exact statement-day / repay-day cycle calculation */
  creditCardId?: string | null;
  refundable: boolean;
  grossAmount?: string | null;
  rebateAmount?: string | null;
  /** Optional split payment milestones (deposit + mid + final) grouped under one plan */
  milestones?: OneoffMilestone[];
  /** Optional annual price escalation/depreciation % for future purchases (e.g. '2.5' or '-5') */
  priceGrowthAnnual?: string | null;
}

export interface EarlySettlementTerms {
  mode: 'linear_principal_waive_interest' | 'equal_installment_irr' | 'full_remaining';
  penaltyRate: string; // e.g. '0' or '0.01'
  note?: string;
}

export interface FinancingPayload {
  principal: string | null;
  periods: number | null;
  /** Repayment structure (defaults to 'equal_installment') */
  repaymentMethod?: 'equal_installment' | 'equal_principal' | 'interest_only';
  /** Optional annual interest rate % (e.g. '4.5' for 4.5% APR) */
  annualInterestRate?: string | null;
  /** Optional initial interest-free periods (e.g. 6 = first 6 periods 0% interest) */
  interestFreeMonths?: number;
  /** Optional planned early settlement month (YYYY-MM); pays off remaining principal & stops future payments */
  plannedSettlementMonth?: string | null;
  /** Exact monthly payment per 1 yuan = numerator / denominator (e.g. 737.5 / 15000) */
  ratePerYuanNumerator?: string | null;
  ratePerYuanDenominator?: string | null;
  /** Optional fixed override if user types monthly payment directly */
  monthlyPaymentOverride?: string | null;
  drawdownDate: string; // YYYY-MM-DD, e.g. 2027-02-05
  firstPaymentMonth: string; // YYYY-MM, e.g. 2027-03
  paymentDayOfMonth: number; // e.g. 5
  earlySettlement: EarlySettlementTerms;
}

export type InvestmentAssetCategory = 'general' | 'pension' | 'provident_fund';

export type InvestmentContributionMode = 'fixed' | 'surplus_pct' | 'excess_cash_pct';

export interface InvestmentPayload {
  /** Asset category so pension/social security & housing fund natively integrate into the ledger & chart */
  assetCategory?: InvestmentAssetCategory;
  /**
   * Contribution sizing mode (defaults to 'fixed'):
   * - 'fixed': exact amount per cycle (optionally stepped via contributionStages)
   * - 'surplus_pct': percentage of that month's own net surplus (settled at month-end after all bills & daily overspend)
   * - 'excess_cash_pct': percentage of month-end cash above emergency reserve (Cash Sweep)
   */
  contributionMode?: InvestmentContributionMode;
  /** Percentage string '0'..'100' when contributionMode is 'surplus_pct' or 'excess_cash_pct' */
  surplusPct?: string | null;
  /** Optional monthly maximum cap (¥) when investing by percentage */
  monthlyCap?: string | null;
  /** Optional minimum calculated amount (¥) to trigger investment in a given month */
  monthlyMinThreshold?: string | null;
  /** Contribution per cycle (monthly or yearly) when contributionMode === 'fixed' */
  amount: string | null;
  /** Contribution cadence: every month or once per year */
  frequency: 'monthly' | 'yearly';
  /** Contribution day of month (1-31) */
  dayOfMonth: number;
  /** Month of year (1-12) when frequency === 'yearly' */
  investMonth?: number;
  /** First month of contribution (YYYY-MM), optional */
  startMonth?: string | null;
  /** Final month of contribution (YYYY-MM), optional (null = until horizon end) */
  endMonth?: string | null;
  /** Existing portfolio value at ledger start date (compounds from month 1) */
  initialPrincipal?: string | null;
  /** Expected return percentage (e.g. '8' means 8%) */
  returnRate: string;
  /** Whether returnRate is annualized ('annual') or monthly ('monthly') */
  returnRatePeriod: 'annual' | 'monthly';
  /** Optional multi-stage expected return schedule (overrides single returnRate when non-empty) */
  returnStages?: RateStage[];
  /** Optional multi-stage contribution schedule (tiered amounts, pauses, or % contribution growth) */
  contributionStages?: AmountStage[];
  /** Optional one-off lump-sum top-ups, partial redemptions, or market price shocks */
  oneoffEvents?: InvestmentOneoffEvent[];
  /** Optional target portfolio amount to track progress & projected achievement month */
  targetAmount?: string | null;
  /** If true, automatically skip that month's contribution when cash would dip below reserve floor */
  pauseWhenBelowReserve?: boolean;
  /** Optional withdrawal / drawdown phase feeding cash back into the liquid account */
  withdrawalMode?: 'none' | 'fixed' | 'annual_pct';
  /** Start month of withdrawal phase (YYYY-MM) */
  withdrawalStartMonth?: string | null;
  /** Monthly fixed withdrawal amount when withdrawalMode === 'fixed' */
  withdrawalAmount?: string | null;
  /** Annualized withdrawal rate % when withdrawalMode === 'annual_pct' (e.g. '4' for 4% rule) */
  withdrawalRateAnnual?: string | null;
}

export interface ReservePayload {
  amount: string | null;
  checkFrom: string; // YYYY-MM-DD, e.g. 2027-02-06
}

export type EntryPayload =
  | IncomePayload
  | LiabilityPayload
  | RecurringPayload
  | OneoffPayload
  | FinancingPayload
  | InvestmentPayload
  | ReservePayload;

export interface Entry {
  id: string;
  ledgerId: string;
  code: string;
  kind: EntryKind;
  name: string;
  source: string;
  isActive: boolean;
  /** Optional overlay plan pack ID (null/undefined = flat base living entry) */
  groupId?: string | null;
  confirmedStatus: ConfirmedStatus;
  /**
   * Branching mode:
   * - 'certain': deterministic 100% occurrence
   * - 'choice': binary decision branch (Do vs Skip — never blended as a 50% average!)
   * - 'probability': stochastic event (1-99% likelihood)
   */
  branchMode?: EntryBranchMode;
  /** Optional probability of occurrence (0-100). Undefined or 100 = deterministic. 1-99 = creates probability branches! */
  probability?: number;
  /** Optional alternative amount when this probabilistic event does NOT occur (defaults to '0') */
  altAmount?: string | null;
  effectiveDate: string | null;
  endDate: string | null;
  notes: string;
  sortOrder: number;
  payload: EntryPayload;
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioEntryOverride {
  entryCode?: string;
  entryId?: string;
  name?: string;
  isActive?: boolean;
  groupId?: string | null;
  confirmedStatus?: ConfirmedStatus;
  branchMode?: EntryBranchMode;
  probability?: number;
  altAmount?: string | null;
  effectiveDate?: string | null;
  endDate?: string | null;
  notes?: string;
  payloadPatch?: Record<string, unknown>;
}

export interface ScenarioOverrides {
  ledgerOverrides?: Partial<
    Pick<Ledger, 'startingCash' | 'startDate' | 'horizonMonths' | 'paydayDay'>
  > & {
    cashAdvanceConfigPatch?: Partial<CashAdvanceConfig>;
  };
  prePeriodOverrides?: Partial<
    Pick<PrePeriod, 'actualSpent' | 'startDate' | 'endDate' | 'confirmedStatus' | 'notes'>
  >;
  entryOverrides?: ScenarioEntryOverride[];
  addedEntries?: Array<
    Omit<Entry, 'id' | 'ledgerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  >;
}

export interface Scenario {
  id: string;
  ledgerId: string;
  name: string;
  description: string;
  isBaseline: boolean;
  overrides: ScenarioOverrides;
  createdAt: string;
  updatedAt: string;
}

export interface CashEvent {
  id: string;
  runId: string;
  ledgerId: string;
  scenarioId: string | null;
  date: string; // YYYY-MM-DD
  periodIndex: number; // 0 = pre-period, 1..N = months
  monthKey: string; // 'PRE' or 'YYYY-MM'
  sequence: number;
  entryId: string | null;
  entryCode: string | null;
  /** Set when this event originates from a modular PlanGroup pack */
  groupId?: string | null;
  groupName?: string | null;
  title: string;
  flowType: FlowType;
  columnKey: string;
  columnLabel: string;
  amount: string; // positive exact Decimal string
  signedCashDelta: string; // + or -
  debtDelta: string; // + draws / - repays principal
  balanceAfter: string;
  debtAfter: string;
  confirmedStatus: ConfirmedStatus;
  tags: string[];
  notes: string;
}

export interface MonthlyColumnMeta {
  key: string;
  label: string;
  group: 'own_inflow' | 'financing_inflow' | 'outflow';
  entryCode?: string | null;
}

export interface NotableOutflowItem {
  title: string;
  amount: string;
  fromPlanGroup: boolean;
}

export interface MonthlyView {
  periodIndex: number; // 0 = pre-period, 1..N = months
  monthKey: string; // 'PRE' | 'YYYY-MM'
  label: string;
  startDate: string;
  endDate: string;
  openingBalance: string;
  inflowByColumn: Record<string, string>;
  ownInflowTotal: string;
  financingInflowTotal: string;
  totalInflow: string;
  outflowByColumn: Record<string, string>;
  totalOutflow: string;
  netCashflow: string;
  ownNetCashflow: string;
  closingBalance: string;
  reserveAmount: string;
  reserveCheckActive: boolean;
  belowReserve: boolean;
  reserveViolation: boolean;
  availableBuffer: string;
  endingFinancingDebt: string;
  /** Cumulative principal invested (initial + contributed) at period end */
  endingInvestmentPrincipal?: string;
  /** Compounded market value of all active investments at period end */
  endingInvestmentBalance?: string;
  /** Compounded market value of pension/social-security investment entries at period end */
  endingPensionBalance?: string;
  /** Compounded market value of housing/provident fund investment entries at period end */
  endingProvidentFundBalance?: string;
  /** Cumulative investment gain (balance - principal) at period end */
  endingInvestmentGain?: string;
  /** Fixed assets valuation (property, vehicle, etc.) at period end */
  endingFixedAssetsValue?: string;
  /** Auto-accruing housing fund unwithdrawn balance at period end */
  endingHousingFundBalance?: string;
  /** Locked term-deposit / illiquid cash balance not yet matured */
  endingLockedLiquidityValue?: string;
  /** Remaining amortized liability principal (for pro mortgage/loan entries with principalBalance) */
  endingLiabilityPrincipal?: string;
  /** Total assets = cash + investments + fixedAssets + housingFund + lockedCash */
  endingTotalAssets?: string;
  /** Net worth = total assets - financing debt - liability principal */
  endingNetWorth?: string;
  monthlyRigidOutflow: string;
  hasAssumedEvents: boolean;
  minIntradayBalance: string;
  minIntradayDate: string;
  /** Non-routine yearly/quarterly/oneoff/PlanGroup non-investment outflows firing in this month */
  notableOutflows?: NotableOutflowItem[];
  identityPassed: boolean;
  identityDiff: string;
}

export interface IdentityCheckPeriodResult {
  periodIndex: number;
  monthKey: string;
  label: string;
  opening: string;
  totalInflow: string;
  totalOutflow: string;
  closing: string;
  expectedClosing: string;
  continuityPassed: boolean;
  equationPassed: boolean;
  diff: string;
  errorMessage?: string;
}

export interface IdentityCheckReport {
  passed: boolean;
  totalPeriods: number;
  failedPeriods: IdentityCheckPeriodResult[];
  details: IdentityCheckPeriodResult[];
}

export interface TurningPoint {
  periodIndex: number;
  monthKey: string;
  label: string;
  releasedAmount: string;
  cumulativeReleased: string;
  monthlyNetAfter: string;
  endedItems: Array<{ code: string; name: string; amount: string }>;
}

export interface AssumptionItem {
  id: string;
  targetType: 'entry' | 'pre_period' | 'ledger';
  entryId?: string;
  entryCode?: string;
  kind: string;
  name: string;
  currentValue: string;
  confirmedStatus: ConfirmedStatus;
  missingValue: boolean;
  impactDescription: string;
  impactMinDelta: string; // negative or 0
  impactMaxDelta: string; // positive or 0
  notes: string;
}

export interface AssumptionsSummary {
  totalCount: number;
  assumedCount: number;
  confirmedCount: number;
  missingCount: number;
  totalDownsideImpact: string;
  totalUpsideImpact: string;
  items: AssumptionItem[];
}

export interface CheckpointMetrics {
  prePeriodEnd: string;
  jan5AfterBills: string | null;
  month1End: string | null;
  month1CashAdvance: string;
  month1CreditCardUsage: string;
  feb6AfterRedEnvelope: string | null;
  month2End: string | null;
  month3End: string | null;
  month3AvailableBuffer: string | null;
  steadyMonthlySurplusFirst12: string | null;
  month12End: string | null;
  month13End: string | null;
  month14End: string | null;
  month14MonthlyNet: string | null;
  month26End: string | null;
}

export interface InvestmentPlanSummary {
  entryId: string;
  entryCode: string;
  name: string;
  assetCategory?: InvestmentAssetCategory;
  contributionMode?: InvestmentContributionMode;
  surplusPct?: string | null;
  avgMonthlyContribution?: string;
  frequency: 'monthly' | 'yearly';
  contributionAmount: string;
  initialPrincipal: string;
  totalContributed: string;
  totalPrincipal: string;
  totalWithdrawn?: string;
  pausedCount?: number;
  endingBalance: string;
  totalGain: string;
  returnRateInput: string;
  returnRatePeriod: 'annual' | 'monthly';
  /** Effective annualized return % (e.g. '8.00') */
  effectiveAnnualRatePct: string;
  /** Effective monthly compound return % (e.g. '0.64') */
  effectiveMonthlyRatePct: string;
  /** Number of custom return stages (0 = single flat rate) */
  stageCount?: number;
  /** Compact summary of stages (e.g. '+10% → 0% → -10%') */
  stageSummary?: string | null;
  targetAmount: string | null;
  targetReachedMonth: string | null;
  targetReachedPeriod: number | null;
  /** 0..100+ percentage of target reached by horizon end */
  targetProgressPct: number | null;
}

export interface InvestmentPortfolioSummary {
  hasInvestments: boolean;
  hasPensionEntries?: boolean;
  totalPensionEndingBalance?: string;
  totalProvidentEndingBalance?: string;
  totalInitialPrincipal: string;
  totalContributed: string;
  totalPrincipal: string;
  totalWithdrawn?: string;
  totalPausedCount?: number;
  totalEndingBalance: string;
  totalGain: string;
  overallTargetAmount: string | null;
  overallTargetReachedMonth: string | null;
  overallTargetReachedPeriod: number | null;
  plans: InvestmentPlanSummary[];
}

export interface ChartMilestone {
  id: string;
  periodIndex: number;
  monthKey: string;
  date: string;
  kind:
    | 'min_cash'
    | 'debt_free'
    | 'investment_goal'
    | 'withdrawal_start'
    | 'loan_settled'
    | 'turning_point'
    | 'retirement_safe'
    | 'retirement_target'
    | 'pension_claim'
    | 'resignation_safe'
    | 'wealth_goal';
  title: string;
  subtitle: string;
  amount?: string;
}

export interface CashDipPoint {
  periodIndex: number;
  monthKey: string;
  date: string;
  /** Signed monthly net cash change (negative string) */
  netDelta: string;
  closingBalance: string;
  minIntradayBalance: string;
  /** Primary spending cause(s), e.g. '生日礼物' or '春节红包 + 父亲礼物' */
  driverTitle: string;
  /** Combined outflow magnitude of top driver(s) */
  driverAmount: string;
  /** True when caused or amplified by an active overlay PlanGroup entry */
  fromPlanGroup: boolean;
  /** True for the most significant dips marked directly as inflection dots on curves */
  highlighted: boolean;
}

export interface EntryPreviewPoint {
  periodIndex: number;
  monthKey: string;
  amount: string;
  portfolioValue?: string;
}

export interface RunSummary {
  startingCash: string;
  reserveAmount: string;
  reserveCheckFrom: string | null;
  /** Minimum point from reserve checkFrom onwards (斩杀线) */
  globalMinBalance: string;
  globalMinAvailableBuffer: string;
  globalMinDate: string;
  globalMinPeriodIndex: number;
  globalMinMonthKey: string;
  /** Absolute lowest intraday balance across the entire horizon (including before reserve checkFrom) */
  absoluteMinBalance: string;
  absoluteMinDate: string;
  absoluteMinPeriodIndex: number;
  /** First date balance drops below 0, if any */
  firstNegativeDate: string | null;
  firstNegativeBalance: string | null;
  /** Pre-period daily metrics */
  prePeriodDays: number;
  prePeriodSpent: string;
  prePeriodDailyAvg: string;
  /** Financing totals */
  totalFinancingPrincipal: string;
  totalFinancingMonthlyPayment: string;
  totalFinancingInterest: string;
  totalCashAdvanceInterest: string;
  /** Ending balance at final period */
  finalBalance: string;
  finalMonthKey: string;
  /** Ending net worth = finalBalance + finalInvestmentBalance + fixedAssets + housingFund + lockedCash - finalDebt */
  finalNetWorth?: string;
  /** Ending fixed assets valuation (property/vehicle) */
  finalFixedAssetsValue?: string;
  /** Ending unwithdrawn auto-accrued housing fund balance */
  finalHousingFundBalance?: string;
  /** Ending locked term-deposit / illiquid cash balance */
  finalLockedLiquidityValue?: string;
  /** Ending amortized liability principal (for pro mortgage/loan entries with principalBalance) */
  finalLiabilityPrincipal?: string;
  /** Per-card billing cycle over-limit warnings (when ledger.creditCards are configured) */
  creditCardAlerts?: CreditCardCycleAlert[];
  /** Active rolling forecast anchor summary */
  rollingAnchorSummary?: {
    anchorDate: string;
    actualCash: string;
    variance: string;
  } | null;
  /** Investment portfolio & goal summary */
  investmentSummary?: InvestmentPortfolioSummary;
  /** Checkpoints */
  checkpoints: CheckpointMetrics;
  /** Turning points */
  turningPoints: TurningPoint[];
  /** Key financial milestones along the timeline */
  milestones?: ChartMilestone[];
  /** Downward cashflow inflection / dip points with primary spending drivers */
  cashDips?: CashDipPoint[];
  /** Assumptions */
  assumptions: AssumptionsSummary;
}

export interface ChangeDiffItem {
  key: string;
  label: string;
  before: string;
  after: string;
  delta: string;
}

export interface ChangeSummary {
  previousRunId: string;
  previousRunAt: string;
  hasChanges: boolean;
  changedItems: ChangeDiffItem[];
  unchangedItems: Array<{ key: string; label: string; value: string }>;
  changedMonths: Array<{
    periodIndex: number;
    monthKey: string;
    label: string;
    beforeClosing: string;
    afterClosing: string;
    delta: string;
  }>;
  unchangedMonthRangeLabel: string | null;
}

export interface CalculationResult {
  paramsHash: string;
  columns: MonthlyColumnMeta[];
  events: CashEvent[];
  monthlyViews: MonthlyView[];
  identityCheck: IdentityCheckReport;
  summary: RunSummary;
}

export interface RunRecord {
  id: string;
  ledgerId: string;
  scenarioId: string | null;
  triggeredBy: string;
  triggerNote: string;
  paramsHash: string;
  identityPassed: boolean;
  summary: RunSummary;
  identityCheck: IdentityCheckReport;
  changeSummary: ChangeSummary | null;
  createdAt: string;
}

export interface FullRunResponse {
  run: RunRecord;
  columns: MonthlyColumnMeta[];
  events: CashEvent[];
  monthlyViews: MonthlyView[];
  fromCache: boolean;
}

export interface SensitivityPoint {
  value: string;
  label: string;
  dailyAvg?: string;
  jan5AfterBills: string | null;
  month1CashAdvance: string;
  month3End: string | null;
  month3AvailableBuffer: string | null;
  globalMinBalance: string;
  globalMinAvailableBuffer: string;
  globalMinDate: string;
  finalBalance: string;
  breachesZero: boolean;
  breachesReserve: boolean;
  identityPassed: boolean;
}

export interface SensitivityResult {
  param: string;
  paramLabel: string;
  unit: string;
  currentValue: string;
  criticalValue: string | null;
  criticalDailyAvg: string | null;
  criticalDescription: string | null;
  points: SensitivityPoint[];
}

export interface ScenarioCompareItem {
  scenarioId: string | null;
  scenarioName: string;
  isBaseline: boolean;
  monthlyPayment: string;
  totalInterest: string;
  globalMinBalance: string;
  globalMinDate: string;
  globalMinAvailableBuffer: string;
  steadyMonthlySurplusFirst12: string | null;
  keyMonthBalances: Record<string, string>; // e.g. M1, M2, M3, M12, M13, M14, M26
  deltaVsBaseline: {
    globalMinAvailableBuffer: string;
    totalInterest: string;
    finalBalance: string;
  };
  identityPassed: boolean;
}

export interface EarlySettlementQuote {
  financingEntryId: string;
  financingName: string;
  targetMonthKey: string;
  targetPeriodIndex: number;
  periodsPaid: number;
  periodsRemaining: number;
  originalPrincipal: string;
  remainingPrincipal: string;
  penaltyAmount: string;
  totalPayoffNeeded: string;
  monthEndBalanceBefore: string;
  balanceAfterSettlement: string;
  availableBufferAfterSettlement: string;
  paidInterest: string;
  savedInterest: string;
  feasibleWithoutBreachingReserve: boolean;
  feasibleWithoutNegative: boolean;
  mode: EarlySettlementTerms['mode'];
}

export interface DayViewResponse {
  date: string;
  periodIndex: number;
  monthKey: string;
  openingBalance: string;
  closingBalance: string;
  totalInflow: string;
  totalOutflow: string;
  netDelta: string;
  reserveAmount: string;
  reserveCheckActive: boolean;
  availableBuffer: string;
  events: CashEvent[];
}

// ================= Probability & Decision Branch Engine Types =================

export interface ProbabilityFactor {
  entryId: string;
  entryCode: string;
  name: string;
  kind: EntryKind;
  /** 'choice' = user decision (Do vs Skip); 'probability' = stochastic chance (1..99%) */
  branchMode: 'choice' | 'probability';
  probability: number; // 0..100 (for choice factors, kept at 50 internally and never shown as random odds)
  occursAmount: string;
  altAmount: string;
  /** Whether the occurs state increases cash (income/financing) or decreases cash (outflow) */
  direction: 'inflow' | 'outflow';
}

export interface DecisionComparison {
  entryId: string;
  entryCode: string;
  name: string;
  kind: EntryKind;
  occursAmount: string;
  altAmount: string;
  direction: 'inflow' | 'outflow';
  doMinAvailableBuffer: string;
  skipMinAvailableBuffer: string;
  minAvailDelta: string;
  doFinalBalance: string;
  skipFinalBalance: string;
  finalBalanceDelta: string;
  doFinalNetWorth: string;
  skipFinalNetWorth: string;
  finalNetWorthDelta: string;
  /** 0..100 safety rate conditioned on any chance factors when choosing DO */
  doSafeProbabilityPct: number;
  /** 0..100 safety rate conditioned on any chance factors when choosing SKIP */
  skipSafeProbabilityPct: number;
  /** Representative branch ID for highlighting DO trajectory */
  doBranchId: string;
  /** Representative branch ID for highlighting SKIP trajectory */
  skipBranchId: string;
}

export interface ProbabilityBranch {
  id: string;
  label: string;
  /** True when all active factors are user choice branches (no stochastic odds) */
  isDecisionOnly: boolean;
  probability: number; // 0..1
  probabilityPct: string; // e.g. '42.0'
  decisions: Array<{
    entryId: string;
    entryCode: string;
    name: string;
    occurs: boolean;
    branchMode: 'choice' | 'probability';
  }>;
  minAvailableBuffer: string;
  minBalance: string;
  minDate: string;
  finalBalance: string;
  finalNetWorth: string;
  breachesZero: boolean;
  breachesReserve: boolean;
  monthlyClosings: string[];
  monthlyAvailable: string[];
}

export interface ExpectedMonthlyPoint {
  periodIndex: number;
  monthKey: string;
  label: string;
  expectedClosing: string;
  expectedAvailable: string;
  optimisticClosing: string;
  pessimisticClosing: string;
  optimisticAvailable: string;
  pessimisticAvailable: string;
  /** Weighted expected lowest intraday cash balance within this period (catches pre-payday dips!) */
  expectedMinIntraday?: string;
  optimisticMinIntraday?: string;
  pessimisticMinIntraday?: string;
  minIntradayDate?: string;
}

export interface ProbabilityBranchReport {
  hasBranches: boolean;
  hasChoiceBranches: boolean;
  hasChanceBranches: boolean;
  factors: ProbabilityFactor[];
  choiceFactors: ProbabilityFactor[];
  chanceFactors: ProbabilityFactor[];
  decisionComparisons: DecisionComparison[];
  branchCount: number;
  safeProbabilityPct: number; // 0..100: % probability minAvailableBuffer >= 0
  solventProbabilityPct: number; // 0..100: % probability balance never < 0
  expectedMinAvailableBuffer: string;
  optimisticMinAvailableBuffer: string;
  pessimisticMinAvailableBuffer: string;
  expectedFinalBalance: string;
  optimisticFinalBalance: string;
  pessimisticFinalBalance: string;
  expectedMonthly: ExpectedMonthlyPoint[];
  branches: ProbabilityBranch[];
}
