import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Briefcase,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Dice5,
  Flag,
  Flame,
  GitBranch,
  ImageDown,
  Layers,
  LifeBuoy,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Target,
  TrendingUp,
  Umbrella,
  X,
} from 'lucide-react';
import {
  D,
  analyzeDebtPayoffRoadmap,
  analyzeKillLineAndRescue,
  analyzeResignationWindow,
  applyUnexpectedBufferToEntries,
  calculateCashflow,
  computeAutoKillLine,
  computeLedgerGlobalSnapshot,
  deflateByInflation,
  resolveEntryBranchMode,
  resolveWealthGoalTargetMonth,
  toChartNumber,
  type AllPlanGroupsAnalysis,
  type ChartMilestone,
  type DailyExpenseItem,
  type Entry,
  type EntryBranchMode,
  type EntryKind,
  type FullRunResponse,
  type Ledger,
  type LifeDecisionSpec,
  type MonthlyView,
  type PrePeriod,
  type ProbabilityBranchReport,
  type UnexpectedBufferConfig,
} from '@yuliu/shared';
import { formatPosterAmount } from '../../lib/fateCopy.js';
import { fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import {
  getLedgerFingerprint,
  getOrComputeCached,
  runDataToCalculationResult,
  useDeferredCompute,
} from '../../lib/perfCache.js';
import { usePreferences } from '../../lib/preferences.js';
import { BalanceCurveChart } from '../charts/BalanceCurveChart.js';
import {
  ExpenseBreakdownChart,
  MonthlyCashflowBarChart,
  NetWorthWealthChart,
  PensionTrajectoryChart,
} from '../charts/MultiDimCharts.js';
import { DailyBudgetBar } from '../common/DailyBudgetBar.js';
import { Money } from '../common/Money.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { PlanGroupFilterBar } from '../common/PlanGroupFilterBar.js';
import { ProbabilitySlider } from '../common/ProbabilitySlider.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { Select } from '../common/Select.js';
import { MonthDrilldownModal } from '../modals/MonthDrilldownModal.js';

const DayTimelineView = lazy(() =>
  import('./DayTimelineView.js').then((m) => ({ default: m.DayTimelineView })),
);
const MonthlyTableView = lazy(() =>
  import('./MonthlyTableView.js').then((m) => ({ default: m.MonthlyTableView })),
);

export type OverviewCanvasMode = 'chart' | 'timeline' | 'table';
type ChartDimension = 'panorama' | 'balance' | 'pension' | 'cashflow' | 'breakdown';

const HORIZON_PRESETS = [6, 12, 24, 36, 60, 120, 180, 240, 360, 600, 1200];

interface OverviewViewProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  runData: FullRunResponse;
  probabilityReport: ProbabilityBranchReport;
  excludedGroupIds?: string[];
  onToggleExcludeGroup?: (groupId: string) => void;
  onResetExcludedGroups?: () => void;
  planGroupsAnalysis?: AllPlanGroupsAnalysis | null;
  canvasMode?: OverviewCanvasMode;
  onCanvasModeChange?: (mode: OverviewCanvasMode) => void;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  onAddDailyExpense?: (item: Omit<DailyExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteDailyExpense?: (id: string) => void;
  onSetDailyBudgetOverride?: (amount: string | null) => void;
  onCalibrateLivingBudget?: (amount: string, livingEntryId: string | null) => void;
  onExportCsv?: () => void;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onExportReadOnlyHtml?: () => void;
  onSelectPrePeriod: () => void;
  onOpenLedger: () => void;
  onJumpToDate: (date: string) => void;
  onAddEntry: (kind: EntryKind) => void;
  onSaveInlineWhatIf?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
  ) => void;
  onOpenQuickSpendCheck?: () => void;
  onOpenKillLineRescue?: () => void;
  onOpenDecisionSandbox?: (initialKind?: LifeDecisionSpec['kind']) => void;
  onOpenWealthGoal?: () => void;
  onOpenStressCheckup?: () => void;
  onOpenRetirement?: () => void;
  onOpenFateQuiz?: (mode?: 'quiz' | 'ledger') => void;
  onOpenPoster?: () => void;
  readOnly?: boolean;
  onUpdateHorizon: (months: number) => void;
  onUpdateUnexpectedBuffer?: (cfg: UnexpectedBufferConfig) => void;
  onSolidifyUnexpectedBuffer?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
  ) => void;
  onUpdateEntryBranch: (
    entryId: string,
    patch: { branchMode?: EntryBranchMode; probability?: number; isActive?: boolean },
  ) => void;
}

export function OverviewView({
  ledger,
  prePeriod,
  entries,
  runData,
  probabilityReport,
  excludedGroupIds = [],
  onToggleExcludeGroup,
  onResetExcludedGroups,
  planGroupsAnalysis = null,
  canvasMode: controlledCanvasMode,
  onCanvasModeChange,
  selectedDate,
  onSelectDate,
  onAddDailyExpense,
  onDeleteDailyExpense,
  onSetDailyBudgetOverride,
  onCalibrateLivingBudget,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  onExportReadOnlyHtml,
  onSelectPrePeriod,
  onOpenLedger,
  onJumpToDate,
  onAddEntry,
  onSaveInlineWhatIf,
  onOpenQuickSpendCheck,
  onOpenKillLineRescue,
  onOpenDecisionSandbox,
  onOpenWealthGoal,
  onOpenStressCheckup,
  onOpenRetirement,
  onOpenFateQuiz,
  onOpenPoster,
  readOnly = false,
  onUpdateHorizon,
  onUpdateUnexpectedBuffer,
  onSolidifyUnexpectedBuffer,
  onUpdateEntryBranch,
}: OverviewViewProps) {
  const { t, prefs, updatePrefs, currencySymbol } = usePreferences();
  const [internalCanvasMode, setInternalCanvasMode] = useState<OverviewCanvasMode>(
    controlledCanvasMode ?? 'chart',
  );
  useEffect(() => {
    if (controlledCanvasMode) setInternalCanvasMode(controlledCanvasMode);
  }, [controlledCanvasMode]);
  const canvasMode = controlledCanvasMode ?? internalCanvasMode;
  const setCanvasMode = (m: OverviewCanvasMode) => {
    setInternalCanvasMode(m);
    onCanvasModeChange?.(m);
  };

  const baseCalc = useMemo(() => runDataToCalculationResult(runData), [runData]);
  const overviewLedgerFp = useMemo(
    () => getLedgerFingerprint(ledger, prePeriod, entries),
    [ledger, prePeriod, entries],
  );

  const globalSnapshot = useMemo(
    () =>
      getOrComputeCached(`global_snap:${overviewLedgerFp}:${runData.run.paramsHash}`, () =>
        computeLedgerGlobalSnapshot(
          ledger,
          prePeriod,
          entries,
          runData.monthlyViews,
          runData.run.summary.globalMinBalance,
          runData.run.summary.firstNegativeDate,
          baseCalc,
        ),
      ),
    [
      overviewLedgerFp,
      ledger,
      prePeriod,
      entries,
      runData.run.paramsHash,
      runData.monthlyViews,
      runData.run.summary.globalMinBalance,
      runData.run.summary.firstNegativeDate,
      baseCalc,
    ],
  );
  const fmtRetireAmt = (val: string | number) =>
    formatPosterAmount(val, 'full_amount', prefs.lang, currencySymbol);
  const [highlightedBranchId, setHighlightedBranchId] = useState<string | null>(null);
  const [addBranchMode, setAddBranchMode] = useState<'choice' | 'probability'>('choice');
  const [chartDim, setChartDim] = useState<ChartDimension>('panorama');
  const [showStressBand, setShowStressBand] = useState(false);
  const [showPensionLine, setShowPensionLine] = useState(false);
  const [showPureBaseOverlay, setShowPureBaseOverlay] = useState(true);
  const [overlayMenuOpen, setOverlayMenuOpen] = useState(false);
  const [showMoreMilestones, setShowMoreMilestones] = useState(false);
  const [whatIfAmount, setWhatIfAmount] = useState('');
  const [whatIfDate, setWhatIfDate] = useState(ledger.startDate);
  const [viewportMonths, setViewportMonths] = useState<number | null>(null);
  const [drilldownPeriod, setDrilldownPeriod] = useState<number | null>(null);
  const handleSelectPeriod = useCallback((mv: MonthlyView) => setDrilldownPeriod(mv.periodIndex), []);
  const [showUnexpectedBar, setShowUnexpectedBar] = useState(false);
  const [readOnlyUnexpected, setReadOnlyUnexpected] = useState<UnexpectedBufferConfig>({
    enabled: false,
    mode: 'pct_living',
    fixedAmount: '500',
    pctOfLiving: '15',
    dayOfMonth: 28,
  });

  const activeUnexpectedCfg: UnexpectedBufferConfig = readOnly
    ? readOnlyUnexpected
    : ledger.unexpectedBuffer ?? {
        enabled: false,
        mode: 'pct_living',
        fixedAmount: '500',
        pctOfLiving: '15',
        dayOfMonth: 28,
      };

  const commitUnexpected = (patch: Partial<UnexpectedBufferConfig>) => {
    const next: UnexpectedBufferConfig = { ...activeUnexpectedCfg, ...patch };
    if (readOnly || !onUpdateUnexpectedBuffer) {
      setReadOnlyUnexpected(next);
    } else {
      onUpdateUnexpectedBuffer(next);
    }
  };

  const { run, monthlyViews, columns, events } = runData;
  const { summary } = run;
  const cp = summary.checkpoints;
  const invSummary = summary.investmentSummary;
  const hasInvestments = Boolean(invSummary?.hasInvestments);
  const infOn = prefs.inflationEnabled;
  const infRate = prefs.inflationRatePct || '2.5';

  // Reset viewport window automatically if ledger horizon shrinks below selected window
  const activeViewport =
    viewportMonths !== null && viewportMonths < ledger.horizonMonths ? viewportMonths : null;

  const viewportOptions = useMemo(() => {
    const candidates = [12, 36, 60, 120, 360, 600].filter((m) => m < ledger.horizonMonths);
    return candidates;
  }, [ledger.horizonMonths]);

  // Apply non-destructive inflation deflation + time-window slicing for chart display
  const chartMonthlyViews = useMemo<MonthlyView[]>(() => {
    const sliced =
      activeViewport !== null ? monthlyViews.slice(0, activeViewport + 1) : monthlyViews;
    if (!infOn) return sliced;
    return sliced.map((mv) => {
      const m = mv.periodIndex;
      const d = (v: string | undefined) => deflateByInflation(v ?? '0', m, infRate);
      return {
        ...mv,
        openingBalance: d(mv.openingBalance),
        ownInflowTotal: d(mv.ownInflowTotal),
        financingInflowTotal: d(mv.financingInflowTotal),
        totalInflow: d(mv.totalInflow),
        totalOutflow: d(mv.totalOutflow),
        netCashflow: d(mv.netCashflow),
        ownNetCashflow: d(mv.ownNetCashflow),
        closingBalance: d(mv.closingBalance),
        minIntradayBalance: d(mv.minIntradayBalance),
        availableBuffer: d(mv.availableBuffer),
        endingFinancingDebt: d(mv.endingFinancingDebt),
        endingInvestmentPrincipal: d(mv.endingInvestmentPrincipal),
        endingInvestmentBalance: d(mv.endingInvestmentBalance),
        endingInvestmentGain: d(mv.endingInvestmentGain),
        endingTotalAssets: d(mv.endingTotalAssets),
        endingNetWorth: d(mv.endingNetWorth ?? mv.closingBalance),
        outflowByColumn: Object.fromEntries(
          Object.entries(mv.outflowByColumn).map(([k, v]) => [k, d(v)]),
        ),
      };
    });
  }, [monthlyViews, activeViewport, infOn, infRate]);

  const chartProbReport = useMemo<ProbabilityBranchReport>(() => {
    const maxLen = activeViewport !== null ? activeViewport + 1 : probabilityReport.expectedMonthly.length;
    if (!infOn && activeViewport === null) return probabilityReport;
    const expectedMonthly = probabilityReport.expectedMonthly.slice(0, maxLen).map((pt) => {
      if (!infOn) return pt;
      const m = pt.periodIndex;
      const d = (v: string) => deflateByInflation(v, m, infRate);
      return {
        ...pt,
        expectedClosing: d(pt.expectedClosing),
        expectedAvailable: d(pt.expectedAvailable),
        optimisticClosing: d(pt.optimisticClosing),
        pessimisticClosing: d(pt.pessimisticClosing),
        optimisticAvailable: d(pt.optimisticAvailable),
        pessimisticAvailable: d(pt.pessimisticAvailable),
        expectedMinIntraday: pt.expectedMinIntraday ? d(pt.expectedMinIntraday) : undefined,
        optimisticMinIntraday: pt.optimisticMinIntraday ? d(pt.optimisticMinIntraday) : undefined,
        pessimisticMinIntraday: pt.pessimisticMinIntraday ? d(pt.pessimisticMinIntraday) : undefined,
      };
    });
    const branches = probabilityReport.branches.map((br) => ({
      ...br,
      monthlyClosings: br.monthlyClosings
        .slice(0, maxLen)
        .map((v, idx) => (infOn ? deflateByInflation(v, idx, infRate) : v)),
      monthlyAvailable: br.monthlyAvailable
        .slice(0, maxLen)
        .map((v, idx) => (infOn ? deflateByInflation(v, idx, infRate) : v)),
    }));
    return { ...probabilityReport, expectedMonthly, branches };
  }, [probabilityReport, activeViewport, infOn, infRate]);

  // Non-destructive Unexpected Friction Buffer ("意外支出冗余") live comparison calculation
  const unexpectedAnalysis = useMemo(() => {
    const applied = applyUnexpectedBufferToEntries(ledger, entries, activeUnexpectedCfg);
    if (!activeUnexpectedCfg.enabled || D(applied.monthlyAmount).lte(0)) {
      return {
        active: false,
        monthlyAmount: applied.monthlyAmount,
        livingBaseAmount: applied.livingBaseAmount,
        syntheticEntry: applied.syntheticEntry,
        chartViews: null as MonthlyView[] | null,
        minAvailAfter: summary.globalMinAvailableBuffer,
        minAvailDelta: '0.00',
        minDateAfter: summary.globalMinDate,
        breachesZero: summary.firstNegativeDate !== null,
      };
    }
    const calc = calculateCashflow(ledger, prePeriod, applied.entries);
    const sliced =
      activeViewport !== null
        ? calc.monthlyViews.slice(0, activeViewport + 1)
        : calc.monthlyViews;
    const views: MonthlyView[] = infOn
      ? sliced.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
          availableBuffer: deflateByInflation(mv.availableBuffer, mv.periodIndex, infRate),
        }))
      : sliced;
    return {
      active: true,
      monthlyAmount: applied.monthlyAmount,
      livingBaseAmount: applied.livingBaseAmount,
      syntheticEntry: applied.syntheticEntry,
      chartViews: views,
      minAvailAfter: calc.summary.globalMinAvailableBuffer,
      minAvailDelta: D(calc.summary.globalMinAvailableBuffer)
        .minus(D(summary.globalMinAvailableBuffer))
        .toFixed(2),
      minDateAfter: calc.summary.globalMinDate,
      breachesZero: calc.summary.firstNegativeDate !== null,
    };
  }, [ledger, prePeriod, entries, activeUnexpectedCfg, activeViewport, infOn, infRate, summary]);

  const handleToggleUnexpectedButton = () => {
    if (!activeUnexpectedCfg.enabled) {
      const hasLiving = D(unexpectedAnalysis.livingBaseAmount).gt(0);
      commitUnexpected({
        enabled: true,
        mode: hasLiving ? activeUnexpectedCfg.mode : 'fixed',
        pctOfLiving: activeUnexpectedCfg.pctOfLiving || '15',
        fixedAmount: activeUnexpectedCfg.fixedAmount || '500',
      });
      setShowUnexpectedBar(true);
    } else {
      setShowUnexpectedBar((v) => !v);
    }
  };

  // Overlay registered own liquidity pool (Housing Fund / Liquid Assets) on the Balance Chart when active
  const ownPoolChartViews = useMemo<MonthlyView[] | null>(() => {
    const pool = ledger.liquidityPool;
    if (!pool) return null;
    const hasActiveOwn =
      (pool.housingFund?.enabled && D(pool.housingFund.withdrawableBalance || '0').gt(0)) ||
      Boolean(pool.liquidAssets?.some((a) => a.enabled && D(a.amount || '0').gt(0))) ||
      Boolean(pool.pauseDcaDuringShortfall);
    if (!hasActiveOwn) return null;
    const res = analyzeKillLineAndRescue(ledger, prePeriod, entries, {
      pool,
      idealPeriods: [],
      realOffers: [],
      baseCalc: {
        paramsHash: run.paramsHash,
        columns,
        events,
        monthlyViews,
        identityCheck: run.identityCheck,
        summary,
      },
    });
    if (!res.ownBuffer.activated || D(res.ownBuffer.totalCashFreed).lte(0)) return null;
    const sliced =
      activeViewport !== null
        ? res.ownBuffer.calcAfterBuffer.monthlyViews.slice(0, activeViewport + 1)
        : res.ownBuffer.calcAfterBuffer.monthlyViews;
    return infOn
      ? sliced.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
        }))
      : sliced;
  }, [ledger, prePeriod, entries, run, columns, events, monthlyViews, summary, activeViewport, infOn, infRate]);

  const displayFinalRaw = hasInvestments
    ? summary.finalNetWorth ?? summary.finalBalance
    : probabilityReport.hasBranches
      ? probabilityReport.expectedFinalBalance
      : summary.finalBalance;
  const displayFinalShown = infOn
    ? deflateByInflation(displayFinalRaw, ledger.horizonMonths, infRate)
    : displayFinalRaw;
  const displayInvEndingShown =
    invSummary && infOn
      ? deflateByInflation(invSummary.totalEndingBalance, ledger.horizonMonths, infRate)
      : invSummary?.totalEndingBalance ?? '0';

  const horizonOptions = useMemo(() => {
    const set = new Set(HORIZON_PRESETS);
    set.add(ledger.horizonMonths);
    return Array.from(set)
      .sort((a, b) => a - b)
      .map((m) => ({
        value: String(m),
        label: m >= 12 && m % 12 === 0 ? `${m} 个月 (${m / 12}年)` : `${m} 个月`,
      }));
  }, [ledger.horizonMonths]);

  const hasBranches = probabilityReport.hasBranches;
  const hasChoices = probabilityReport.hasChoiceBranches;
  const hasChances = probabilityReport.hasChanceBranches;
  const isDecisionOnly = hasChoices && !hasChances;
  const highlightedBranch =
    hasBranches && highlightedBranchId
      ? probabilityReport.branches.find((b) => b.id === highlightedBranchId) ?? null
      : null;

  const conservativeBranch =
    isDecisionOnly && probabilityReport.branches.length > 0
      ? probabilityReport.branches[probabilityReport.branches.length - 1]
      : null;

  const displayMinAvail = highlightedBranch
    ? highlightedBranch.minAvailableBuffer
    : isDecisionOnly
      ? probabilityReport.pessimisticMinAvailableBuffer
      : hasBranches
        ? probabilityReport.expectedMinAvailableBuffer
        : summary.globalMinAvailableBuffer;

  const isWeightedHero = hasBranches && !highlightedBranch && !isDecisionOnly;
  const displayMinBalance = highlightedBranch
    ? highlightedBranch.minBalance
    : isDecisionOnly && conservativeBranch
      ? conservativeBranch.minBalance
      : isWeightedHero
        ? D(displayMinAvail).plus(D(summary.reserveAmount)).toFixed(2)
        : summary.globalMinBalance;
  const displayMinDate = highlightedBranch
    ? highlightedBranch.minDate
    : isDecisionOnly && conservativeBranch
      ? conservativeBranch.minDate
      : summary.globalMinDate;
  const displayMinMv =
    monthlyViews.find((mv) => mv.startDate <= displayMinDate && displayMinDate <= mv.endDate) ??
    monthlyViews[summary.globalMinPeriodIndex] ??
    null;
  const displayMinIsIntradayDip = Boolean(
    displayMinMv &&
      D(displayMinMv.minIntradayBalance).lt(D(displayMinMv.closingBalance).minus('0.5')),
  );
  const isBufferSafe = D(displayMinAvail).gte(0);
  const autoKill = useMemo(
    () => computeAutoKillLine(entries, monthlyViews, ledger.liquidityPool),
    [entries, monthlyViews, ledger.liquidityPool],
  );
  const killBreachFloor = D(autoKill.breachFloor);
  const hitsKillLine =
    D(summary.globalMinBalance).lt(killBreachFloor.minus('0.005')) ||
    summary.firstNegativeDate !== null;
  const nextTp = summary.turningPoints[0] ?? null;

  const maxRelease = summary.turningPoints.reduce(
    (max, tp) => Math.max(max, D(tp.releasedAmount).toNumber()),
    1,
  );

  // Separate explicit Choice entries (Do vs Skip) from Stochastic Probability entries (1-99%)
  const choiceEntries = useMemo(
    () =>
      entries.filter(
        (e) => e.isActive && e.kind !== 'reserve' && resolveEntryBranchMode(e) === 'choice',
      ),
    [entries],
  );

  const probEntries = useMemo(
    () =>
      entries.filter(
        (e) => e.isActive && e.kind !== 'reserve' && resolveEntryBranchMode(e) === 'probability',
      ),
    [entries],
  );

  // Deterministic entries eligible to turn into a Choice or Probability branch in 1 click
  const convertibleEntries = useMemo(
    () =>
      entries.filter(
        (e) => e.isActive && e.kind !== 'reserve' && resolveEntryBranchMode(e) === 'certain',
      ),
    [entries],
  );

  const activeNonReserveCount = entries.filter(
    (e) => e.isActive && e.kind !== 'reserve',
  ).length;

  const debtRoadmap = useMemo(
    () =>
      analyzeDebtPayoffRoadmap(ledger, prePeriod, entries, {
        paramsHash: run.paramsHash,
        columns,
        events,
        monthlyViews,
        identityCheck: run.identityCheck,
        summary,
      }),
    [ledger, prePeriod, entries, run.paramsHash, columns, events, monthlyViews, run.identityCheck, summary],
  );
  const topHighDebtOffer = useMemo(
    () =>
      debtRoadmap.items.find(
        (d) => d.isHighInterest && d.earliestSafePayoffMonth && d.earliestSafeInterestSaved,
      ) ?? null,
    [debtRoadmap],
  );

  // Forward-looking safe resignation window (3-month job-switch gap, deferred + shared LRU cache!)
  const resignWindowKey =
    activeNonReserveCount > 0 ? `resign:${overviewLedgerFp}:3:0:0:1` : null;
  const { data: resignationWindow } = useDeferredCompute(resignWindowKey, () =>
    analyzeResignationWindow(ledger, prePeriod, entries, { gapMonths: 3, baseCalc }),
  );

  const wealthGoalPoint = useMemo(
    () =>
      ledger.wealthGoal ? resolveWealthGoalTargetMonth(ledger, prePeriod, ledger.wealthGoal) : null,
    [ledger, prePeriod],
  );

  // Live Inline What-If Spend Overlay (draws dashed comparison line directly on main balance chart!)
  const inlineWhatIf = useMemo(() => {
    const clean = whatIfAmount.trim();
    if (!clean || Number.isNaN(Number(clean)) || Number(clean) <= 0) return null;
    const spendAmt = D(clean);
    const dt = whatIfDate || ledger.startDate;
    const synthetic: Entry = {
      id: '__inline_what_if__',
      ledgerId: ledger.id,
      code: 'inline_what_if',
      kind: 'oneoff',
      name: `临时试算支出`,
      source: '',
      isActive: true,
      confirmedStatus: 'assumed',
      branchMode: 'certain',
      probability: 100,
      altAmount: null,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 9999,
      payload: {
        subKind: 'other',
        amount: spendAmt.toFixed(2),
        date: dt,
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
      },
      createdAt: ledger.createdAt,
      updatedAt: ledger.updatedAt,
    };
    const calc = calculateCashflow(ledger, prePeriod, [...entries, synthetic]);
    const sliced =
      activeViewport !== null
        ? calc.monthlyViews.slice(0, activeViewport + 1)
        : calc.monthlyViews;
    const views = infOn
      ? sliced.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
          endingNetWorth: deflateByInflation(
            mv.endingNetWorth ?? mv.closingBalance,
            mv.periodIndex,
            infRate,
          ),
        }))
      : sliced;
    return {
      amount: spendAmt.toFixed(2),
      date: dt,
      views,
      minAvailAfter: calc.summary.globalMinAvailableBuffer,
      hitsZero: calc.summary.firstNegativeDate !== null,
      breachesReserve: D(calc.summary.globalMinAvailableBuffer).lt(0),
      synthetic,
    };
  }, [whatIfAmount, whatIfDate, ledger, prePeriod, entries, activeViewport, infOn, infRate]);

  const chartStressSeries = useMemo(() => {
    if (!showStressBand) return null;
    const maxLen = activeViewport !== null ? activeViewport + 1 : globalSnapshot.stressSeries.length;
    return globalSnapshot.stressSeries.slice(0, maxLen);
  }, [showStressBand, activeViewport, globalSnapshot.stressSeries]);

  const chartPensionOverlayValues = useMemo(() => {
    if (!showPensionLine || !globalSnapshot.hasPensionEntries) return null;
    return chartMonthlyViews.map((mv) => toChartNumber(mv.endingPensionBalance ?? '0'));
  }, [showPensionLine, globalSnapshot.hasPensionEntries, chartMonthlyViews]);

  const pureBaseOverlayViews = useMemo<MonthlyView[] | null>(() => {
    if (
      !showPureBaseOverlay ||
      !planGroupsAnalysis?.hasPlanGroups ||
      !planGroupsAnalysis.pureBaseCalc ||
      (planGroupsAnalysis.combined?.includedGroupCount ?? 0) === 0
    ) {
      return null;
    }
    const sliced =
      activeViewport !== null
        ? planGroupsAnalysis.pureBaseCalc.monthlyViews.slice(0, activeViewport + 1)
        : planGroupsAnalysis.pureBaseCalc.monthlyViews;
    return infOn
      ? sliced.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
          endingNetWorth: deflateByInflation(
            mv.endingNetWorth ?? mv.closingBalance,
            mv.periodIndex,
            infRate,
          ),
        }))
      : sliced;
  }, [showPureBaseOverlay, planGroupsAnalysis, activeViewport, infOn, infRate]);

  const safePct = probabilityReport.safeProbabilityPct;
  const earliestRetireAge = globalSnapshot.retirement.reversePlan.earliestSafeRetireAge;

  // Build Retirement & Pension milestones falling inside the active ledger horizon so they plot directly on the main chart!
  const retirementChartMilestones = useMemo<ChartMilestone[]>(() => {
    const out: ChartMilestone[] = [];
    const rIn = globalSnapshot.retirement.input;
    const curAge = rIn.currentAge;
    const maxP = monthlyViews.length - 1;
    const addAgeMs = (
      age: number | null,
      kind: 'retirement_safe' | 'retirement_target' | 'pension_claim',
      title: string,
      subtitle: string,
    ) => {
      if (age === null || age <= curAge) return;
      const pIdx = Math.round((age - curAge) * 12);
      if (pIdx < 1 || pIdx > maxP) return;
      const mv = monthlyViews[pIdx];
      if (!mv) return;
      out.push({
        id: `ms-${kind}-${pIdx}`,
        periodIndex: pIdx,
        monthKey: mv.monthKey,
        date: mv.startDate,
        kind,
        title,
        subtitle,
      });
    };
    addAgeMs(
      earliestRetireAge,
      'retirement_safe',
      `可停工 ${earliestRetireAge}岁`,
      `预计 ${earliestRetireAge}岁起资产与养老金可维持至 90 岁`,
    );
    if (rIn.retireAge !== earliestRetireAge) {
      addAgeMs(
        rIn.retireAge,
        'retirement_target',
        `计划退休 ${rIn.retireAge}岁`,
        `预设退休年龄（可月领 ${fmtRetireAmt(globalSnapshot.retirement.atRetire.sustainableMonthlyToday)}）`,
      );
    }
    addAgeMs(
      rIn.pensionStartAge,
      'pension_claim',
      `领养老金 ${rIn.pensionStartAge}岁`,
      `预计开始领取养老金 ${fmtRetireAmt(globalSnapshot.retirement.pension.estimatedMonthlyToday)}/月`,
    );
    return out;
  }, [globalSnapshot.retirement, earliestRetireAge, monthlyViews, fmtRetireAmt]);

  const showKillLegend = D(autoKill.killLineAmount).gt(0) || summary.firstNegativeDate !== null;

  const { primaryMilestones, overflowMilestones } = useMemo(() => {
    const all = summary.milestones ?? [];
    if (all.length <= 2) return { primaryMilestones: all, overflowMilestones: [] as typeof all };
    const picked: typeof all = [];
    const pickFirst = (pred: (m: (typeof all)[number]) => boolean) => {
      const found = all.find((m) => !picked.includes(m) && pred(m));
      if (found) picked.push(found);
    };
    pickFirst((m) => m.kind === 'min_cash');
    pickFirst((m) => m.kind === 'debt_free');
    if (picked.length < 2) pickFirst((m) => m.kind === 'investment_goal' || m.kind === 'withdrawal_start');
    if (picked.length < 2) pickFirst((m) => m.kind === 'loan_settled' || m.kind === 'turning_point');
    if (picked.length < 2) pickFirst(() => true);
    return {
      primaryMilestones: picked,
      overflowMilestones: all.filter((m) => !picked.includes(m)),
    };
  }, [summary.milestones]);

  return (
    <div className="space-y-3">
      {/* Unified Living Timeline Header: 1-Sentence Verdict + Inline View Switch (走势 | 日历 | 明细) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              hitsKillLine
                ? 'bg-rose-500'
                : !isBufferSafe
                  ? 'bg-amber-500'
                  : 'bg-teal-500'
            }`}
          />
          <span className="truncate font-medium">
            {hitsKillLine
              ? `预警：${summary.globalMinDate} 将触及现金底线，点下方红点查看缓冲方案`
              : !isBufferSafe
                ? `注意：${summary.globalMinDate} 余额低于应急备用金，其余月份平稳运行`
                : earliestRetireAge !== null
                  ? `未来 ${ledger.horizonMonths} 个月安全运行 · 预计 ${earliestRetireAge}岁 起可安全停工维持`
                  : `未来 ${ledger.horizonMonths} 个月安全运行 · 全程守住备用金底线`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <SegmentedTabs
            variant="nav"
            value={canvasMode}
            onChange={setCanvasMode}
            items={[
              { id: 'chart', label: '走势', icon: <Activity className="h-3.5 w-3.5" /> },
              { id: 'timeline', label: '日历', icon: <CalendarDays className="h-3.5 w-3.5" /> },
              { id: 'table', label: '明细', icon: <Table2 className="h-3.5 w-3.5" /> },
            ]}
          />
          {onOpenPoster && (
            <button
              type="button"
              onClick={() => (onOpenFateQuiz ? onOpenFateQuiz('ledger') : onOpenPoster())}
              title="生成脱敏命运签与财务体检海报"
              className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200/90 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ImageDown className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span className="hidden sm:inline">晒图</span>
            </button>
          )}
        </div>
      </div>

      {/* Non-destructive Modular Plan Group Exclusion Bar + Kill-Line Safety Alert (Works across Chart, Calendar & Table!) */}
      {(ledger.planGroups ?? []).length > 0 && onToggleExcludeGroup && (
        <PlanGroupFilterBar
          planGroups={ledger.planGroups ?? []}
          excludedGroupIds={excludedGroupIds}
          onToggleExcludeGroup={onToggleExcludeGroup}
          onResetExcluded={onResetExcludedGroups}
          analysis={planGroupsAnalysis}
          showPureBaseOverlay={showPureBaseOverlay}
          onTogglePureBaseOverlay={() => {
            setShowPureBaseOverlay((v) => !v);
            if (canvasMode !== 'chart') setCanvasMode('chart');
            if (chartDim !== 'panorama' && chartDim !== 'balance') setChartDim('panorama');
          }}
          onJumpToDate={onJumpToDate}
        />
      )}

      {/* Inline Calendar View (same ledger timeline!) */}
      {canvasMode === 'timeline' && (
        <Suspense
          fallback={
            <div className="surface-card rounded-2xl p-10 text-center text-xs text-zinc-400">
              正在载入视图...
            </div>
          }
        >
          <DayTimelineView
            runData={runData}
            selectedDate={selectedDate || ledger.startDate}
            dailyExpenses={ledger.dailyExpenses ?? []}
            readOnly={readOnly}
            onSelectDate={(d) => onSelectDate?.(d)}
            onAddDailyExpense={onAddDailyExpense}
            onDeleteDailyExpense={onDeleteDailyExpense}
          />
        </Suspense>
      )}

      {/* Inline Monthly Table View (same ledger timeline!) */}
      {canvasMode === 'table' && (
        <Suspense
          fallback={
            <div className="surface-card rounded-2xl p-10 text-center text-xs text-zinc-400">
              正在载入视图...
            </div>
          }
        >
          <MonthlyTableView
            runData={runData}
            birthDate={ledger.birthDate}
            onExportCsv={onExportCsv ?? (() => {})}
            onExportExcel={onExportExcel}
            onExportPdf={onExportPdf}
            onExportReadOnlyHtml={onExportReadOnlyHtml}
            onJumpToDate={(d) => {
              onSelectDate?.(d);
              setCanvasMode('timeline');
            }}
          />
        </Suspense>
      )}

      {canvasMode === 'chart' && (
        <>
      {/* Compact Daily Spending Budget-Pool Strip (Slim 1-line capsule by default + Monthly Review & Calibration!) */}
      <DailyBudgetBar
        ledger={ledger}
        prePeriod={prePeriod}
        entries={entries}
        readOnly={readOnly}
        onAddDailyExpense={onAddDailyExpense}
        onDeleteDailyExpense={onDeleteDailyExpense}
        onSetDailyBudgetOverride={onSetDailyBudgetOverride}
        onCalibrateLivingBudget={onCalibrateLivingBudget}
        onOpenPrePeriodEditor={onSelectPrePeriod}
        onJumpToDate={onJumpToDate}
      />

      {/* Guided Quick-Start Banner when a brand-new user has 0 income/expense entries yet */}
      {activeNonReserveCount === 0 && !readOnly && (
        <section className="hero-ambient surface-card rounded-2xl p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>账本已就绪</span>
              </div>
              <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-100">
                记下你的第一笔收入或固定开支，走势图与压力节点会立即生成
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '+ 收入入账', kind: 'income' as EntryKind },
                { label: '+ 日常固定', kind: 'recurring' as EntryKind },
                { label: '+ 分期还款', kind: 'liability' as EntryKind },
                { label: '+ 单笔计划', kind: 'oneoff' as EntryKind },
                { label: '+ 定投理财', kind: 'investment' as EntryKind },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => onAddEntry(btn.kind)}
                  className="btn-press rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== Wide-Screen 12-Col Main Bento Row (8 + 4) ==================== */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left 8 cols: Hero Balance + Branch Fan Trajectory Chart */}
        <section className="hero-ambient surface-card overflow-hidden rounded-2xl lg:col-span-8 flex flex-col">
          <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 px-5 py-3.5 xl:flex-row xl:items-end dark:border-zinc-800/80">
            {/* Primary Hero Metric */}
            <div className="flex flex-col items-start">
            <button
              type="button"
              onClick={() => onJumpToDate(displayMinDate)}
              className="-m-2 rounded-xl p-2 text-left transition-colors duration-150 hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {highlightedBranch
                    ? '选中方案最紧日可花'
                    : isDecisionOnly
                      ? '保守方案最紧日可花'
                      : hasBranches
                        ? '最紧日还可花（加权）'
                        : '最紧日还可花'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    isDecisionOnly && !highlightedBranch
                      ? 'bg-violet-50 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300'
                      : isBufferSafe
                        ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isDecisionOnly && !highlightedBranch
                        ? 'bg-violet-600 dark:bg-violet-400'
                        : isBufferSafe
                          ? 'bg-teal-600 dark:bg-teal-400'
                          : 'bg-rose-600'
                    }`}
                  />
                  {highlightedBranch
                    ? isBufferSafe
                      ? t('safe')
                      : t('belowReserve')
                    : isDecisionOnly
                      ? `${probabilityReport.branchCount} 抉择方案`
                      : hasBranches
                        ? `达标概率 ${safePct}%`
                        : isBufferSafe
                          ? t('safe')
                          : t('belowReserve')}
                </span>
              </div>

              <div className="mt-2">
                <Money
                  value={displayMinAvail}
                  animate
                  className={`text-[38px] leading-none font-semibold ${
                    isBufferSafe
                      ? 'text-zinc-900 dark:text-zinc-50'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                />
              </div>

              <div className="mt-2 space-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>
                    {displayMinIsIntradayDip
                      ? `最紧日 ${displayMinDate}（盘中低谷）`
                      : `最紧日 ${displayMinDate}`}
                  </span>
                  <span className="text-zinc-300 dark:text-zinc-700">·</span>
                  {D(summary.reserveAmount).gt(0) ? (
                    <span>
                      {isWeightedHero
                        ? `加权账面 ${fmtMoney(displayMinBalance)} − 备用金 ${fmtMoney(summary.reserveAmount)}`
                        : `当日账面 ${fmtMoney(displayMinBalance)} − 备用金 ${fmtMoney(summary.reserveAmount)}`}
                    </span>
                  ) : (
                    <span>
                      {isWeightedHero
                        ? `加权账面 ${fmtMoney(displayMinBalance)}（未设备用金）`
                        : `当日账面最低 ${fmtMoney(displayMinBalance)}（未设备用金）`}
                    </span>
                  )}
                </div>
                {hasBranches && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <span>{isDecisionOnly ? '保守方案' : '悲观分支'}</span>
                      <strong className="font-semibold text-rose-600 dark:text-rose-400">
                        {fmtMoney(probabilityReport.pessimisticMinAvailableBuffer)}
                      </strong>
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span>{isDecisionOnly ? '最优方案' : '乐观分支'}</span>
                      <strong className="font-semibold text-teal-700 dark:text-teal-400">
                        {fmtMoney(probabilityReport.optimisticMinAvailableBuffer)}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            </button>

            {(hitsKillLine || !isBufferSafe) && onOpenKillLineRescue && (
              <button
                type="button"
                onClick={onOpenKillLineRescue}
                className={`btn-press mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  hitsKillLine
                    ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/35'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35'
                }`}
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                <span>
                  {hitsKillLine ? '触及斩杀线 · 查看公积金与融资缓冲方案' : '触及备用金 · 查看流动性缓冲方案'}
                </span>
                <ChevronRight className="h-3 w-3" />
              </button>
            )}
            </div>

            {/* Secondary Inline KPIs */}
            <div className="grid grid-cols-3 gap-5 border-t border-zinc-100 pt-4 xl:border-t-0 xl:border-l xl:pl-6 xl:pt-0 dark:border-zinc-800/80">
              <button
                type="button"
                onClick={onSelectPrePeriod}
                className="-m-1.5 rounded-xl p-1.5 text-left transition-colors duration-150 hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.04]"
              >
                <div className="text-[11px] font-medium text-zinc-400">首薪账单后</div>
                <div className="mt-1">
                  <Money
                    value={cp.jan5AfterBills}
                    animate
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                  {`过渡期 ${fmtMoney(summary.prePeriodSpent)}`}
                </div>
              </button>

              <button
                type="button"
                onClick={() => nextTp && onJumpToDate(`${nextTp.monthKey}-05`)}
                className="-m-1.5 rounded-xl p-1.5 text-left transition-colors duration-150 hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.04]"
              >
                <div className="text-[11px] font-medium text-zinc-400">
                  {nextTp ? `下个释放点 · ${nextTp.periodIndex}月` : '下个释放点'}
                </div>
                <div className="mt-1">
                  {nextTp ? (
                    <Money
                      value={nextTp.releasedAmount}
                      showPlus
                      animate
                      className="text-base font-semibold text-teal-700 dark:text-teal-400"
                    />
                  ) : (
                    <span className="text-base font-semibold text-zinc-300 dark:text-zinc-700">
                      —
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                  {nextTp ? `月余 ${fmtDelta(nextTp.monthlyNetAfter)}` : '暂无分期到期'}
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenLedger}
                className="-m-1.5 rounded-xl p-1.5 text-left transition-colors duration-150 hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.04]"
              >
                <div className="text-[11px] font-medium text-zinc-400">
                  {hasInvestments
                    ? `${ledger.horizonMonths} 月期末净资产${infOn ? ' (现值)' : ''}`
                    : `${ledger.horizonMonths} 月期末${infOn ? ' (现值)' : ''}`}
                </div>
                <div className="mt-1">
                  <Money
                    value={displayFinalShown}
                    animate
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                  {hasInvestments && invSummary
                    ? `含投资 ${fmtMoney(displayInvEndingShown)}`
                    : `月结余 ${fmtDelta(cp.steadyMonthlySurplusFirst12)}`}
                </div>
              </button>
            </div>
          </div>

          {/* Multi-Dimension Chart Header: Sliding Switcher + Horizon + Inflation + Viewport Zoom */}
          <div className="flex flex-1 flex-col px-4 pt-2.5 pb-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2">
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedTabs
                  variant="nav"
                  value={chartDim}
                  onChange={setChartDim}
                  items={[
                    { id: 'panorama', label: '全貌' },
                    { id: 'balance', label: hasBranches ? `余额 (${probabilityReport.branchCount})` : '余额' },
                    { id: 'pension', label: '养老金' },
                    { id: 'cashflow', label: '收支' },
                    { id: 'breakdown', label: '去向' },
                  ]}
                />

                {!readOnly && chartDim !== 'pension' && (
                  <Select
                    size="sm"
                    variant="subtle"
                    className="w-[108px]"
                    value={String(ledger.horizonMonths)}
                    onChange={(v) => onUpdateHorizon(Number(v))}
                    options={horizonOptions}
                  />
                )}

                {/* Unified Chart Overlay Menu (Active overlays stay visible as removable pills; inactive tuck neatly inside!) */}
                {chartDim !== 'pension' && (
                  <div className="relative flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOverlayMenuOpen((v) => !v)}
                      className={`btn-press inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium ${
                        overlayMenuOpen
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-zinc-100/85 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:bg-zinc-800/85 dark:text-zinc-300 dark:hover:text-zinc-100'
                      }`}
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                      <span>图面叠加</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-150 ${overlayMenuOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {/* Active overlay pills remain 1-click toggleable directly on the toolbar */}
                    {infOn && (
                      <button
                        type="button"
                        onClick={() => updatePrefs({ inflationEnabled: false })}
                        className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-amber-100 px-2 text-[11px] font-medium text-amber-900 ring-1 ring-amber-300/80 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40"
                      >
                        <Flame className="h-3 w-3" />
                        <span>{`现值 (-${infRate}%)`}</span>
                        <X className="h-3 w-3 opacity-70" />
                      </button>
                    )}
                    {showStressBand && (chartDim === 'panorama' || chartDim === 'balance') && (
                      <button
                        type="button"
                        onClick={() => setShowStressBand(false)}
                        className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-violet-100 px-2 text-[11px] font-medium text-violet-900 ring-1 ring-violet-300/80 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-500/40"
                      >
                        <Dice5 className="h-3 w-3" />
                        <span>{globalSnapshot.hasCashFluctuation ? '抗压 · 含浮动' : '抗压'}</span>
                        <X className="h-3 w-3 opacity-70" />
                      </button>
                    )}
                    {showPensionLine && chartDim === 'balance' && globalSnapshot.hasPensionEntries && (
                      <button
                        type="button"
                        onClick={() => setShowPensionLine(false)}
                        className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-sky-100 px-2 text-[11px] font-medium text-sky-900 ring-1 ring-sky-300/80 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/40"
                      >
                        <TrendingUp className="h-3 w-3" />
                        <span>养老金线</span>
                        <X className="h-3 w-3 opacity-70" />
                      </button>
                    )}
                    {unexpectedAnalysis.active && chartDim === 'balance' && (
                      <button
                        type="button"
                        onClick={handleToggleUnexpectedButton}
                        className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-amber-100 px-2 text-[11px] font-medium text-amber-900 ring-1 ring-amber-300/80 tabular-nums dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40"
                      >
                        <Umbrella className="h-3 w-3" />
                        <span>{`意外 -${fmtMoney(unexpectedAnalysis.monthlyAmount)}/月`}</span>
                      </button>
                    )}

                    {overlayMenuOpen && (
                      <>
                        <div
                          onClick={() => setOverlayMenuOpen(false)}
                          className="fixed inset-0 z-30"
                        />
                        <div className="animate-pop-in surface-elevated absolute top-9 left-0 z-40 w-56 space-y-1 rounded-xl border border-zinc-200/90 p-1.5 text-xs shadow-xl dark:border-zinc-700/90">
                          <button
                            type="button"
                            onClick={() => {
                              updatePrefs({ inflationEnabled: !infOn });
                              setOverlayMenuOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Flame className="h-3.5 w-3.5 text-amber-500" />
                              <span>{`通胀折现 (-${infRate}%)`}</span>
                            </span>
                            <span className={`text-[10px] font-bold ${infOn ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-400'}`}>
                              {infOn ? '已开' : '关闭'}
                            </span>
                          </button>

                          {(chartDim === 'panorama' || chartDim === 'balance') && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowStressBand((v) => !v);
                                setOverlayMenuOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Dice5 className="h-3.5 w-3.5 text-violet-500" />
                                <span>{globalSnapshot.hasCashFluctuation ? '抗压波动带 · 含浮动' : '抗压波动带 (500次)'}</span>
                              </span>
                              <span className={`text-[10px] font-bold ${showStressBand ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-400'}`}>
                                {showStressBand ? '已开' : '关闭'}
                              </span>
                            </button>
                          )}

                          {chartDim === 'balance' && (
                            <button
                              type="button"
                              onClick={() => {
                                handleToggleUnexpectedButton();
                                setOverlayMenuOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Umbrella className="h-3.5 w-3.5 text-amber-600" />
                                <span>意外支出冗余</span>
                              </span>
                              <span className={`text-[10px] font-bold ${unexpectedAnalysis.active ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-400'}`}>
                                {unexpectedAnalysis.active ? '已开' : '关闭'}
                              </span>
                            </button>
                          )}

                          {chartDim === 'balance' && globalSnapshot.hasPensionEntries && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowPensionLine((v) => !v);
                                setOverlayMenuOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <span className="inline-flex items-center gap-2">
                                <TrendingUp className="h-3.5 w-3.5 text-sky-500" />
                                <span>叠加养老金曲线</span>
                              </span>
                              <span className={`text-[10px] font-bold ${showPensionLine ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-400'}`}>
                                {showPensionLine ? '已开' : '关闭'}
                              </span>
                            </button>
                          )}

                          {(chartDim === 'panorama' || chartDim === 'balance') && planGroupsAnalysis?.hasPlanGroups && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowPureBaseOverlay((v) => !v);
                                setOverlayMenuOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Layers className="h-3.5 w-3.5 text-sky-500" />
                                <span>纯基础底盘对比线</span>
                              </span>
                              <span className={`text-[10px] font-bold ${showPureBaseOverlay ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-400'}`}>
                                {showPureBaseOverlay ? '已开' : '关闭'}
                              </span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                {viewportOptions.length > 0 && chartDim !== 'breakdown' && (
                  <div className="inline-flex items-center gap-0.5 rounded-lg bg-zinc-100/80 p-0.5 text-[10px] dark:bg-zinc-900">
                    {viewportOptions.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setViewportMonths(m)}
                        className={`rounded-md px-1.5 py-0.5 font-medium transition-colors ${
                          activeViewport === m
                            ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                            : 'text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                        }`}
                      >
                        {`前${m / 12}年`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setViewportMonths(null)}
                      className={`rounded-md px-1.5 py-0.5 font-medium transition-colors ${
                        activeViewport === null
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                          : 'text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      全程
                    </button>
                  </div>
                )}

                {chartDim === 'balance' && hasBranches && (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 bg-zinc-900 dark:bg-zinc-100" />
                      {t('expectedLine')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 border-t-2 border-dashed border-teal-600 dark:border-teal-400" />
                      {t('optimisticLine')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 border-t-2 border-dashed border-rose-600 dark:border-rose-400" />
                      {t('pessimisticLine')}
                    </span>
                  </>
                )}
                {chartDim === 'balance' && !hasBranches && (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 bg-zinc-900 dark:bg-zinc-100" />
                      账面余额
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px] border border-teal-700/50 bg-teal-600/30" />
                      可花余额
                    </span>
                  </>
                )}
                {chartDim === 'balance' && unexpectedAnalysis.active && (
                  <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                    <span className="h-[2px] w-3 border-t-2 border-dashed border-amber-500" />
                    <span>意外冗余后</span>
                  </span>
                )}
                {chartDim === 'balance' && ownPoolChartViews && (
                  <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300">
                    <span className="h-[2px] w-3 border-t-2 border-dashed border-violet-500" />
                    <span>含自有缓冲</span>
                  </span>
                )}
                {chartDim === 'balance' && !inlineWhatIf && pureBaseOverlayViews && (
                  <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
                    <span className="h-[2px] w-3 border-t-2 border-dashed border-sky-500" />
                    <span>纯基础底盘（不含规划组）</span>
                  </span>
                )}
                {chartDim === 'balance' && showKillLegend && (
                  <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <span className="h-[2px] w-3 bg-rose-500" />
                    <span>{D(autoKill.killLineAmount).gt(0) ? '斩杀线' : '断流线'}</span>
                  </span>
                )}
                {chartDim === 'balance' && (summary.cashDips?.some((d) => d.highlighted) ?? false) && (
                  <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <span className="h-2 w-2 rounded-full border-2 border-rose-500 bg-white dark:bg-zinc-950" />
                    <span>下探拐点</span>
                  </span>
                )}
                {chartDim === 'panorama' && (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 bg-zinc-900 dark:bg-zinc-100" />
                      总资产
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px] bg-teal-600/50" />
                      现金
                    </span>
                    {hasInvestments && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-[2px] bg-violet-500/60" />
                        投资市值
                      </span>
                    )}
                    {pureBaseOverlayViews && (
                      <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
                        <span className="h-[2px] w-3 border-t-2 border-dashed border-sky-500" />
                        <span>纯基础底盘</span>
                      </span>
                    )}
                    {(summary.cashDips?.some((d) => d.highlighted) ?? false) && (
                      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                        <span className="h-2 w-2 rounded-full border-2 border-rose-500 bg-white dark:bg-zinc-950" />
                        <span>下探拐点</span>
                      </span>
                    )}
                  </>
                )}
                {chartDim === 'cashflow' && (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px] bg-teal-600/80" />
                      进账
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px] bg-rose-500/75" />
                      支出
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 bg-zinc-900 dark:bg-zinc-100" />
                      净结余
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Expandable Unexpected Friction Buffer Control Bar */}
            {(showUnexpectedBar || unexpectedAnalysis.active) && (
              <div className="mx-2 mb-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-200/85 bg-amber-50/55 px-3 py-2 text-[11px] dark:border-amber-500/25 dark:bg-amber-500/10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-900 dark:text-amber-200">
                    <Umbrella className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    <span>意外支出冗余</span>
                  </span>

                  <div className="inline-flex rounded-lg bg-white/90 p-0.5 ring-1 ring-amber-200/80 dark:bg-zinc-900/80 dark:ring-amber-500/30">
                    <button
                      type="button"
                      onClick={() => commitUnexpected({ enabled: true, mode: 'pct_living' })}
                      className={`rounded-md px-2 py-0.5 font-medium transition ${
                        activeUnexpectedCfg.mode === 'pct_living'
                          ? 'bg-amber-600 text-white'
                          : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      按生活费 %
                    </button>
                    <button
                      type="button"
                      onClick={() => commitUnexpected({ enabled: true, mode: 'fixed' })}
                      className={`rounded-md px-2 py-0.5 font-medium transition ${
                        activeUnexpectedCfg.mode === 'fixed'
                          ? 'bg-amber-600 text-white'
                          : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      每月固定额
                    </button>
                  </div>

                  {activeUnexpectedCfg.mode === 'pct_living' ? (
                    <div className="flex flex-wrap items-center gap-1 tabular-nums">
                      {['10', '15', '20', '30'].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            commitUnexpected({ enabled: true, mode: 'pct_living', pctOfLiving: pct })
                          }
                          className={`rounded-md px-2 py-0.5 font-semibold transition ${
                            activeUnexpectedCfg.enabled && activeUnexpectedCfg.pctOfLiving === pct
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-white/80 text-zinc-600 hover:bg-white dark:bg-zinc-900/60 dark:text-zinc-300'
                          }`}
                        >
                          {`+${pct}%`}
                        </button>
                      ))}
                      {D(unexpectedAnalysis.livingBaseAmount).lte(0) && (
                        <span className="text-[10px] text-amber-700 dark:text-amber-300">
                          当前无生活费条目，请切固定额
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1 tabular-nums">
                      {['300', '500', '800', '1000'].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() =>
                            commitUnexpected({ enabled: true, mode: 'fixed', fixedAmount: amt })
                          }
                          className={`rounded-md px-2 py-0.5 font-semibold transition ${
                            activeUnexpectedCfg.enabled && activeUnexpectedCfg.fixedAmount === amt
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-white/80 text-zinc-600 hover:bg-white dark:bg-zinc-900/60 dark:text-zinc-300'
                          }`}
                        >
                          {`+${fmtMoney(amt)}`}
                        </button>
                      ))}
                      <div className="relative inline-flex items-center">
                        <span className="pointer-events-none absolute left-2 top-1/2 z-10 -translate-y-1/2 text-[10px] text-zinc-400">
                          {currencySymbol}
                        </span>
                        <MoneyMathInput
                          showMathBar={false}
                          value={activeUnexpectedCfg.fixedAmount}
                          onValueChange={(v) =>
                            commitUnexpected({
                              enabled: true,
                              mode: 'fixed',
                              fixedAmount: v,
                            })
                          }
                          placeholder="自定义"
                          className="h-6 w-[84px] rounded-md border border-amber-300/80 bg-white pl-5 pr-1.5 text-[11px] font-semibold tabular-nums focus:outline-none dark:border-amber-500/40 dark:bg-zinc-950"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                  {unexpectedAnalysis.active && (
                    <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
                      <span>含冗余最低可花</span>
                      <strong
                        className={
                          D(unexpectedAnalysis.minAvailAfter).lt(0)
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-800 dark:text-amber-300'
                        }
                      >
                        {fmtMoney(unexpectedAnalysis.minAvailAfter)}
                      </strong>
                      <span className="text-[10px] text-zinc-500">
                        {`(${fmtDelta(unexpectedAnalysis.minAvailDelta)})`}
                      </span>
                    </span>
                  )}

                  {!readOnly &&
                    onSolidifyUnexpectedBuffer &&
                    unexpectedAnalysis.active &&
                    unexpectedAnalysis.syntheticEntry && (
                      <button
                        type="button"
                        onClick={() => {
                          const syn = unexpectedAnalysis.syntheticEntry!;
                          onSolidifyUnexpectedBuffer({
                            kind: syn.kind,
                            name: syn.name,
                            source: syn.source,
                            isActive: true,
                            confirmedStatus: 'assumed',
                            branchMode: 'certain',
                            probability: 100,
                            altAmount: null,
                            effectiveDate: null,
                            endDate: null,
                            notes: syn.notes,
                            payload: syn.payload,
                          });
                          commitUnexpected({ enabled: false });
                          setShowUnexpectedBar(false);
                        }}
                        className="btn-press rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                      >
                        固化为账本条目
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() => {
                      commitUnexpected({ enabled: false });
                      setShowUnexpectedBar(false);
                    }}
                    className="rounded-md px-1.5 py-0.5 text-zinc-500 hover:bg-amber-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-amber-500/20 dark:hover:text-zinc-100"
                  >
                    关闭
                  </button>
                </div>
              </div>
            )}

            {chartDim === 'pension' ? (
              <div className="animate-field-swap flex flex-1 flex-col space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50/70 px-3.5 py-2 text-xs dark:bg-sky-500/10">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums text-zinc-700 dark:text-zinc-200">
                    <span>
                      {`${globalSnapshot.retirement.input.retireAge}岁停工可月领 `}
                      <strong className="font-bold text-sky-700 dark:text-sky-300">
                        {fmtRetireAmt(globalSnapshot.retirement.atRetire.sustainableMonthlyToday)}
                      </strong>
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span>
                      {`${globalSnapshot.retirement.input.pensionStartAge}岁起领养老金 `}
                      <strong className="font-semibold text-teal-700 dark:text-teal-300">
                        {fmtRetireAmt(globalSnapshot.retirement.pension.estimatedMonthlyToday)}
                      </strong>
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span>
                      {`90岁存活胜率 ${globalSnapshot.retirement.survival.monteCarlo.survivalRatePct}%`}
                    </span>
                  </div>
                  {onOpenRetirement && (
                    <button
                      type="button"
                      onClick={onOpenRetirement}
                      className="btn-press inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      <span>调整岁数与社保反推</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div className="relative flex-1 min-h-[305px]">
                  <div className="absolute inset-0">
                    <PensionTrajectoryChart report={globalSnapshot.retirement} height="100%" />
                  </div>
                </div>
              </div>
            ) : chartDim === 'breakdown' ? (
              <div
                key={`breakdown-${activeViewport ?? 'all'}`}
                className="animate-field-swap flex flex-1 flex-col justify-center min-h-[345px]"
              >
                <ExpenseBreakdownChart
                  monthlyViews={chartMonthlyViews}
                  columns={columns}
                  horizonMonths={activeViewport ?? ledger.horizonMonths}
                  height={345}
                />
              </div>
            ) : (
              <div className="relative flex-1 min-h-[345px]">
                <div
                  key={`${chartDim}-${activeViewport ?? 'all'}`}
                  className="animate-field-swap absolute inset-0"
                >
                  {chartDim === 'balance' && (
                    <BalanceCurveChart
                      monthlyViews={chartMonthlyViews}
                      summary={summary}
                      probabilityReport={chartProbReport}
                      highlightedBranchId={highlightedBranchId}
                      unexpectedOverlayViews={unexpectedAnalysis.chartViews}
                      ownPoolOverlayViews={ownPoolChartViews}
                      whatIfOverlayViews={inlineWhatIf?.views ?? pureBaseOverlayViews}
                      whatIfLabel={
                        inlineWhatIf
                          ? `假设花 ${fmtMoney(inlineWhatIf.amount)}`
                          : pureBaseOverlayViews
                            ? '纯基础底盘（不含规划组）'
                            : undefined
                      }
                      pensionOverlayValues={chartPensionOverlayValues}
                      stressBandSeries={chartStressSeries}
                      extraMilestones={retirementChartMilestones}
                      killLineFloor={autoKill.killLineAmount}
                      birthDate={ledger.birthDate}
                      height="100%"
                      onSelectPeriod={handleSelectPeriod}
                    />
                  )}
                  {chartDim === 'panorama' && (
                    <NetWorthWealthChart
                      monthlyViews={chartMonthlyViews}
                      summary={summary}
                      stressBandSeries={chartStressSeries}
                      pureBaseOverlayViews={pureBaseOverlayViews}
                      whatIfOverlayViews={inlineWhatIf?.views ?? null}
                      whatIfLabel={inlineWhatIf ? `假设花 ${fmtMoney(inlineWhatIf.amount)}` : undefined}
                      reserveAmount={summary.reserveAmount}
                      killLineFloor={autoKill.killLineAmount}
                      extraMilestones={retirementChartMilestones}
                      wealthGoalPoint={wealthGoalPoint}
                      birthDate={ledger.birthDate}
                      height="100%"
                      onSelectPeriod={handleSelectPeriod}
                    />
                  )}
                  {chartDim === 'cashflow' && (
                    <MonthlyCashflowBarChart
                      monthlyViews={chartMonthlyViews}
                      birthDate={ledger.birthDate}
                      height="100%"
                      onSelectPeriod={handleSelectPeriod}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Cohesive 2-Part Strip: Key Trajectory Anchors (max 2 + popover) | 4 Life Compass Lenses */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2 dark:border-zinc-800/80">
              {primaryMilestones.length > 0 && (
                <>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-400">
                    <Flag className="h-3 w-3" />
                    <span>节点</span>
                  </span>
                  {primaryMilestones.map((ms) => {
                    const pillStyle =
                      ms.kind === 'min_cash'
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25'
                        : ms.kind === 'investment_goal'
                          ? 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25'
                          : ms.kind === 'withdrawal_start'
                            ? 'bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25'
                            : ms.kind === 'loan_settled'
                              ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25'
                              : 'bg-teal-50 text-teal-800 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25';
                    return (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => setDrilldownPeriod(ms.periodIndex)}
                        title={`${ms.subtitle} · 点击查看当月收支解剖`}
                        className={`btn-press inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${pillStyle}`}
                      >
                        <span>{ms.title}</span>
                        <span className="opacity-70">
                          {ms.periodIndex === 0 ? '过渡期' : `${ms.periodIndex}月`}
                        </span>
                      </button>
                    );
                  })}

                  {overflowMilestones.length > 0 && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowMoreMilestones((v) => !v)}
                        className={`btn-press inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                          showMoreMilestones
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                        }`}
                      >
                        <span>{`+${overflowMilestones.length} 节点`}</span>
                      </button>
                      {showMoreMilestones && (
                        <>
                          <div
                            onClick={() => setShowMoreMilestones(false)}
                            className="fixed inset-0 z-30"
                          />
                          <div className="animate-pop-in surface-elevated absolute bottom-8 left-0 z-40 w-56 space-y-1 rounded-xl border border-zinc-200/90 p-1.5 text-xs shadow-xl dark:border-zinc-700/90">
                            <div className="px-2 py-1 text-[10px] font-semibold text-zinc-400">
                              其他自动轨迹节点（点按解剖）
                            </div>
                            {overflowMilestones.map((ms) => (
                              <button
                                key={ms.id}
                                type="button"
                                onClick={() => {
                                  setShowMoreMilestones(false);
                                  setDrilldownPeriod(ms.periodIndex);
                                }}
                                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                              >
                                <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                                  {ms.title}
                                </span>
                                <span className="shrink-0 text-[10px] text-zinc-400 tabular-nums">
                                  {ms.periodIndex === 0 ? '过渡期' : `第 ${ms.periodIndex} 月`}
                                </span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <span className="mx-0.5 hidden h-3.5 w-px bg-zinc-200 sm:inline-block dark:bg-zinc-800" />
                </>
              )}

              {/* 4 Core Life Compass Lenses: Wealth Goal · Resignation · Early Retire · Resilience */}
              {onOpenWealthGoal && (
                <button
                  type="button"
                  onClick={onOpenWealthGoal}
                  title="设定目标年龄与目标总资产，在全程不断流前提下反推可执行定投节奏"
                  className={`btn-press inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                    wealthGoalPoint
                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  <Target className="h-3 w-3" />
                  <span>
                    {wealthGoalPoint
                      ? wealthGoalPoint.targetAge
                        ? `目标 ${wealthGoalPoint.targetAge}岁 ${fmtCompactMoney(wealthGoalPoint.targetNetWorth)}`
                        : `目标 ${wealthGoalPoint.targetMonthKey} ${fmtCompactMoney(wealthGoalPoint.targetNetWorth)}`
                      : '设目标资产'}
                  </span>
                </button>
              )}

              {resignationWindow && (resignationWindow.canResignNow || resignationWindow.earliestSafeMonthKey) && (
                <button
                  type="button"
                  onClick={() => onOpenDecisionSandbox?.('career_break')}
                  title="系统按当前账本扫描：最早从该月起裸辞空窗 3 个月仍不断流，点击可切换 3/6/12 个月或 N+1 赔偿"
                  className="btn-press inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 tabular-nums dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  <Briefcase className="h-3 w-3" />
                  <span>
                    {resignationWindow.canResignNow
                      ? '随时可离职'
                      : `可安全离职 ${resignationWindow.earliestSafeMonthKey!.slice(2)}`}
                  </span>
                </button>
              )}

              {earliestRetireAge !== null && (
                <button
                  type="button"
                  onClick={() => (onOpenRetirement ? onOpenRetirement() : setChartDim('pension'))}
                  title="系统根据当前账本自动测算：达到该年龄后停工，资产与养老金可维持至 90 岁"
                  className="btn-press inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-800 hover:bg-sky-100 tabular-nums dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                >
                  <TrendingUp className="h-3 w-3" />
                  <span>{`可停工维持 ${earliestRetireAge}岁`}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onOpenStressCheckup ? onOpenStressCheckup() : setShowStressBand((v) => !v)
                }
                title="点击展开 500 次蒙特卡洛随机波动与黑天鹅体检"
                className="btn-press inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-800 hover:bg-violet-100 tabular-nums dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
              >
                <Dice5 className="h-3 w-3" />
                <span>{`抗压 ${globalSnapshot.grade}级 · ${globalSnapshot.runwayDays}天`}</span>
              </button>

              {(hitsKillLine || !isBufferSafe) && onOpenKillLineRescue && (
                <button
                  type="button"
                  onClick={onOpenKillLineRescue}
                  className="btn-press inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-500/20 dark:text-rose-300"
                >
                  <LifeBuoy className="h-3 w-3" />
                  <span>暗礁解危</span>
                </button>
              )}
            </div>

            {/* Inline Live "What-If" Bar (Overlays dashed curve directly on main chart — replaces scattered feature walls!) */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/75 bg-zinc-50/75 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                  <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                  <span>假设花一笔</span>
                </span>
                <div className="relative inline-flex items-center">
                  <span className="pointer-events-none absolute left-2 top-1/2 z-10 -translate-y-1/2 text-[11px] text-zinc-400">
                    {currencySymbol}
                  </span>
                  <MoneyMathInput
                    showMathBar={false}
                    value={whatIfAmount}
                    onValueChange={(v) => {
                      setWhatIfAmount(v);
                      if (chartDim !== 'panorama' && chartDim !== 'balance') setChartDim('panorama');
                    }}
                    placeholder="输入金额或算式"
                    className="h-7 w-[144px] rounded-lg border border-zinc-200 bg-white pl-5 pr-2 text-xs font-semibold tabular-nums focus:border-sky-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <input
                  type="date"
                  value={whatIfDate}
                  onChange={(e) => setWhatIfDate(e.target.value)}
                  className="h-7 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] tabular-nums focus:border-sky-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />

                {inlineWhatIf ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                    <span
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        inlineWhatIf.hitsZero
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          : inlineWhatIf.breachesReserve
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                      }`}
                    >
                      {`假设后最低可花 ${fmtMoney(inlineWhatIf.minAvailAfter)}`}
                    </span>
                    {!readOnly && onSaveInlineWhatIf && (
                      <button
                        type="button"
                        onClick={() => {
                          const s = inlineWhatIf.synthetic;
                          onSaveInlineWhatIf({
                            kind: s.kind,
                            name: `计划支出 (${inlineWhatIf.date})`,
                            source: '',
                            isActive: true,
                            confirmedStatus: 'assumed',
                            branchMode: 'certain',
                            probability: 100,
                            altAmount: null,
                            effectiveDate: null,
                            endDate: null,
                            notes: '',
                            payload: s.payload,
                          });
                          setWhatIfAmount('');
                        }}
                        className="btn-press rounded-md bg-teal-600 px-2 py-0.5 font-semibold text-white hover:bg-teal-700"
                      >
                        记入账本
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setWhatIfAmount('')}
                      className="rounded-md px-1.5 py-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      清除
                    </button>
                  </div>
                ) : (
                  <div className="hidden items-center gap-1 xl:flex">
                    {['3000', '10000'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setWhatIfAmount(amt);
                          if (chartDim !== 'panorama' && chartDim !== 'balance') setChartDim('panorama');
                        }}
                        className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-zinc-500 ring-1 ring-zinc-200/80 hover:text-zinc-900 tabular-nums dark:bg-zinc-950 dark:ring-zinc-800 dark:hover:text-zinc-100"
                      >
                        {`+${fmtMoney(amt)}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quiet Cohesive Deep-Dive Links (Unified Spend+Decision Hub, Zero Duplicate Alerts) */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {(onOpenQuickSpendCheck || onOpenDecisionSandbox) && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenQuickSpendCheck ? onOpenQuickSpendCheck() : onOpenDecisionSandbox?.()
                    }
                    className="btn-press rounded-lg px-2 py-1 font-medium text-zinc-500 hover:bg-white hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    消费/大额沙盘
                  </button>
                )}
                {onOpenKillLineRescue && !hitsKillLine && isBufferSafe && (
                  <button
                    type="button"
                    onClick={onOpenKillLineRescue}
                    className="btn-press rounded-lg px-2 py-1 font-medium text-zinc-500 hover:bg-white hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    防线缓冲
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Right 4 cols: Interactive Decision (Do vs Skip) & Probability Branch Control Dock */}
        <section className="surface-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {hasChoices && hasChances
                    ? '抉择与概率分支'
                    : hasChoices
                      ? '抉择分支（做 / 不做）'
                      : t('probPanelTitle')}
                </h3>
                {hasBranches && (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 dark:bg-teal-500/15 dark:text-teal-300 tabular-nums">
                    {`${probabilityReport.branchCount} 分支`}
                  </span>
                )}
              </div>
            </div>

            {/* Live Safety Gauge (shown when chance branches exist or all deterministic; choice-only shows crisp decision count banner) */}
            {!isDecisionOnly ? (
              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">{t('probSafetyRate')}</span>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      safePct >= 80
                        ? 'text-teal-700 dark:text-teal-400'
                        : safePct >= 50
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {safePct.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      safePct >= 80
                        ? 'bg-teal-600 dark:bg-teal-400'
                        : safePct >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.max(2, Math.min(100, safePct))}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] text-zinc-400 tabular-nums">
                  <span>{`不断流概率 ${probabilityReport.solventProbabilityPct.toFixed(1)}%`}</span>
                  <span>
                    {hasBranches
                      ? `${choiceEntries.length + probEntries.length} 项分支因子`
                      : t('probAllCertain')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-violet-50/70 px-3.5 py-2.5 text-[11px] text-violet-900 dark:bg-violet-500/15 dark:text-violet-200">
                <div className="font-semibold">并行对比「做」与「不做」真实轨迹</div>
                <div className="mt-0.5 opacity-80">
                  点击下方任意方案即可在左侧曲线高亮对应轨迹，决断后可一键拍板锁定。
                </div>
              </div>
            )}

            {/* 1. Binary Choice Comparison Cards (Do vs Skip) */}
            {probabilityReport.decisionComparisons.length > 0 && (
              <div className="space-y-2.5">
                {probabilityReport.decisionComparisons.map((cmp) => {
                  const doActive = highlightedBranchId === cmp.doBranchId;
                  const skipActive = highlightedBranchId === cmp.skipBranchId;
                  const deltaNum = D(cmp.minAvailDelta);
                  return (
                    <div
                      key={cmp.entryId}
                      className="rounded-xl border border-violet-200/80 bg-white p-3 space-y-2.5 dark:border-violet-500/30 dark:bg-zinc-900/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="shrink-0 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-500/25 dark:text-violet-300">
                            做/不做
                          </span>
                          <span className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {cmp.name}
                          </span>
                          <span className="shrink-0 text-[11px] text-zinc-400 tabular-nums">
                            {fmtMoney(cmp.occursAmount)}
                          </span>
                        </div>

                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateEntryBranch(cmp.entryId, {
                                branchMode: 'certain',
                                probability: 100,
                              })
                            }
                            className="btn-icon rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                            title="设为 100% 确定"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Side-by-side Do vs Skip clickable comparison cards */}
                      <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                        <button
                          type="button"
                          onClick={() =>
                            setHighlightedBranchId((cur) =>
                              cur === cmp.doBranchId ? null : cmp.doBranchId,
                            )
                          }
                          className={`btn-press rounded-lg border p-2 text-left transition ${
                            doActive
                              ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                              : 'border-zinc-200/80 bg-zinc-50/80 hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-950/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-bold ${doActive ? 'text-white' : 'text-zinc-800 dark:text-zinc-100'}`}>
                              做（执行）
                            </span>
                            {hasChances && (
                              <span className={`text-[10px] ${doActive ? 'text-indigo-100' : 'text-zinc-400'}`}>
                                {`${cmp.doSafeProbabilityPct}%`}
                              </span>
                            )}
                          </div>
                          <div
                            className={`mt-1 text-xs font-bold ${
                              doActive
                                ? 'text-white'
                                : D(cmp.doMinAvailableBuffer).lt(0)
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {fmtMoney(cmp.doMinAvailableBuffer)}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setHighlightedBranchId((cur) =>
                              cur === cmp.skipBranchId ? null : cmp.skipBranchId,
                            )
                          }
                          className={`btn-press rounded-lg border p-2 text-left transition ${
                            skipActive
                              ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                              : 'border-zinc-200/80 bg-zinc-50/80 hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-950/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-bold ${skipActive ? 'text-white' : 'text-zinc-800 dark:text-zinc-100'}`}>
                              不做（放弃）
                            </span>
                            {hasChances && (
                              <span className={`text-[10px] ${skipActive ? 'text-indigo-100' : 'text-zinc-400'}`}>
                                {`${cmp.skipSafeProbabilityPct}%`}
                              </span>
                            )}
                          </div>
                          <div
                            className={`mt-1 text-xs font-bold ${
                              skipActive
                                ? 'text-white'
                                : D(cmp.skipMinAvailableBuffer).lt(0)
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {fmtMoney(cmp.skipMinAvailableBuffer)}
                          </div>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-zinc-500 tabular-nums dark:text-zinc-400">
                        <span className="inline-flex flex-wrap items-center gap-1">
                          <span>做 vs 不做：</span>
                          <strong
                            className={
                              deltaNum.lt(0)
                                ? 'text-rose-600 dark:text-rose-400'
                                : deltaNum.gt(0)
                                  ? 'text-teal-700 dark:text-teal-400'
                                  : 'text-zinc-600 dark:text-zinc-300'
                            }
                          >
                            {fmtDelta(cmp.minAvailDelta)}
                          </strong>
                          <span className="opacity-50">·</span>
                          <span>期末</span>
                          <strong
                            className={
                              D(cmp.finalNetWorthDelta).lt(0)
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-teal-700 dark:text-teal-400'
                            }
                          >
                            {fmtDelta(cmp.finalNetWorthDelta)}
                          </strong>
                        </span>
                        {!readOnly && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateEntryBranch(cmp.entryId, {
                                  branchMode: 'certain',
                                  probability: 100,
                                  isActive: true,
                                })
                              }
                              className="btn-press rounded bg-teal-50 px-1.5 py-0.5 font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-500/20 dark:text-teal-300"
                            >
                              拍板：选做
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateEntryBranch(cmp.entryId, {
                                  branchMode: 'certain',
                                  probability: 100,
                                  isActive: false,
                                })
                              }
                              className="btn-press rounded bg-zinc-100 px-1.5 py-0.5 font-semibold text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                            >
                              放弃
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 2. Draggable Probability Sliders (Chance Factors) or Smart Actionable Insights when deterministic */}
            {choiceEntries.length === 0 && probEntries.length === 0 ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-zinc-200/75 bg-zinc-50/75 p-3 space-y-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/55">
                  <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                    当下核心洞察
                  </div>
                  <div className="flex items-center justify-between gap-2 tabular-nums">
                    <span className="text-zinc-500 dark:text-zinc-400">最紧日水位</span>
                    <button
                      type="button"
                      onClick={() => onJumpToDate(displayMinDate)}
                      className="font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                    >
                      {`${displayMinDate} · ${fmtMoney(displayMinAvail)}`}
                    </button>
                  </div>
                  {nextTp && (
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-zinc-500 dark:text-zinc-400">下个释放拐点</span>
                      <span className="font-semibold text-teal-700 dark:text-teal-400">
                        {`${nextTp.monthKey} · +${fmtMoney(nextTp.releasedAmount)}/月`}
                      </span>
                    </div>
                  )}
                  {topHighDebtOffer && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-rose-50/85 px-2.5 py-1.5 text-rose-800 tabular-nums dark:bg-rose-500/15 dark:text-rose-200">
                      <span>
                        {`${topHighDebtOffer.name} (${topHighDebtOffer.effectiveAprPct}%) 可于 ${topHighDebtOffer.earliestSafePayoffMonth} 结清省息 ${fmtMoney(topHighDebtOffer.earliestSafeInterestSaved)}`}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenLedger}
                        className="font-semibold underline underline-offset-2"
                      >
                        去账本查看
                      </button>
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-dashed border-zinc-200 px-3.5 py-3 text-center text-[11px] text-zinc-400 dark:border-zinc-800">
                  <p>可在下方将任意条目设为「做/不做」抉择或概率分支</p>
                </div>
              </div>
            ) : probEntries.length > 0 ? (
              <div className="max-h-[210px] space-y-3 overflow-y-auto pr-1">
                {probEntries.map((entry) => {
                  const p = entry.probability ?? 50;
                  const factor = probabilityReport.factors.find((f) => f.entryId === entry.id);
                  return (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-zinc-200/75 bg-white p-3 transition dark:border-zinc-800 dark:bg-zinc-900/50"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {entry.name}
                            </span>
                            {factor && (
                              <span className="shrink-0 text-[11px] text-zinc-400 tabular-nums">
                                {fmtMoney(factor.occursAmount)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-xs font-bold text-teal-800 tabular-nums dark:bg-teal-500/20 dark:text-teal-300">
                            {p}%
                          </span>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateEntryBranch(entry.id, {
                                  branchMode: 'certain',
                                  probability: 100,
                                })
                              }
                              className="btn-icon rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                              title="设为 100% 确定"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {!readOnly && (
                        <ProbabilitySlider
                          value={p}
                          showInput={false}
                          onChange={(next) =>
                            onUpdateEntryBranch(entry.id, {
                              branchMode: next >= 100 ? 'certain' : 'probability',
                              probability: next,
                            })
                          }
                          accent={factor?.direction === 'outflow' ? 'amber' : 'teal'}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* Concrete Branches Click-to-Spotlight */}
            {hasBranches && (
              <div className="space-y-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{isDecisionOnly ? '全部决策组合（点击高亮走势）' : '具体分支（点击高亮走势）'}</span>
                  {highlightedBranchId && (
                    <button
                      type="button"
                      onClick={() => setHighlightedBranchId(null)}
                      className="text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      取消高亮
                    </button>
                  )}
                </div>
                <div className="max-h-[145px] space-y-1 overflow-y-auto pr-1">
                  {probabilityReport.branches.slice(0, 6).map((br) => {
                    const isActive = highlightedBranchId === br.id;
                    return (
                      <button
                        key={br.id}
                        type="button"
                        onClick={() =>
                          setHighlightedBranchId((cur) => (cur === br.id ? null : br.id))
                        }
                        className={`btn-press flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] tabular-nums ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-900/70 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={`shrink-0 font-bold ${
                              isActive ? 'text-indigo-100' : 'text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            {br.isDecisionOnly ? '方案' : `${br.probabilityPct}%`}
                          </span>
                          <span
                            className={`truncate ${
                              isActive ? 'text-white' : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {br.label}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 font-semibold ${
                            isActive
                              ? 'text-white'
                              : br.breachesReserve
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          {fmtMoney(br.minAvailableBuffer)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 1-Click Add Choice or Probability Factor Selector (hidden in readOnly mode!) */}
          {!readOnly && convertibleEntries.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              <div className="flex items-center gap-1 rounded-lg bg-zinc-100/90 p-0.5 text-[11px] dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setAddBranchMode('choice')}
                  className={`flex-1 rounded-md py-1 font-medium transition ${
                    addBranchMode === 'choice'
                      ? 'bg-violet-600 text-white shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  设为「做/不做」
                </button>
                <button
                  type="button"
                  onClick={() => setAddBranchMode('probability')}
                  className={`flex-1 rounded-md py-1 font-medium transition ${
                    addBranchMode === 'probability'
                      ? 'bg-teal-600 text-white shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  设为概率事件
                </button>
              </div>
              <Select
                size="sm"
                variant="bordered"
                className="w-full"
                value=""
                placeholder={
                  addBranchMode === 'choice'
                    ? '+ 选择条目设为「做/不做」抉择...'
                    : '+ 选择条目设为概率事件...'
                }
                onChange={(entryId) => {
                  if (!entryId) return;
                  if (addBranchMode === 'choice') {
                    onUpdateEntryBranch(entryId, { branchMode: 'choice', probability: 50 });
                  } else {
                    onUpdateEntryBranch(entryId, { branchMode: 'probability', probability: 50 });
                  }
                }}
                options={convertibleEntries.map((e) => ({
                  value: e.id,
                  label: e.name,
                  badge: addBranchMode === 'choice' ? '做/不做' : '50%',
                }))}
              />
            </div>
          )}
        </section>
      </div>

      {/* ==================== Investment Goal & Compounding Wealth Section ==================== */}
      {hasInvestments && invSummary && (
        <section className="surface-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                {`定投目标与复利预期（${ledger.horizonMonths} 个月）`}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
              <span>
                <span className="text-zinc-400">累计本金 </span>
                <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {fmtMoney(invSummary.totalPrincipal)}
                </strong>
              </span>
              <span>
                <span className="text-zinc-400">复利收益 </span>
                <strong className="font-semibold text-violet-600 dark:text-violet-400">
                  {fmtDelta(invSummary.totalGain)}
                </strong>
              </span>
              <span>
                <span className="text-zinc-400">期末市值 </span>
                <strong className="font-bold text-zinc-900 dark:text-zinc-50">
                  {fmtMoney(invSummary.totalEndingBalance)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onAddEntry('investment')}
                className="btn-press inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
              >
                <Plus className="h-3 w-3" /> 新增定投
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {invSummary.plans.map((plan) => {
              const principalShare = D(plan.endingBalance).gt(0)
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      Math.round(
                        D(plan.totalPrincipal).div(D(plan.endingBalance)).mul(100).toNumber(),
                      ),
                    ),
                  )
                : 100;
              return (
                <div
                  key={plan.entryId}
                  className="rounded-xl border border-zinc-200/75 bg-zinc-50/75 p-4 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {plan.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                        {plan.contributionMode === 'surplus_pct'
                          ? `月余 ${plan.surplusPct ?? '0'}% · 月均 ${fmtMoney(plan.avgMonthlyContribution ?? '0')}`
                          : plan.contributionMode === 'excess_cash_pct'
                            ? `超备用金 ${plan.surplusPct ?? '0'}% · 月均 ${fmtMoney(plan.avgMonthlyContribution ?? '0')}`
                            : `${fmtMoney(plan.contributionAmount)}/${plan.frequency === 'yearly' ? '年' : '月'}`}{' '}
                        ·{' '}
                        {plan.stageSummary
                          ? `${plan.stageCount} 阶段：${plan.stageSummary}`
                          : `年化 ${plan.effectiveAnnualRatePct}% · 月化 ${plan.effectiveMonthlyRatePct}%`}
                      </div>
                    </div>
                    <Money
                      value={plan.endingBalance}
                      className="shrink-0 text-sm font-bold text-violet-700 dark:text-violet-300"
                    />
                  </div>

                  {/* Principal vs Compound Gain split bar */}
                  <div className="space-y-1">
                    <div className="flex h-2 overflow-hidden rounded-full bg-violet-500/25">
                      <div
                        className="h-full bg-zinc-700 dark:bg-zinc-300"
                        style={{ width: `${principalShare}%` }}
                      />
                      <div
                        className="h-full bg-violet-600 dark:bg-violet-400"
                        style={{ width: `${Math.max(0, 100 - principalShare)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                      <span>{`本金 ${fmtMoney(plan.totalPrincipal)}`}</span>
                      <span className="font-medium text-violet-600 dark:text-violet-400">
                        {`收益 ${fmtDelta(plan.totalGain)}`}
                      </span>
                    </div>
                  </div>

                  {/* Goal progress & guard/withdrawal pills */}
                  {(plan.targetAmount || (plan.pausedCount ?? 0) > 0 || D(plan.totalWithdrawn ?? '0').gt(0)) && (
                    <div className="space-y-1.5 border-t border-zinc-200/60 pt-2 text-[11px] tabular-nums dark:border-zinc-800">
                      {plan.targetAmount && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                            <Target className="h-3 w-3 text-amber-500" />
                            <span>{`目标 ${fmtMoney(plan.targetAmount)}`}</span>
                          </span>
                          {plan.targetReachedMonth ? (
                            <span className="rounded-full bg-teal-50 px-2 py-0.5 font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                              {plan.targetReachedMonth === 'PRE'
                                ? '已达成'
                                : `${plan.targetReachedMonth} (第${plan.targetReachedPeriod}月) 达成`}
                            </span>
                          ) : (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              {`期末进度 ${plan.targetProgressPct ?? 0}%`}
                            </span>
                          )}
                        </div>
                      )}
                      {((plan.pausedCount ?? 0) > 0 || D(plan.totalWithdrawn ?? '0').gt(0)) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                          {(plan.pausedCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400">
                              <ShieldCheck className="h-3 w-3" />
                              <span>{`底线保护暂停 ${plan.pausedCount} 期`}</span>
                            </span>
                          )}
                          {D(plan.totalWithdrawn ?? '0').gt(0) && (
                            <span className="text-indigo-600 dark:text-indigo-400">
                              {`累计提取回流 ${fmtMoney(plan.totalWithdrawn)}`}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== Lower Asymmetric Grid (5 / 7) ==================== */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="surface-card rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
              {t('turningPoints')}
            </h3>
            {summary.turningPoints.length > 0 && (
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {`累计每月少还 ${fmtMoney(
                  summary.turningPoints[summary.turningPoints.length - 1].cumulativeReleased,
                )}`}
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3.5">
            {summary.turningPoints.map((tp) => {
              const pct = Math.max(
                14,
                Math.round((D(tp.releasedAmount).toNumber() / maxRelease) * 100),
              );
              return (
                <button
                  key={tp.periodIndex}
                  type="button"
                  onClick={() => onJumpToDate(`${tp.monthKey}-05`)}
                  className="group block w-full text-left transition"
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {`第 ${tp.periodIndex} 月`}
                      </span>
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {tp.monthKey}
                      </span>
                      <span className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {`${tp.endedItems.map((i) => i.name).join(' + ')} 还完`}
                      </span>
                    </div>
                    <Money
                      value={tp.releasedAmount}
                      showPlus
                      className="shrink-0 font-bold text-teal-700 dark:text-teal-400"
                    />
                  </div>

                  <div className="mt-1.5 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-teal-600/80 transition-all duration-300 group-hover:bg-teal-600 dark:bg-teal-400/80"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-right text-[11px] text-zinc-400 tabular-nums">
                      {`月余 ${fmtDelta(tp.monthlyNetAfter)}`}
                    </span>
                  </div>
                </button>
              );
            })}

            {summary.turningPoints.length === 0 && (
              <div className="py-8 text-center text-xs text-zinc-400">
                添加带剩余期数的分期后，会自动识别每月释放节点
              </div>
            )}
          </div>
        </section>

        <section className="surface-card rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
              {t('keyMilestones')}
            </h3>
            <button
              type="button"
              onClick={onOpenLedger}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <span>{t('manageLedger')}</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {[
              {
                label: '过渡期末',
                sub: `${prePeriod.startDate.slice(5)}–${prePeriod.endDate.slice(5)}`,
                value: cp.prePeriodEnd,
                date: prePeriod.endDate,
                dot: 'bg-zinc-400',
              },
              {
                label: '首薪账单后',
                sub: `${monthlyViews[1]?.monthKey ?? ''}`,
                value: cp.jan5AfterBills,
                date: `${monthlyViews[1]?.monthKey ?? ledger.startDate.slice(0, 7)}-05`,
                dot: 'bg-zinc-700 dark:bg-zinc-300',
              },
              {
                label: '第 1 月末',
                sub: D(cp.month1CreditCardUsage).gt(0)
                  ? `刷卡占用 ${fmtMoney(cp.month1CreditCardUsage)}`
                  : monthlyViews[1]?.monthKey ?? '',
                value: cp.month1End,
                date: monthlyViews[1]?.endDate ?? ledger.startDate,
                dot: 'bg-amber-500',
              },
              {
                label: '第 2 月末',
                sub: monthlyViews[2]?.monthKey ?? '',
                value: cp.month2End,
                date: monthlyViews[2]?.endDate ?? ledger.startDate,
                dot: 'bg-indigo-500',
              },
              {
                label: `第 ${summary.globalMinPeriodIndex} 月（最低）`,
                sub: `可花 ${fmtMoney(summary.globalMinAvailableBuffer)}`,
                value: summary.globalMinBalance,
                date: summary.globalMinDate,
                dot: 'bg-rose-600',
                accent: true,
              },
              {
                label: '第 6 月末',
                sub: monthlyViews[6]?.monthKey ?? '',
                value: monthlyViews[6]?.closingBalance ?? null,
                date: monthlyViews[6]?.endDate ?? ledger.startDate,
                dot: 'bg-zinc-400',
              },
              {
                label: '第 12 月末',
                sub: monthlyViews[12]?.monthKey ?? '',
                value: cp.month12End,
                date: monthlyViews[12]?.endDate ?? ledger.startDate,
                dot: 'bg-teal-600',
              },
              {
                label: `第 ${ledger.horizonMonths} 月期末`,
                sub: summary.finalMonthKey,
                value: summary.finalBalance,
                date: monthlyViews[monthlyViews.length - 1]?.endDate ?? ledger.startDate,
                dot: 'bg-teal-600',
              },
            ]
              .filter((r) => r.value !== null)
              .map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => onJumpToDate(row.date)}
                  className="group -mx-2 flex items-center justify-between rounded-lg border-b border-zinc-100 px-2 py-2.5 text-left transition-colors duration-150 hover:bg-zinc-50/90 active:bg-zinc-100/80 dark:border-zinc-800/80 dark:hover:bg-zinc-800/50 dark:active:bg-zinc-800"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.dot}`} />
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-medium ${
                          row.accent
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {row.label}
                      </div>
                      <div className="truncate text-[11px] text-zinc-400 tabular-nums">
                        {row.sub}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Money
                      value={row.value}
                      className={`text-xs font-semibold ${
                        row.accent
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    />
                    <ChevronRight className="h-3 w-3 text-zinc-300 opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-zinc-600" />
                  </div>
                </button>
              ))}
          </div>
        </section>
      </div>
        </>
      )}

      {/* Month Drill-Down Anatomy Modal */}
      {drilldownPeriod !== null && (
        <MonthDrilldownModal
          periodIndex={drilldownPeriod}
          monthlyViews={monthlyViews}
          events={events}
          birthDate={ledger.birthDate}
          onChangePeriod={setDrilldownPeriod}
          onJumpToDate={onJumpToDate}
          onClose={() => setDrilldownPeriod(null)}
        />
      )}
    </div>
  );
}
