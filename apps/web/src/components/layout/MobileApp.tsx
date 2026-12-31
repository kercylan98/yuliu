import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Banknote,
  BookOpen,
  Bot,
  Briefcase,
  CalendarDays,
  ChevronRight,
  Cloud,
  CloudOff,
  CreditCard,
  Dice5,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Flame,
  GitBranch,
  ImageDown,
  LifeBuoy,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Umbrella,
  User,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  D,
  analyzeKillLineAndRescue,
  analyzeResignationWindow,
  applyPlanGroupFilter,
  applyUnexpectedBufferToEntries,
  calculateCashflow,
  computeAutoKillLine,
  computeFinancingEffectiveAprPct,
  computeFinancingMonthlyPayment,
  computeInvestmentRates,
  computeLedgerGlobalSnapshot,
  deflateByInflation,
  diffDays,
  evaluateAllPlanGroupsImpact,
  formatAmountStagesSummary,
  formatRateStagesSummary,
  getDayView,
  getEffectiveRecurringAmount,
  isEntryEffectivelyActive,
  resolveEntryBranchMode,
  resolveInvestmentCategory,
  resolveWealthGoalTargetMonth,
  type AllPlanGroupsAnalysis,
  type ChartMilestone,
  type DailyExpenseCategory,
  type DailyExpenseItem,
  type DailyExpensePayMethod,
  type Entry,
  type EntryKind,
  type FinancingPayload,
  type FullRunResponse,
  type IncomePayload,
  type InvestmentPayload,
  type Ledger,
  type LifeDecisionSpec,
  type LifeTemplateMeta,
  type CheckInRecord,
  type EarlySettlementQuote,
  type LiabilityPayload,
  type MonthlyView,
  type OneoffPayload,
  type PrePeriod,
  type ProbabilityBranchReport,
  type RecurringPayload,
  type ReservePayload,
  type RetirementProfileConfig,
  type RunRecord,
  type SensitivityParamKey,
  type SensitivityResult,
  type UnexpectedBufferConfig,
} from '@yuliu/shared';
import type { CloudAuthController } from '../../hooks/useCloudAuth.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import type { ShareableLedgerBundle } from '../../lib/compress.js';
import { formatPosterAmount } from '../../lib/fateCopy.js';
import {
  DAILY_EXPENSE_CATEGORY_LABEL,
  DAILY_EXPENSE_CATEGORY_OPTIONS,
  FLOW_TYPE_META,
  fmtCompactMoney,
  fmtDelta,
  fmtMoney,
  formatFluctuationSummary,
  getLocalTodayIso,
  resolveDefaultCalendarDate,
} from '../../lib/format.js';
import {
  buildSemanticLedgerGroups,
  computeLedgerMonthlyStructure,
} from '../../lib/ledgerStructure.js';
import type { StoredLedgerData } from '../../lib/localStore.js';
import {
  getLedgerFingerprint,
  getOrComputeCached,
  runDataToCalculationResult,
  useDeferredCompute,
} from '../../lib/perfCache.js';
import { usePreferences } from '../../lib/preferences.js';
import { MiniSparkline } from '../charts/MiniSparkline.js';
import {
  ExpenseBreakdownChart,
  MonthlyCashflowBarChart,
  NetWorthWealthChart,
  PensionTrajectoryChart,
} from '../charts/MultiDimCharts.js';
import { IdentityPill } from '../common/Badges.js';
import { BrandMark } from '../common/BrandMark.js';
import { DailyBudgetBar, parseQuickDailyExpense } from '../common/DailyBudgetBar.js';
import { Money } from '../common/Money.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { PlanGroupFilterBar } from '../common/PlanGroupFilterBar.js';
import { ProbabilitySlider } from '../common/ProbabilitySlider.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { Select } from '../common/Select.js';
import { AdvancedAssetsAndAccountsBar } from '../ledger/AdvancedAssetsAndAccountsBar.js';
import { EntryEditor, PrePeriodEditor } from '../ledger/EntryEditorDrawer.js';
import { LedgerHealthAndDebtBar } from '../ledger/LedgerHealthAndDebtBar.js';
import { PlanGroupsSection } from '../ledger/PlanGroupsSection.js';
import type { LegalDocTab } from '../modals/LegalDocsModal.js';
import { MonthDrilldownModal } from '../modals/MonthDrilldownModal.js';
import type { ModalTab } from '../views/AssumptionsAndRunsModal.js';
import { PersonalView } from '../views/PersonalView.js';

type MobileTab = 'overview' | 'ledger' | 'profile';

interface MobileAppProps {
  ledgers: Ledger[];
  allLedgerData?: StoredLedgerData[];
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  runData: FullRunResponse;
  runs: RunRecord[];
  probabilityReport: ProbabilityBranchReport;
  excludedGroupIds?: string[];
  onToggleExcludeGroup?: (groupId: string) => void;
  onResetExcludedGroups?: () => void;
  planGroupsAnalysis?: AllPlanGroupsAnalysis | null;
  exportableBundle: ShareableLedgerBundle | null;
  backupStatus?: { needsBackup: boolean; overdue: boolean; lastBackupAt: string | null };
  cloudAuth?: CloudAuthController;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onOpenLegal?: (tab: LegalDocTab) => void;
  onOpenFeedback?: () => void;
  onOpenLoanTruthMirror?: () => void;
  onOpenSponsor?: () => void;
  onOpenAiCopilot?: (tab?: 'advisor' | 'builder' | 'config') => void;
  aiConfigured?: boolean;
  onCloudSyncToast?: (msg: string) => void;
  onMarkBackedUp?: () => void;
  onPreviewBundle?: (bundle: ShareableLedgerBundle) => void;
  isPreviewMode?: boolean;
  strictReadOnly?: boolean;
  onSavePreview?: () => void;
  onExitPreview?: () => void;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onExportReadOnlyHtml?: () => void;
  lastCreated?: { entryId: string; kind: EntryKind; name: string; ts: number } | null;
  onSwitchLedger: (id: string) => void;
  onCreateLedger: (input: {
    name: string;
    startDate: string;
    birthDate?: string | null;
    startingCash: string;
    paydayDay: number;
    reserveAmount?: string;
    horizonMonths?: number;
  }) => void;
  onRenameLedger: (id: string, name: string) => void;
  onDeleteLedger: (id: string) => void;
  onLoadDemo: () => void;
  onLoadTemplate?: (templateId: LifeTemplateMeta['id']) => void;
  onImportBundle: (bundle: ShareableLedgerBundle, mode: 'new' | 'replace') => void;
  onUpdateLedger: (patch: Partial<Ledger>) => void;
  onUpdatePrePeriod: (patch: Partial<PrePeriod>) => void;
  onUpdateReserve: (amount: string, checkFrom?: string) => void;
  onUpdateEntry: (
    entryId: string,
    patch: Partial<Omit<Entry, 'payload'>> & { payload?: Record<string, unknown> },
    immediate?: boolean,
  ) => void;
  onCloneEntry: (entry: Entry) => void;
  onDeleteEntry: (entry: Entry) => void;
  onMergeCashIncome?: (entryId: string, amount: string) => void;
  onRestoreAllInactive?: (entryIds: string[]) => void;
  onOpenNewEntry: (kind: EntryKind, groupId?: string | null) => void;
  onAddDailyExpense?: (item: Omit<DailyExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteDailyExpense?: (id: string) => void;
  onSetDailyBudgetOverride?: (amount: string | null) => void;
  onCalibrateLivingBudget?: (amount: string, livingEntryId: string | null) => void;
  onSaveInlineWhatIf?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
  ) => void;
  onOpenQuickSpendCheck?: () => void;
  onOpenKillLineRescue?: () => void;
  onSolidifyUnexpectedBuffer?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
  ) => void;
  onOpenDecisionSandbox?: (initialKind?: LifeDecisionSpec['kind']) => void;
  onOpenWealthGoal?: () => void;
  onOpenStressCheckup?: () => void;
  onOpenQuickCommand?: (tab?: 'nlp' | 'csv') => void;
  onOpenCheckIn?: () => void;
  onOpenPoster?: () => void;
  onOpenFateQuiz?: (mode?: 'quiz' | 'ledger') => void;
  onOpenRetirement?: () => void;
  checkIns?: CheckInRecord[];
  getSensitivity?: (param: SensitivityParamKey, values?: string[]) => SensitivityResult | null;
  getEntrySensitivity?: (entryId: string, values?: string[]) => SensitivityResult | null;
  getEarlySettlement?: (
    financingEntryId: string,
    targetMonthKey: string,
  ) => EarlySettlementQuote | null;
  onSaveRetirementProfile?: (profile: RetirementProfileConfig) => void;
  onApplyRetirementToLedger?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
    summaryNote: string,
  ) => void;
  onOpenModal: (tab: ModalTab) => void;
  onRollbackRun: (runId: string) => void;
  onClearAllData: () => void;
}

function getEntryAmountDisplay(entry: Entry): string {
  if (entry.kind === 'income') {
    const p = entry.payload as IncomePayload;
    return fmtMoney(p.amount, true);
  }
  if (entry.kind === 'recurring') {
    const p = entry.payload as RecurringPayload;
    return `-${fmtMoney(getEffectiveRecurringAmount(p).toFixed(2))}`;
  }
  if (entry.kind === 'liability') {
    const p = entry.payload as LiabilityPayload;
    return `-${fmtMoney(p.monthly)}`;
  }
  if (entry.kind === 'oneoff') {
    const p = entry.payload as OneoffPayload;
    return `-${fmtMoney(p.amount)}`;
  }
  if (entry.kind === 'financing') {
    const p = entry.payload as FinancingPayload;
    return fmtMoney(p.principal, true);
  }
  if (entry.kind === 'investment') {
    const p = entry.payload as InvestmentPayload;
    if (p.contributionMode === 'surplus_pct') return `月余 ${p.surplusPct ?? '0'}%`;
    if (p.contributionMode === 'excess_cash_pct') return `超备 ${p.surplusPct ?? '0'}%`;
    return `${fmtMoney(p.amount)}/${p.frequency === 'yearly' ? '年' : '月'}`;
  }
  return fmtMoney((entry.payload as ReservePayload).amount);
}

function getEntrySubtitle(entry: Entry): string {
  if (entry.kind === 'income') {
    const p = entry.payload as IncomePayload;
    const st = formatAmountStagesSummary(p.amountStages, p.growthStages);
    const fl = formatFluctuationSummary(p.fluctuationPct, p.fluctuationMin, p.fluctuationMax);
    if (p.frequency === 'once') return `${p.date ?? ''} 单次`;
    const f = p.frequency === 'yearly' ? `每年${p.payMonth ?? 12}月` : p.frequency === 'quarterly' ? '每季' : '每月';
    return `${f} ${p.dayOfMonth ?? 5} 日入账${fl ? ` · ${fl}` : ''}${st ? ` · ${st}` : ''}`;
  }
  if (entry.kind === 'recurring') {
    const p = entry.payload as RecurringPayload;
    const st = formatAmountStagesSummary(p.amountStages, p.growthStages);
    const fl = formatFluctuationSummary(p.fluctuationPct, p.fluctuationMin, p.fluctuationMax);
    const f = p.frequency === 'yearly' ? `每年${p.chargeMonth ?? 1}月` : p.frequency === 'quarterly' ? '每季' : '每月';
    return `${f} ${p.dayOfMonth ?? 5} 日扣款${fl ? ` · ${fl}` : ''}${st ? ` · ${st}` : p.adjustWithInflation ? ' · 通胀联动' : ''}`;
  }
  if (entry.kind === 'liability') {
    const p = entry.payload as LiabilityPayload;
    const prep = p.prepayments?.length ? ` · ${p.prepayments.length}次提前还本` : '';
    return `剩 ${p.remainingPeriods ?? 0} 期 · 每月 ${p.dayOfMonth ?? 5} 日${prep}`;
  }
  if (entry.kind === 'oneoff') {
    const p = entry.payload as OneoffPayload;
    const ms = p.milestones?.length ? `分 ${p.milestones.length} 笔付款` : p.date;
    return `${ms}${p.useCreditCard ? ` · 刷卡 (${p.creditCardRepayMonth || '下月'} 还)` : ' · 现金'}`;
  }
  if (entry.kind === 'financing') {
    const p = entry.payload as FinancingPayload;
    const effApr = computeFinancingEffectiveAprPct(p);
    const rateTag = p.monthlyPaymentOverride
      ? `固定月供${effApr ? ` (~${effApr}%)` : ''}`
      : p.annualInterestRate !== null && p.annualInterestRate !== undefined
        ? `APR ${p.annualInterestRate}%`
        : effApr && D(effApr).gt(0)
          ? `费率折算 APR ~${effApr}%`
          : '0% 免息';
    return `${rateTag} · 月供 ${fmtMoney(computeFinancingMonthlyPayment(p).toFixed(2))} · ${p.periods ?? 0} 期${p.plannedSettlementMonth ? ` · ${p.plannedSettlementMonth}结清` : ''}`;
  }
  if (entry.kind === 'investment') {
    const p = entry.payload as InvestmentPayload;
    const cat = resolveInvestmentCategory(entry.name, p);
    const catTag = cat === 'pension' ? '养老保险 · ' : cat === 'provident_fund' ? '公积金 · ' : '';
    const modeTag =
      p.contributionMode === 'surplus_pct'
        ? '月末净结余动态投 · '
        : p.contributionMode === 'excess_cash_pct'
          ? '月末超备用金归集 · '
          : '';
    const st = formatRateStagesSummary(p.returnStages);
    const cs = p.contributionMode && p.contributionMode !== 'fixed' ? null : formatAmountStagesSummary(p.contributionStages);
    const r = computeInvestmentRates(p.returnRate, p.returnRatePeriod ?? 'annual');
    return `${catTag}${modeTag}${cs ? `投入 ${cs} · ` : ''}${
      st ? `收益 ${st}` : `年化 ${r.effectiveAnnualRatePct}%`
    }${p.targetAmount ? ` · 目标 ${fmtMoney(p.targetAmount)}` : ''}`;
  }
  return '';
}

export function MobileApp({
  ledgers,
  allLedgerData,
  ledger,
  prePeriod,
  entries,
  runData,
  runs,
  probabilityReport,
  excludedGroupIds = [],
  onToggleExcludeGroup,
  onResetExcludedGroups,
  planGroupsAnalysis = null,
  exportableBundle,
  backupStatus,
  cloudAuth,
  onOpenAuth,
  onOpenLegal,
  onOpenFeedback,
  onOpenLoanTruthMirror,
  onOpenSponsor,
  onOpenAiCopilot,
  aiConfigured = false,
  onCloudSyncToast,
  onMarkBackedUp,
  onPreviewBundle,
  isPreviewMode = false,
  strictReadOnly = false,
  onSavePreview,
  onExitPreview,
  onExportExcel,
  onExportPdf,
  onExportReadOnlyHtml,
  lastCreated,
  onSwitchLedger,
  onCreateLedger,
  onRenameLedger,
  onDeleteLedger,
  onLoadDemo,
  onLoadTemplate,
  onImportBundle,
  onUpdateLedger,
  onUpdatePrePeriod,
  onUpdateReserve,
  onUpdateEntry,
  onCloneEntry,
  onDeleteEntry,
  onMergeCashIncome,
  onRestoreAllInactive,
  onOpenNewEntry,
  onAddDailyExpense,
  onDeleteDailyExpense,
  onSetDailyBudgetOverride,
  onCalibrateLivingBudget,
  onSaveInlineWhatIf,
  onOpenQuickSpendCheck,
  onOpenKillLineRescue,
  onSolidifyUnexpectedBuffer,
  onOpenDecisionSandbox,
  onOpenWealthGoal,
  onOpenStressCheckup,
  onOpenCheckIn,
  onOpenPoster,
  onOpenFateQuiz,
  onOpenRetirement,
  checkIns = [],
  getEntrySensitivity,
  getEarlySettlement,
  onOpenModal,
  onRollbackRun,
  onClearAllData,
}: MobileAppProps) {
  const [tab, setTab] = useState<MobileTab>('overview');
  const [overviewSubView, setOverviewSubView] = useState<'chart' | 'timeline'>('chart');
  const [bouncingTab, setBouncingTab] = useState<MobileTab | null>(null);
  const lastTabTapRef = useRef<{ id: MobileTab; ts: number }>({ id: 'overview', ts: 0 });
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingPre, setEditingPre] = useState(false);
  const [quickSpendSheetOpen, setQuickSpendSheetOpen] = useState(false);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [showAllMonths, setShowAllMonths] = useState(false);

  const editorSheetActive = !(isPreviewMode || strictReadOnly) && (Boolean(editingEntryId) || editingPre);
  const editorSheet = useDismissTransition(
    () => {
      setEditingEntryId(null);
      setEditingPre(false);
    },
    { active: editorSheetActive },
  );
  const quickSpendSheetActive = !(isPreviewMode || strictReadOnly) && quickSpendSheetOpen;
  const quickSpendSheet = useDismissTransition(() => setQuickSpendSheetOpen(false), {
    active: quickSpendSheetActive,
  });
  const [ledgerFilter, setLedgerFilter] = useState<'all' | Exclude<EntryKind, 'reserve'>>('all');
  const todayIso = getLocalTodayIso();
  const yesterdayIso = useMemo(() => {
    const dt = new Date(`${todayIso}T00:00:00`);
    dt.setDate(dt.getDate() - 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }, [todayIso]);
  const [sheetSpendInput, setSheetSpendInput] = useState('');
  const [sheetSpendDate, setSheetSpendDate] = useState(todayIso);
  const [sheetSpendCat, setSheetSpendCat] = useState<DailyExpenseCategory>('food');
  const [sheetSpendCatTouched, setSheetSpendCatTouched] = useState(false);
  const [sheetSpendPay, setSheetSpendPay] = useState<DailyExpensePayMethod>('cash');
  const [sheetSpendPayTouched, setSheetSpendPayTouched] = useState(false);
  const [sheetSpendCardId, setSheetSpendCardId] = useState<string>('');
  const defaultMobileDate = useMemo(
    () => resolveDefaultCalendarDate(runData.monthlyViews, ledger.startDate),
    [runData.monthlyViews, ledger.startDate],
  );
  const [selectedTimelineDate, setSelectedTimelineDate] = useState<string | null>(defaultMobileDate);
  const [mobileDaySpendInput, setMobileDaySpendInput] = useState('');
  const [mobileDaySpendCat, setMobileDaySpendCat] = useState<DailyExpenseCategory>('food');
  const [mobileDayCatTouched, setMobileDayCatTouched] = useState(false);
  const [mobileDayPayMethod, setMobileDayPayMethod] = useState<DailyExpensePayMethod>('cash');
  const [mobileDayPayTouched, setMobileDayPayTouched] = useState(false);

  // Sync default calendar date to today whenever active ledger switches
  useEffect(() => {
    setSelectedTimelineDate(defaultMobileDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ledger.id]);
  const [drilldownPeriod, setDrilldownPeriod] = useState<number | null>(null);
  const [mobileChartMode, setMobileChartMode] = useState<'panorama' | 'balance' | 'pension' | 'cashflow' | 'breakdown'>('panorama');
  const [showMobileStressBand, setShowMobileStressBand] = useState(false);
  const [showMobileBaseOverlay, setShowMobileBaseOverlay] = useState(true);
  const [showMobileMoreMilestones, setShowMobileMoreMilestones] = useState(false);
  const [mobileWhatIfOpen, setMobileWhatIfOpen] = useState(false);
  const [mobileWhatIfAmount, setMobileWhatIfAmount] = useState('');
  const [isDuoWide, setIsDuoWide] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => setIsDuoWide(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [showMobileUnexpected, setShowMobileUnexpected] = useState(false);
  const [readOnlyUnexpected, setReadOnlyUnexpected] = useState<UnexpectedBufferConfig>({
    enabled: false,
    mode: 'pct_living',
    fixedAmount: '500',
    pctOfLiving: '15',
    dayOfMonth: 28,
  });
  const { prefs, updatePrefs, currencySymbol } = usePreferences();
  const infOn = prefs.inflationEnabled;
  const infRate = prefs.inflationRatePct || '2.5';

  const activeViewEntries = useMemo(
    () =>
      excludedGroupIds.length > 0
        ? applyPlanGroupFilter(ledger, entries, excludedGroupIds)
        : entries,
    [ledger, entries, excludedGroupIds],
  );

  const mobilePlanGroupsAnalysis = useMemo(
    () =>
      planGroupsAnalysis ??
      evaluateAllPlanGroupsImpact(ledger, prePeriod, entries, { excludedGroupIds }),
    [planGroupsAnalysis, ledger, prePeriod, entries, excludedGroupIds],
  );

  const mobilePureBaseViews = useMemo<MonthlyView[] | null>(() => {
    if (
      !showMobileBaseOverlay ||
      !mobilePlanGroupsAnalysis.hasPlanGroups ||
      !mobilePlanGroupsAnalysis.pureBaseCalc ||
      (mobilePlanGroupsAnalysis.combined?.includedGroupCount ?? 0) === 0
    ) {
      return null;
    }
    const views = mobilePlanGroupsAnalysis.pureBaseCalc.monthlyViews;
    return infOn
      ? views.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
          endingNetWorth: deflateByInflation(
            mv.endingNetWorth ?? mv.closingBalance,
            mv.periodIndex,
            infRate,
          ),
        }))
      : views;
  }, [showMobileBaseOverlay, mobilePlanGroupsAnalysis, infOn, infRate]);

  const mobileBaseCalc = useMemo(() => runDataToCalculationResult(runData), [runData]);
  const mobileActiveFp = useMemo(
    () => getLedgerFingerprint(ledger, prePeriod, activeViewEntries),
    [ledger, prePeriod, activeViewEntries],
  );
  const mobileFullFp = useMemo(
    () => getLedgerFingerprint(ledger, prePeriod, entries),
    [ledger, prePeriod, entries],
  );

  const mobileGlobalSnapshot = useMemo(
    () =>
      getOrComputeCached(`global_snap:${mobileActiveFp}:${runData.run.paramsHash}`, () =>
        computeLedgerGlobalSnapshot(
          ledger,
          prePeriod,
          activeViewEntries,
          runData.monthlyViews,
          runData.run.summary.globalMinBalance,
          runData.run.summary.firstNegativeDate,
          mobileBaseCalc,
        ),
      ),
    [
      mobileActiveFp,
      ledger,
      prePeriod,
      activeViewEntries,
      runData.run.paramsHash,
      runData.monthlyViews,
      runData.run.summary.globalMinBalance,
      runData.run.summary.firstNegativeDate,
      mobileBaseCalc,
    ],
  );
  const mobileInlineWhatIf = useMemo(() => {
    const clean = mobileWhatIfAmount.trim();
    if (!clean || Number.isNaN(Number(clean)) || Number(clean) <= 0) return null;
    const spendAmt = D(clean);
    const synthetic: Entry = {
      id: '__mobile_inline_what_if__',
      ledgerId: ledger.id,
      code: 'inline_what_if',
      kind: 'oneoff',
      name: `计划支出 (${ledger.startDate})`,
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
        date: ledger.startDate,
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
      },
      createdAt: ledger.createdAt,
      updatedAt: ledger.updatedAt,
    };
    const calc = calculateCashflow(ledger, prePeriod, [...activeViewEntries, synthetic]);
    const views = infOn
      ? calc.monthlyViews.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
        }))
      : calc.monthlyViews;
    return {
      amount: spendAmt.toFixed(2),
      views,
      minAvailAfter: calc.summary.globalMinAvailableBuffer,
      hitsZero: calc.summary.firstNegativeDate !== null,
      breachesReserve: D(calc.summary.globalMinAvailableBuffer).lt(0),
      synthetic,
    };
  }, [mobileWhatIfAmount, ledger, prePeriod, activeViewEntries, infOn, infRate]);
  const latestCheckIn = checkIns[checkIns.length - 1] ?? null;
  const mobileEarliestRetireAge = mobileGlobalSnapshot.retirement.reversePlan.earliestSafeRetireAge;
  const mobileRetirementMilestones = useMemo<ChartMilestone[]>(() => {
    const out: ChartMilestone[] = [];
    const rIn = mobileGlobalSnapshot.retirement.input;
    const curAge = rIn.currentAge;
    const maxP = runData.monthlyViews.length - 1;
    const pushAge = (
      age: number | null,
      kind: 'retirement_safe' | 'retirement_target' | 'pension_claim',
      title: string,
    ) => {
      if (age === null || age <= curAge) return;
      const pIdx = Math.round((age - curAge) * 12);
      if (pIdx < 1 || pIdx > maxP) return;
      const mv = runData.monthlyViews[pIdx];
      if (!mv) return;
      out.push({
        id: `m-ms-${kind}-${pIdx}`,
        periodIndex: pIdx,
        monthKey: mv.monthKey,
        date: mv.startDate,
        kind,
        title,
        subtitle: title,
      });
    };
    pushAge(mobileEarliestRetireAge, 'retirement_safe', `可停工 ${mobileEarliestRetireAge}岁`);
    if (rIn.retireAge !== mobileEarliestRetireAge) {
      pushAge(rIn.retireAge, 'retirement_target', `计划退休 ${rIn.retireAge}岁`);
    }
    pushAge(rIn.pensionStartAge, 'pension_claim', `领养老金 ${rIn.pensionStartAge}岁`);
    return out;
  }, [mobileGlobalSnapshot.retirement, mobileEarliestRetireAge, runData.monthlyViews]);

  // When a new entry is saved on Mobile, immediately ensure it is visible (never hidden by a stale filter!)
  useEffect(() => {
    if (!lastCreated) return;
    if (ledgerFilter !== 'all' && ledgerFilter !== lastCreated.kind) {
      setLedgerFilter('all');
    }
  }, [lastCreated]);

  const { run, monthlyViews, events, columns } = runData;
  const { summary } = run;
  const invSummary = summary.investmentSummary;
  const hasInvestments = Boolean(invSummary?.hasInvestments);
  const nextTp = summary.turningPoints[0] ?? null;

  const mobileChartViews = useMemo<MonthlyView[]>(() => {
    if (!infOn) return monthlyViews;
    return monthlyViews.map((mv) => {
      const m = mv.periodIndex;
      const d = (v: string | undefined) => deflateByInflation(v ?? '0', m, infRate);
      return {
        ...mv,
        ownInflowTotal: d(mv.ownInflowTotal),
        financingInflowTotal: d(mv.financingInflowTotal),
        totalInflow: d(mv.totalInflow),
        totalOutflow: d(mv.totalOutflow),
        ownNetCashflow: d(mv.ownNetCashflow),
        closingBalance: d(mv.closingBalance),
        minIntradayBalance: d(mv.minIntradayBalance),
        availableBuffer: d(mv.availableBuffer),
        endingInvestmentPrincipal: d(mv.endingInvestmentPrincipal),
        endingInvestmentBalance: d(mv.endingInvestmentBalance),
        endingInvestmentGain: d(mv.endingInvestmentGain),
        endingNetWorth: d(mv.endingNetWorth ?? mv.closingBalance),
        outflowByColumn: Object.fromEntries(
          Object.entries(mv.outflowByColumn).map(([k, v]) => [k, d(v)]),
        ),
      };
    });
  }, [monthlyViews, infOn, infRate]);
  const preDays = Math.max(1, diffDays(prePeriod.startDate, prePeriod.endDate));
  const currentAvail = D(ledger.startingCash).minus(D(summary.reserveAmount));
  const displayMin = probabilityReport.hasBranches
    ? probabilityReport.expectedMinAvailableBuffer
    : summary.globalMinAvailableBuffer;
  const mobileDisplayMinBalance = probabilityReport.hasBranches
    ? D(displayMin).plus(D(summary.reserveAmount)).toFixed(2)
    : summary.globalMinBalance;
  const mobileMinMv = monthlyViews[summary.globalMinPeriodIndex] ?? null;
  const mobileMinIsIntradayDip = Boolean(
    mobileMinMv &&
      D(mobileMinMv.minIntradayBalance).lt(D(mobileMinMv.closingBalance).minus('0.5')),
  );
  const isBufferSafe = D(displayMin).gte(0);
  const mobileAutoKill = useMemo(
    () => computeAutoKillLine(activeViewEntries, monthlyViews, ledger.liquidityPool),
    [activeViewEntries, monthlyViews, ledger.liquidityPool],
  );
  const mobileHitsKillLine =
    D(summary.globalMinBalance).lt(D(mobileAutoKill.breachFloor).minus('0.005')) ||
    summary.firstNegativeDate !== null;
  const firstMonthKey = prePeriod.endDate.slice(0, 7);

  const reserveEntry = entries.find((e) => e.kind === 'reserve' && e.isActive) ?? null;
  const mobilePlanGroups = ledger.planGroups ?? [];
  const validMobileGroupIds = useMemo(
    () => new Set(mobilePlanGroups.map((g) => g.id)),
    [mobilePlanGroups],
  );
  const cashflowEntries = useMemo(
    () => entries.filter((e) => e.kind !== 'reserve'),
    [entries],
  );
  const baseMobileCashflowEntries = useMemo(
    () => cashflowEntries.filter((e) => !e.groupId || !validMobileGroupIds.has(e.groupId)),
    [cashflowEntries, validMobileGroupIds],
  );
  const activeBaseMobileEntries = useMemo(
    () => baseMobileCashflowEntries.filter((e) => e.isActive),
    [baseMobileCashflowEntries],
  );
  const inactiveBaseMobileEntries = useMemo(
    () => baseMobileCashflowEntries.filter((e) => !e.isActive),
    [baseMobileCashflowEntries],
  );
  const mobileMonthlyStruct = useMemo(
    () =>
      computeLedgerMonthlyStructure(
        cashflowEntries.filter((e) => isEntryEffectivelyActive(e, ledger)),
      ),
    [cashflowEntries, ledger],
  );

  const countByKind = useMemo(() => {
    const m: Record<string, number> = { all: activeBaseMobileEntries.length };
    for (const e of activeBaseMobileEntries) {
      m[e.kind] = (m[e.kind] ?? 0) + 1;
    }
    return m;
  }, [activeBaseMobileEntries]);

  const filteredMobileEntries = useMemo(
    () =>
      ledgerFilter === 'all'
        ? activeBaseMobileEntries
        : activeBaseMobileEntries.filter((e) => e.kind === ledgerFilter),
    [activeBaseMobileEntries, ledgerFilter],
  );

  const editingEntry = editingEntryId
    ? entries.find((e) => e.id === editingEntryId) ?? null
    : null;

  const isReadOnly = isPreviewMode || strictReadOnly;

  const activeUnexpectedCfg: UnexpectedBufferConfig = isReadOnly
    ? readOnlyUnexpected
    : ledger.unexpectedBuffer ?? {
        enabled: false,
        mode: 'pct_living',
        fixedAmount: '500',
        pctOfLiving: '15',
        dayOfMonth: 28,
      };

  const commitMobileUnexpected = (patch: Partial<UnexpectedBufferConfig>) => {
    const next: UnexpectedBufferConfig = { ...activeUnexpectedCfg, ...patch };
    if (isReadOnly) {
      setReadOnlyUnexpected(next);
    } else {
      onUpdateLedger({ unexpectedBuffer: next });
    }
  };

  const mobileUnexpected = useMemo(() => {
    const applied = applyUnexpectedBufferToEntries(ledger, activeViewEntries, activeUnexpectedCfg);
    if (!activeUnexpectedCfg.enabled || D(applied.monthlyAmount).lte(0)) {
      return {
        active: false,
        monthlyAmount: applied.monthlyAmount,
        livingBaseAmount: applied.livingBaseAmount,
        syntheticEntry: applied.syntheticEntry,
        views: null as MonthlyView[] | null,
        minAvailAfter: summary.globalMinAvailableBuffer,
      };
    }
    const calc = calculateCashflow(ledger, prePeriod, applied.entries);
    const views = infOn
      ? calc.monthlyViews.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
        }))
      : calc.monthlyViews;
    return {
      active: true,
      monthlyAmount: applied.monthlyAmount,
      livingBaseAmount: applied.livingBaseAmount,
      syntheticEntry: applied.syntheticEntry,
      views,
      minAvailAfter: calc.summary.globalMinAvailableBuffer,
    };
  }, [ledger, prePeriod, activeViewEntries, activeUnexpectedCfg, infOn, infRate, summary.globalMinAvailableBuffer]);

  const mobileOwnPoolViews = useMemo<MonthlyView[] | null>(() => {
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
    return infOn
      ? res.ownBuffer.calcAfterBuffer.monthlyViews.map((mv) => ({
          ...mv,
          closingBalance: deflateByInflation(mv.closingBalance, mv.periodIndex, infRate),
        }))
      : res.ownBuffer.calcAfterBuffer.monthlyViews;
  }, [ledger, prePeriod, entries, run, columns, events, monthlyViews, summary, infOn, infRate]);
  const probEntries = useMemo(
    () =>
      cashflowEntries.filter(
        (e) => e.isActive && resolveEntryBranchMode(e) === 'probability',
      ),
    [cashflowEntries],
  );

  const mobileResignKey = cashflowEntries.some((e) => e.isActive)
    ? `resign:${mobileFullFp}:3:0:0:1`
    : null;
  const { data: mobileResignationWindow } = useDeferredCompute(mobileResignKey, () =>
    analyzeResignationWindow(ledger, prePeriod, entries, {
      gapMonths: 3,
      baseCalc: mobileBaseCalc,
    }),
  );

  const mobileWealthGoalPoint = useMemo(
    () =>
      ledger.wealthGoal ? resolveWealthGoalTargetMonth(ledger, prePeriod, ledger.wealthGoal) : null,
    [ledger, prePeriod],
  );

  const { mobilePrimaryMilestones, mobileOverflowMilestones } = useMemo(() => {
    const all = summary.milestones ?? [];
    if (all.length <= 2) {
      return { mobilePrimaryMilestones: all, mobileOverflowMilestones: [] as typeof all };
    }
    const picked: typeof all = [];
    const pickFirst = (pred: (m: (typeof all)[number]) => boolean) => {
      const found = all.find((m) => !picked.includes(m) && pred(m));
      if (found) picked.push(found);
    };
    pickFirst((m) => m.kind === 'min_cash');
    pickFirst((m) => m.kind === 'debt_free');
    if (picked.length < 2) {
      pickFirst((m) => m.kind === 'investment_goal' || m.kind === 'withdrawal_start');
    }
    if (picked.length < 2) {
      pickFirst((m) => m.kind === 'loan_settled' || m.kind === 'turning_point');
    }
    if (picked.length < 2) pickFirst(() => true);
    return {
      mobilePrimaryMilestones: picked,
      mobileOverflowMilestones: all.filter((m) => !picked.includes(m)),
    };
  }, [summary.milestones]);

  const timelineGroups = useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [events]);

  const selectedDayView = useMemo(() => {
    const dt = selectedTimelineDate || defaultMobileDate;
    return getDayView(
      {
        paramsHash: run.paramsHash,
        columns,
        events,
        monthlyViews,
        identityCheck: run.identityCheck,
        summary,
      },
      dt,
    );
  }, [selectedTimelineDate, defaultMobileDate, run, columns, events, monthlyViews, summary]);

  const activeMobileDate = selectedTimelineDate || defaultMobileDate;
  const mobileSelectedDayLogs = useMemo(
    () => (ledger.dailyExpenses ?? []).filter((it) => it.date === activeMobileDate),
    [ledger.dailyExpenses, activeMobileDate],
  );
  const parsedMobileDaySpend = useMemo(
    () =>
      parseQuickDailyExpense(
        mobileDaySpendInput,
        mobileDaySpendCat,
        mobileDayCatTouched,
        mobileDayPayMethod,
        mobileDayPayTouched,
      ),
    [
      mobileDaySpendInput,
      mobileDaySpendCat,
      mobileDayCatTouched,
      mobileDayPayMethod,
      mobileDayPayTouched,
    ],
  );
  const effectiveMobileDayPay = parsedMobileDaySpend?.payMethod ?? mobileDayPayMethod;
  const parsedSheetSpend = useMemo(
    () =>
      parseQuickDailyExpense(
        sheetSpendInput,
        sheetSpendCat,
        sheetSpendCatTouched,
        sheetSpendPay,
        sheetSpendPayTouched,
      ),
    [
      sheetSpendInput,
      sheetSpendCat,
      sheetSpendCatTouched,
      sheetSpendPay,
      sheetSpendPayTouched,
    ],
  );
  const effectiveSheetSpendPay = parsedSheetSpend?.payMethod ?? sheetSpendPay;
  const enabledCreditCards = useMemo(
    () => (ledger.creditCards ?? []).filter((c) => c.enabled),
    [ledger.creditCards],
  );
  const openQuickSpendSheet = () => {
    setSheetSpendDate(todayIso);
    setQuickSpendSheetOpen(true);
  };

  const tabTitle =
    tab === 'overview'
      ? ledger.name
      : tab === 'ledger'
        ? '收支账本'
        : '我的与设置';

  return (
    <div className="min-h-app-screen flex flex-col bg-[var(--canvas)] pb-[calc(5.75rem+env(safe-area-inset-bottom))]">
      {/* Uniform Native-Feel Mobile Top Header (Exact same height & 16px symmetric margins across all 3 tabs!) */}
      <header className="safe-top safe-x sticky top-0 z-30 border-b border-zinc-200/75 bg-white/92 pb-3 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/92">
        <div className="duo-container mx-auto flex h-9 w-full max-w-[680px] items-center justify-between gap-2.5 md:max-w-[1040px]">
          <div className="flex min-w-0 items-center gap-2">
            <BrandMark size="sm" />
            <h1 className="truncate text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {tabTitle}
            </h1>
          </div>

          {strictReadOnly ? (
            <div className="flex shrink-0 items-center gap-1.5">
              {onExportExcel && (
                <button
                  type="button"
                  onClick={onExportExcel}
                  className="btn-press inline-flex h-9 items-center gap-1 rounded-xl bg-zinc-900 px-3 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Excel</span>
                </button>
              )}
              {onExportPdf && (
                <button
                  type="button"
                  onClick={onExportPdf}
                  className="btn-press inline-flex h-9 items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <FileText className="h-3.5 w-3.5 text-rose-600" />
                  <span>PDF</span>
                </button>
              )}
            </div>
          ) : (
            !isPreviewMode && (
              <div className="flex shrink-0 items-center gap-1.5">
                {onOpenAiCopilot && (
                  <button
                    type="button"
                    onClick={() => onOpenAiCopilot()}
                    title="本地 AI 财务副驾"
                    aria-label="本地 AI 财务副驾"
                    className="btn-icon relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-violet-200/90 bg-violet-50/75 text-violet-700 hover:bg-violet-100/80 dark:border-violet-500/30 dark:bg-violet-500/12 dark:text-violet-300"
                  >
                    <Bot className="h-4 w-4" />
                    {aiConfigured && (
                      <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-teal-500" />
                    )}
                  </button>
                )}
                {cloudAuth && onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => (cloudAuth.isSignedIn ? setTab('profile') : onOpenAuth('login'))}
                    title={cloudAuth.isSignedIn ? '已同步云端' : '登录同步云端'}
                    aria-label={cloudAuth.isSignedIn ? '已同步云端' : '登录同步云端'}
                    className={`btn-press relative inline-flex h-9 items-center justify-center gap-1 rounded-xl text-xs font-semibold ${
                      cloudAuth.isSignedIn
                        ? 'w-9 bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'border border-zinc-200 bg-zinc-50 px-2.5 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
                    }`}
                  >
                    {cloudAuth.syncStatus === 'offline' ? (
                      <CloudOff className="h-4 w-4" />
                    ) : (
                      <Cloud
                        className={`h-4 w-4 ${cloudAuth.syncStatus === 'syncing' ? 'animate-pulse' : ''}`}
                      />
                    )}
                    {!cloudAuth.isSignedIn && <span>登录</span>}
                    {cloudAuth.isSignedIn && cloudAuth.syncStatus !== 'offline' && (
                      <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-teal-500" />
                    )}
                  </button>
                )}
                {tab === 'overview' && onAddDailyExpense ? (
                  <button
                    type="button"
                    onClick={openQuickSpendSheet}
                    className="btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>记消费</span>
                  </button>
                ) : tab !== 'profile' ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNewEntry(tab === 'ledger' && ledgerFilter !== 'all' ? ledgerFilter : 'oneoff')
                    }
                    className="btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-zinc-900 px-3 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>记条目</span>
                  </button>
                ) : null}
              </div>
            )
          )}
        </div>

        {strictReadOnly ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs text-teal-900 dark:bg-teal-500/15 dark:text-teal-200">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Eye className="h-3.5 w-3.5" />
              <span>只读展示页面 · 不含编辑功能</span>
            </span>
          </div>
        ) : isPreviewMode ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs text-teal-900 dark:bg-teal-500/15 dark:text-teal-200">
            <span className="truncate font-medium">只读预览模式</span>
            <div className="flex shrink-0 items-center gap-1.5">
              {onSavePreview && (
                <button
                  type="button"
                  onClick={onSavePreview}
                  className="btn-press rounded-lg bg-teal-600 px-2.5 py-1 font-semibold text-white"
                >
                  导入保存
                </button>
              )}
              {onExitPreview && (
                <button
                  type="button"
                  onClick={onExitPreview}
                  className="btn-press rounded-lg bg-white px-2.5 py-1 font-medium text-teal-800 dark:bg-zinc-900 dark:text-teal-300"
                >
                  退出
                </button>
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main className="duo-container safe-x mx-auto w-full max-w-[680px] flex-1 space-y-4 pt-4 md:max-w-[1040px]">
        {/* Smooth Crossfade Tab Body */}
        <div key={tab} className="animate-view-enter">
        {/* ==================== TAB 1: OVERVIEW (Unified Living Timeline + Inline Calendar Switch) ==================== */}
        {tab === 'overview' && (
          <div className="space-y-4 md:space-y-5">
            {/* Compact Top View Switch (走势 | 日历) + Share Poster Icon */}
            <div className="flex items-center justify-between gap-2">
              <SegmentedTabs
                variant="nav"
                value={overviewSubView}
                onChange={setOverviewSubView}
                items={[
                  { id: 'chart', label: '走势' },
                  { id: 'timeline', label: '日历' },
                ]}
              />
              {onOpenPoster && (
                <button
                  type="button"
                  onClick={() => (onOpenFateQuiz ? onOpenFateQuiz('ledger') : onOpenPoster())}
                  className="btn-press inline-flex h-8 items-center gap-1 rounded-xl border border-zinc-200/80 bg-white px-2.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <ImageDown className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>晒图</span>
                </button>
              )}
            </div>

            {/* Mobile Non-destructive Plan Group Exclusion Bar + Risk Alert */}
            {mobilePlanGroups.length > 0 && onToggleExcludeGroup && (
              <PlanGroupFilterBar
                compact
                planGroups={mobilePlanGroups}
                excludedGroupIds={excludedGroupIds}
                onToggleExcludeGroup={onToggleExcludeGroup}
                onResetExcluded={onResetExcludedGroups}
                analysis={mobilePlanGroupsAnalysis}
                showPureBaseOverlay={showMobileBaseOverlay}
                onTogglePureBaseOverlay={() => {
                  setShowMobileBaseOverlay((v) => !v);
                  if (overviewSubView !== 'chart') setOverviewSubView('chart');
                  if (mobileChartMode !== 'panorama' && mobileChartMode !== 'balance') {
                    setMobileChartMode('panorama');
                  }
                }}
                onJumpToDate={(d) => {
                  setSelectedTimelineDate(d);
                  setOverviewSubView('timeline');
                }}
              />
            )}

            {overviewSubView === 'timeline' ? (
              <div className="space-y-3.5">
                {/* Today-Anchored Selected Day Card + Quick-Log */}
                <div className="surface-card rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                        {activeMobileDate}
                      </span>
                      {activeMobileDate === todayIso && (
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                          今天
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedTimelineDate(defaultMobileDate)}
                        className={`btn-press rounded-lg px-2.5 py-1 text-xs font-medium ${
                          activeMobileDate === defaultMobileDate
                            ? 'bg-teal-600 text-white'
                            : 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                        }`}
                      >
                        回到今天
                      </button>
                      <input
                        type="date"
                        value={activeMobileDate}
                        onChange={(e) => e.target.value && setSelectedTimelineDate(e.target.value)}
                        aria-label="选择日期"
                        className="h-7 rounded-lg border border-zinc-200 bg-white px-2 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </div>
                  </div>

                  {selectedDayView && (
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-50 p-3 text-xs tabular-nums dark:bg-zinc-900/70">
                      <div>
                        <div className="text-[11px] text-zinc-400">日初</div>
                        <div className="mt-0.5 font-semibold text-zinc-700 dark:text-zinc-300">
                          {fmtMoney(selectedDayView.openingBalance)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-zinc-400">日终余额</div>
                        <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
                          {fmtMoney(selectedDayView.closingBalance)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-zinc-400">可花余额</div>
                        <div
                          className={`mt-0.5 font-bold ${
                            D(selectedDayView.availableBuffer).lt(0)
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          {fmtMoney(selectedDayView.availableBuffer)}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedDayView && selectedDayView.events.length > 0 ? (
                    <div className="space-y-1.5 text-xs tabular-nums">
                      {selectedDayView.events.map((ev) => {
                        const fm = FLOW_TYPE_META[ev.flowType];
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between rounded-xl bg-zinc-50/90 px-3 py-2 dark:bg-zinc-900/60"
                          >
                            <div className="flex min-w-0 items-center gap-1.5 pr-2">
                              <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                                {ev.title}
                              </span>
                              {ev.groupName && (
                                <span className="shrink-0 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                                  {ev.groupName}
                                </span>
                              )}
                            </div>
                            <span className={`shrink-0 font-bold ${fm.textClass}`}>
                              {fmtDelta(ev.signedCashDelta)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-400">当日无固定收支变动</div>
                  )}

                  {/* Selected Day's Daily Expenses + Quick-Log */}
                  <div className="space-y-2 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                        <Wallet className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                        <span>当日日常花销</span>
                      </span>
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {mobileSelectedDayLogs.length > 0
                          ? `共 ${mobileSelectedDayLogs.length} 笔`
                          : '归入本月生活费预算'}
                      </span>
                    </div>

                    {mobileSelectedDayLogs.length > 0 && (
                      <div className="space-y-1.5">
                        {mobileSelectedDayLogs.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-xs tabular-nums dark:bg-zinc-900/60"
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                                {DAILY_EXPENSE_CATEGORY_LABEL[item.category]}
                              </span>
                              {item.payMethod === 'credit_card' && (
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                  刷卡
                                </span>
                              )}
                              <span className="truncate font-medium">
                                {item.note || DAILY_EXPENSE_CATEGORY_LABEL[item.category]}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="font-semibold">{`-${fmtMoney(item.amount)}`}</span>
                              {!isReadOnly && onDeleteDailyExpense && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteDailyExpense(item.id)}
                                  className="rounded p-1 text-zinc-400 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isReadOnly && onAddDailyExpense && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!parsedMobileDaySpend) return;
                          onAddDailyExpense({
                            date: activeMobileDate,
                            amount: parsedMobileDaySpend.amount,
                            category: parsedMobileDaySpend.category,
                            payMethod: parsedMobileDaySpend.payMethod,
                            note:
                              parsedMobileDaySpend.note ||
                              DAILY_EXPENSE_CATEGORY_LABEL[parsedMobileDaySpend.category],
                          });
                          setMobileDaySpendInput('');
                          setMobileDayCatTouched(false);
                          setMobileDayPayTouched(false);
                        }}
                        className="space-y-2"
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            aria-label="当日日常花销"
                            data-spotlight-submit="true"
                            value={mobileDaySpendInput}
                            onChange={(e) => setMobileDaySpendInput(e.target.value)}
                            placeholder="如：午饭 18+12 或 260 刷卡"
                            className="h-9 min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3 text-sm focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                          />
                          <button
                            type="submit"
                            disabled={!parsedMobileDaySpend}
                            className="btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>
                              {parsedMobileDaySpend?.hadExpression
                                ? `= ${fmtMoney(parsedMobileDaySpend.amount)}`
                                : '记消费'}
                            </span>
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap gap-1">
                            {DAILY_EXPENSE_CATEGORY_OPTIONS.map((opt) => {
                              const active =
                                (parsedMobileDaySpend?.category ?? mobileDaySpendCat) === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    setMobileDaySpendCat(opt.value);
                                    setMobileDayCatTouched(true);
                                  }}
                                  className={`rounded-lg px-2 py-1 text-[11px] font-medium ${
                                    active
                                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          <div className="inline-flex shrink-0 items-center rounded-lg bg-zinc-100 p-0.5 text-[11px] dark:bg-zinc-800">
                            <button
                              type="button"
                              onClick={() => {
                                setMobileDayPayMethod('cash');
                                setMobileDayPayTouched(true);
                              }}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                                effectiveMobileDayPay === 'cash'
                                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                                  : 'text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              <Banknote className="h-3 w-3" />
                              <span>现金</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMobileDayPayMethod('credit_card');
                                setMobileDayPayTouched(true);
                              }}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                                effectiveMobileDayPay === 'credit_card'
                                  ? 'bg-amber-500 text-white shadow-2xs'
                                  : 'text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>刷卡</span>
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                </div>

                {timelineGroups.length === 0 ? (
                  <div className="surface-card rounded-2xl py-10 text-center text-sm text-zinc-400">
                    添加收支条目后，这里会按日期展示每日进出账流水
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {timelineGroups.map(([date, dayEvs]) => {
                      const lastEv = dayEvs[dayEvs.length - 1];
                      const isExpanded = activeMobileDate === date;
                      const isTodayRow = date === todayIso;
                      return (
                        <div key={date} className="surface-card overflow-hidden rounded-2xl">
                          <button
                            type="button"
                            onClick={() => setSelectedTimelineDate(date)}
                            className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left tabular-nums"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                                <span>{date}</span>
                                {isTodayRow && (
                                  <span className="rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    今
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 truncate text-xs text-zinc-400">
                                {dayEvs.map((e) => e.title).join(' · ')}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <div className="text-[15px] font-bold text-zinc-900 dark:text-zinc-100">
                                {fmtMoney(lastEv.balanceAfter)}
                              </div>
                              <ChevronRight
                                className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ease-out ${
                                  isExpanded ? 'rotate-90 text-zinc-700 dark:text-zinc-200' : ''
                                }`}
                              />
                            </div>
                          </button>
                          <div className="collapse-grid" data-open={isExpanded ? 'true' : 'false'}>
                            <div className="collapse-inner">
                              {selectedDayView && isExpanded && (
                                <div className="space-y-2 border-t border-zinc-100 bg-zinc-50/80 px-4 py-3 text-sm tabular-nums dark:border-zinc-800 dark:bg-zinc-900/60">
                                  {selectedDayView.events.map((ev) => {
                                    const fm = FLOW_TYPE_META[ev.flowType];
                                    return (
                                      <div
                                        key={ev.id}
                                        className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 dark:bg-zinc-900"
                                      >
                                        <span className="truncate pr-2 font-medium">{ev.title}</span>
                                        <span className={`shrink-0 font-bold ${fm.textClass}`}>
                                          {fmtDelta(ev.signedCashDelta)}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (() => {
            const mobileChartCard = (
              <div className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SegmentedTabs
                    variant="nav"
                    value={mobileChartMode}
                    onChange={setMobileChartMode}
                    items={[
                      { id: 'panorama', label: '全貌' },
                      { id: 'balance', label: '余额' },
                      { id: 'pension', label: '养老金' },
                      { id: 'cashflow', label: '收支' },
                      { id: 'breakdown', label: '去向' },
                    ]}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {(mobileChartMode === 'panorama' || mobileChartMode === 'balance') && (
                      <button
                        type="button"
                        onClick={() => setShowMobileStressBand((v) => !v)}
                        className={`btn-press inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium ${
                          showMobileStressBand
                            ? 'bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-300'
                            : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        <Dice5 className="h-3.5 w-3.5" />
                        <span>{mobileGlobalSnapshot.hasCashFluctuation ? '抗压·浮动' : '抗压'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updatePrefs({ inflationEnabled: !infOn })}
                      className={`btn-press inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium ${
                        infOn
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                      title="通胀折现"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      <span>{infOn ? '现值' : '通胀'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeUnexpectedCfg.enabled) {
                          const hasLiving = D(mobileUnexpected.livingBaseAmount).gt(0);
                          commitMobileUnexpected({
                            enabled: true,
                            mode: hasLiving ? 'pct_living' : 'fixed',
                            pctOfLiving: activeUnexpectedCfg.pctOfLiving || '15',
                            fixedAmount: activeUnexpectedCfg.fixedAmount || '500',
                          });
                          setShowMobileUnexpected(true);
                        } else {
                          setShowMobileUnexpected((v) => !v);
                        }
                      }}
                      className={`btn-press inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium ${
                        mobileUnexpected.active
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                      title="意外支出冗余"
                    >
                      <Umbrella className="h-3.5 w-3.5" />
                      <span>意外</span>
                    </button>
                    <Select
                      size="sm"
                      variant="subtle"
                      className="w-[82px]"
                      align="right"
                      value={String(ledger.horizonMonths)}
                      onChange={(v) => onUpdateLedger({ horizonMonths: Number(v) })}
                      options={[
                        ...[6, 12, 24, 36, 60, 120, 180, 240, 360, 600, 1200].map((m) => ({
                          value: String(m),
                          label: m >= 12 && m % 12 === 0 ? `${m / 12} 年` : `${m} 月`,
                        })),
                        ...([6, 12, 24, 36, 60, 120, 180, 240, 360, 600, 1200].includes(ledger.horizonMonths)
                          ? []
                          : [{ value: String(ledger.horizonMonths), label: `${ledger.horizonMonths} 月` }]),
                      ]}
                    />
                  </div>
                </div>

                {(showMobileUnexpected || mobileUnexpected.active) && (
                  <div className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/55 p-3 text-xs dark:border-amber-500/25 dark:bg-amber-500/10">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-900 dark:text-amber-200">
                        <Umbrella className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        <span>
                          {mobileUnexpected.active
                            ? `意外冗余 -${fmtMoney(mobileUnexpected.monthlyAmount)}/月`
                            : '意外支出冗余'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          commitMobileUnexpected({ enabled: false });
                          setShowMobileUnexpected(false);
                        }}
                        className="text-[11px] text-zinc-500"
                      >
                        关闭
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 tabular-nums">
                      {['10', '15', '20'].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            commitMobileUnexpected({
                              enabled: true,
                              mode: 'pct_living',
                              pctOfLiving: pct,
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            activeUnexpectedCfg.mode === 'pct_living' &&
                            activeUnexpectedCfg.pctOfLiving === pct
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-white text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                          }`}
                        >
                          {`生活费 +${pct}%`}
                        </button>
                      ))}
                      {['300', '500', '1000'].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() =>
                            commitMobileUnexpected({
                              enabled: true,
                              mode: 'fixed',
                              fixedAmount: amt,
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            activeUnexpectedCfg.mode === 'fixed' &&
                            activeUnexpectedCfg.fixedAmount === amt
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-white text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                          }`}
                        >
                          {`+${fmtMoney(amt)}`}
                        </button>
                      ))}
                    </div>
                    {mobileUnexpected.active && (
                      <div className="flex items-center justify-between border-t border-amber-200/60 pt-2 text-[11px] tabular-nums dark:border-amber-500/20">
                        <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300">
                          <span>含冗余最低可花</span>
                          <strong
                            className={
                              D(mobileUnexpected.minAvailAfter).lt(0)
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-800 dark:text-amber-300'
                            }
                          >
                            {fmtMoney(mobileUnexpected.minAvailAfter)}
                          </strong>
                        </span>
                        {!isReadOnly &&
                          onSolidifyUnexpectedBuffer &&
                          mobileUnexpected.syntheticEntry && (
                            <button
                              type="button"
                              onClick={() => {
                                const syn = mobileUnexpected.syntheticEntry!;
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
                                commitMobileUnexpected({ enabled: false });
                                setShowMobileUnexpected(false);
                              }}
                              className="rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white"
                            >
                              固化为账本条目
                            </button>
                          )}
                      </div>
                    )}
                  </div>
                )}

                <div key={mobileChartMode} className="animate-field-swap">
                  {mobileChartMode === 'panorama' && (
                    <NetWorthWealthChart
                      compact
                      monthlyViews={mobileChartViews}
                      summary={summary}
                      stressBandSeries={showMobileStressBand ? mobileGlobalSnapshot.stressSeries : null}
                      pureBaseOverlayViews={mobilePureBaseViews}
                      whatIfOverlayViews={mobileInlineWhatIf?.views ?? null}
                      whatIfLabel="假设支出后"
                      reserveAmount={summary.reserveAmount}
                      killLineFloor={mobileAutoKill.killLineAmount}
                      extraMilestones={mobileRetirementMilestones}
                      wealthGoalPoint={mobileWealthGoalPoint}
                      birthDate={ledger.birthDate}
                      height={216}
                      onSelectPeriod={(mv) => setDrilldownPeriod(mv.periodIndex)}
                    />
                  )}
                  {mobileChartMode === 'balance' && (
                    <MiniSparkline
                      monthlyViews={mobileChartViews}
                      reserveAmount={summary.reserveAmount}
                      killLineFloor={mobileAutoKill.killLineAmount}
                      unexpectedOverlayViews={mobileUnexpected.views}
                      ownPoolOverlayViews={mobileOwnPoolViews}
                      whatIfOverlayViews={mobileInlineWhatIf?.views ?? mobilePureBaseViews}
                      whatIfLabel={
                        mobileInlineWhatIf
                          ? '假设支出后'
                          : mobilePureBaseViews
                            ? '纯基础底盘（不含规划组）'
                            : undefined
                      }
                      stressBandSeries={showMobileStressBand ? mobileGlobalSnapshot.stressSeries : null}
                      milestones={[...(summary.milestones ?? []), ...mobileRetirementMilestones]}
                      cashDips={summary.cashDips}
                      globalMinPeriodIndex={summary.globalMinPeriodIndex}
                      birthDate={ledger.birthDate}
                      height={216}
                      onSelectPeriod={(mv) => setDrilldownPeriod(mv.periodIndex)}
                    />
                  )}
                  {mobileChartMode === 'pension' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-sky-50/75 px-3 py-2 text-[11px] dark:bg-sky-500/10">
                        <span className="truncate font-medium text-zinc-700 dark:text-zinc-200 tabular-nums">
                          {`${mobileGlobalSnapshot.retirement.input.retireAge}岁停工月领 ${formatPosterAmount(
                            mobileGlobalSnapshot.retirement.atRetire.sustainableMonthlyToday,
                            'full_amount',
                            prefs.lang,
                            currencySymbol,
                          )} · 胜率 ${mobileGlobalSnapshot.retirement.survival.monteCarlo.survivalRatePct}%`}
                        </span>
                        {onOpenRetirement && (
                          <button
                            type="button"
                            onClick={onOpenRetirement}
                            className="shrink-0 rounded-lg bg-zinc-900 px-2 py-1 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                          >
                            调整参数
                          </button>
                        )}
                      </div>
                      <PensionTrajectoryChart report={mobileGlobalSnapshot.retirement} height={206} />
                    </div>
                  )}
                  {mobileChartMode === 'cashflow' && (
                    <MonthlyCashflowBarChart
                      monthlyViews={mobileChartViews}
                      birthDate={ledger.birthDate}
                      height={196}
                      onSelectPeriod={(mv) => setDrilldownPeriod(mv.periodIndex)}
                    />
                  )}
                  {mobileChartMode === 'breakdown' && (
                    <ExpenseBreakdownChart
                      monthlyViews={mobileChartViews}
                      columns={columns}
                      horizonMonths={ledger.horizonMonths}
                      height={224}
                    />
                  )}
                </div>

                {/* Compact Trajectory Anchors (Uniform h-7 28px chips) */}
                {mobilePrimaryMilestones.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                    {mobilePrimaryMilestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => setDrilldownPeriod(ms.periodIndex)}
                        className={`btn-press inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium tabular-nums ${
                          ms.kind === 'min_cash'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                            : ms.kind === 'investment_goal'
                              ? 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                              : 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
                        }`}
                      >
                        <span>{ms.title}</span>
                        <span className="opacity-70">
                          {ms.periodIndex === 0 ? '过渡' : `${ms.periodIndex}月`}
                        </span>
                      </button>
                    ))}
                    {mobileOverflowMilestones.length > 0 && (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowMobileMoreMilestones((v) => !v)}
                          className={`btn-press inline-flex h-7 items-center gap-0.5 rounded-full px-2.5 text-xs font-medium tabular-nums ${
                            showMobileMoreMilestones
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          <span>{`+${mobileOverflowMilestones.length} 节点`}</span>
                        </button>
                        {showMobileMoreMilestones && (
                          <>
                            <div
                              onClick={() => setShowMobileMoreMilestones(false)}
                              className="fixed inset-0 z-30"
                            />
                            <div className="animate-pop-in surface-elevated absolute bottom-8 left-0 z-40 w-52 space-y-1 rounded-xl border border-zinc-200/90 p-1.5 text-xs shadow-xl dark:border-zinc-700/90">
                              <div className="px-2 py-1 text-[10px] font-semibold text-zinc-400">
                                其他自动轨迹节点
                              </div>
                              {mobileOverflowMilestones.map((ms) => (
                                <button
                                  key={ms.id}
                                  type="button"
                                  onClick={() => {
                                    setShowMobileMoreMilestones(false);
                                    setDrilldownPeriod(ms.periodIndex);
                                  }}
                                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                  <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                                    {ms.title}
                                  </span>
                                  <span className="shrink-0 text-[10px] text-zinc-400 tabular-nums">
                                    {ms.periodIndex === 0 ? '过渡' : `${ms.periodIndex}月`}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Slim Collapsible Inline "What-If" Footer inside Chart Card (Matches Desktop!) */}
                <div className="rounded-xl border border-zinc-200/75 bg-zinc-50/75 px-2.5 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
                  {mobileWhatIfOpen || mobileInlineWhatIf ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                          <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                          <span>假设花一笔</span>
                        </span>
                        <div className="relative flex-1">
                          <span className="pointer-events-none absolute top-4.5 left-2.5 z-10 -translate-y-1/2 text-xs text-zinc-400">
                            {currencySymbol}
                          </span>
                          <MoneyMathInput
                            value={mobileWhatIfAmount}
                            onValueChange={(v) => {
                              setMobileWhatIfAmount(v);
                              if (mobileChartMode !== 'panorama' && mobileChartMode !== 'balance') {
                                setMobileChartMode('panorama');
                              }
                            }}
                            placeholder="输金额秒看虚线"
                            className="h-9 w-full rounded-lg border border-zinc-200 bg-white pl-6 pr-2.5 text-sm font-semibold tabular-nums focus:border-sky-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileWhatIfAmount('');
                            setMobileWhatIfOpen(false);
                          }}
                          className="shrink-0 rounded-lg px-2 py-1 text-xs text-zinc-400"
                        >
                          {mobileInlineWhatIf ? '清除' : '收起'}
                        </button>
                      </div>
                      {mobileInlineWhatIf && (
                        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                          <span
                            className={`rounded-lg px-2 py-1 font-semibold ${
                              mobileInlineWhatIf.hitsZero
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                : mobileInlineWhatIf.breachesReserve
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                  : 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                            }`}
                          >
                            {`假设后最低可花 ${fmtMoney(mobileInlineWhatIf.minAvailAfter)}`}
                          </span>
                          {!isReadOnly && onSaveInlineWhatIf && (
                            <button
                              type="button"
                              onClick={() => {
                                const s = mobileInlineWhatIf.synthetic;
                                onSaveInlineWhatIf({
                                  kind: s.kind,
                                  name: s.name,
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
                                setMobileWhatIfAmount('');
                                setMobileWhatIfOpen(false);
                              }}
                              className="btn-press rounded-lg bg-teal-600 px-2.5 py-1 font-semibold text-white"
                            >
                              记入账本
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setMobileWhatIfOpen(true)}
                        className="btn-press inline-flex h-7 items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                        <span>假设花一笔</span>
                      </button>
                      <div className="flex items-center gap-1.5">
                        {(onOpenQuickSpendCheck || onOpenDecisionSandbox) && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenQuickSpendCheck
                                ? onOpenQuickSpendCheck()
                                : onOpenDecisionSandbox?.()
                            }
                            className="btn-press inline-flex h-7 items-center rounded-lg bg-white px-2.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700"
                          >
                            消费/大额沙盘
                          </button>
                        )}
                        {onOpenKillLineRescue && !mobileHitsKillLine && isBufferSafe && (
                          <button
                            type="button"
                            onClick={onOpenKillLineRescue}
                            className="btn-press inline-flex h-7 items-center rounded-lg bg-white px-2.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700"
                          >
                            防线缓冲
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );

            return (
            <>
            <div className="duo-split-grid grid grid-cols-1 gap-3.5 md:grid-cols-2 md:items-start md:gap-5">
              {/* Left Pane (Phone: Hero -> Chart above-the-fold -> Compass -> DailyBudget; Duo: Left Hero+Compass, Right Chart) */}
              <div className="min-w-0 space-y-3.5">
            {/* Compact Dark Fintech Hero Card */}
            <div className="rounded-3xl bg-zinc-900 p-4 text-white shadow-lg dark:ring-1 dark:ring-zinc-800">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{probabilityReport.hasBranches ? '最紧日还可花（加权）' : '最紧日还可花'}</span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 tabular-nums">
                  {probabilityReport.hasBranches
                    ? `达标 ${probabilityReport.safeProbabilityPct}% · ${summary.globalMinDate}`
                    : mobileMinIsIntradayDip
                      ? `最紧日 ${summary.globalMinDate}（盘中低谷）`
                      : `最紧日 ${summary.globalMinDate}`}
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <Money
                  value={displayMin}
                  animate
                  className={`text-[34px] leading-tight font-bold ${
                    isBufferSafe ? 'text-white' : 'text-rose-400'
                  }`}
                />
              </div>

              <div className="mt-1 space-y-0.5 text-xs text-zinc-400 tabular-nums">
                <div>
                  {D(summary.reserveAmount).gt(0)
                    ? probabilityReport.hasBranches
                      ? `加权账面 ${fmtMoney(mobileDisplayMinBalance)} − 备用金 ${fmtMoney(summary.reserveAmount)}`
                      : `当日账面 ${fmtMoney(mobileDisplayMinBalance)} − 备用金 ${fmtMoney(summary.reserveAmount)}`
                    : probabilityReport.hasBranches
                      ? `加权账面 ${fmtMoney(mobileDisplayMinBalance)}（未设备用金）`
                      : `当日账面最低 ${fmtMoney(mobileDisplayMinBalance)}（未设备用金）`}
                </div>
                {probabilityReport.hasBranches && (
                  <div>
                    {`悲观分支 ${fmtMoney(probabilityReport.pessimisticMinAvailableBuffer)} · 乐观分支 ${fmtMoney(probabilityReport.optimisticMinAvailableBuffer)}`}
                  </div>
                )}
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-3 border-t border-zinc-800 pt-3 tabular-nums">
                <div>
                  <div className="text-[11px] text-zinc-400">当前可花</div>
                  <div className="mt-0.5 text-sm font-semibold text-white">
                    {fmtMoney(currentAvail.toFixed(2))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-400">{`距发薪(${preDays}天)`}</div>
                  <div className="mt-0.5 text-sm font-semibold text-amber-300">
                    {`${fmtMoney(summary.prePeriodDailyAvg)}/天`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-zinc-400">
                    {nextTp ? `第${nextTp.periodIndex}月释放` : '期末余额'}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-teal-400">
                    {nextTp ? `+${fmtMoney(nextTp.releasedAmount)}` : fmtMoney(summary.finalBalance)}
                  </div>
                </div>
              </div>

              {!run.identityCheck.passed && (
                <div className="mt-3 flex items-center justify-between border-t border-zinc-800 pt-2.5 text-xs text-zinc-400">
                  <IdentityPill
                    alwaysShowLabel
                    report={run.identityCheck}
                    onClick={() => onOpenModal('identity')}
                  />
                  <span className="tabular-nums">{`期末 ${fmtMoney(summary.finalBalance)}`}</span>
                </div>
              )}
            </div>

            {/* Daily Spending Budget Pool & 3-Sec Quick-Log — Promoted right beneath Hero so Mobile users see it immediately! */}
            <DailyBudgetBar
              compact
              ledger={ledger}
              prePeriod={prePeriod}
              entries={entries}
              readOnly={isReadOnly}
              onAddDailyExpense={onAddDailyExpense}
              onDeleteDailyExpense={onDeleteDailyExpense}
              onSetDailyBudgetOverride={onSetDailyBudgetOverride}
              onCalibrateLivingBudget={onCalibrateLivingBudget}
              onOpenPrePeriodEditor={() => setEditingPre(true)}
              onJumpToDate={(d) => {
                setSelectedTimelineDate(d);
                setOverviewSubView('timeline');
              }}
            />

            {/* On Phone Single-Column: Panorama Chart right after Hero + Daily Budget */}
            {!isDuoWide && mobileChartCard}

            {/* 4 Core Life Compass Lenses (Uniform h-7 28px pills) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(mobileHitsKillLine || !isBufferSafe) && onOpenKillLineRescue && (
                <button
                  type="button"
                  onClick={onOpenKillLineRescue}
                  className="btn-press inline-flex h-7 items-center gap-1 rounded-full bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/35"
                >
                  <LifeBuoy className="h-3.5 w-3.5" />
                  <span>暗礁解危</span>
                </button>
              )}
              {onOpenWealthGoal && (
                <button
                  type="button"
                  onClick={onOpenWealthGoal}
                  className={`btn-press inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold tabular-nums ${
                    mobileWealthGoalPoint
                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35'
                      : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>
                    {mobileWealthGoalPoint
                      ? mobileWealthGoalPoint.targetAge
                        ? `目标 ${mobileWealthGoalPoint.targetAge}岁 ${fmtCompactMoney(mobileWealthGoalPoint.targetNetWorth)}`
                        : `目标 ${mobileWealthGoalPoint.targetMonthKey} ${fmtCompactMoney(mobileWealthGoalPoint.targetNetWorth)}`
                      : '设目标资产'}
                  </span>
                </button>
              )}
              {mobileResignationWindow &&
                (mobileResignationWindow.canResignNow || mobileResignationWindow.earliestSafeMonthKey) && (
                  <button
                    type="button"
                    onClick={() => onOpenDecisionSandbox?.('career_break')}
                    className="btn-press inline-flex h-7 items-center gap-1 rounded-full bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 tabular-nums"
                  >
                    <Briefcase className="h-3.5 w-3.5" />
                    <span>
                      {mobileResignationWindow.canResignNow
                        ? '随时可离职 · 扛3月空窗'
                        : `可安全离职 ${mobileResignationWindow.earliestSafeMonthKey!.slice(2)} (${mobileResignationWindow.earliestSafePeriodIndex}月)`}
                    </span>
                  </button>
                )}
              {mobileEarliestRetireAge !== null && (
                <button
                  type="button"
                  onClick={() => (onOpenRetirement ? onOpenRetirement() : setMobileChartMode('pension'))}
                  className="btn-press inline-flex h-7 items-center gap-1 rounded-full bg-sky-50 px-2.5 text-xs font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300 tabular-nums"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>{`可停工维持 ${mobileEarliestRetireAge}岁`}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenStressCheckup ? onOpenStressCheckup() : setShowMobileStressBand((v) => !v)
                }
                className="btn-press inline-flex h-7 items-center gap-1 rounded-full bg-violet-50 px-2.5 text-xs font-semibold text-violet-800 dark:bg-violet-500/15 dark:text-violet-300 tabular-nums"
              >
                <Dice5 className="h-3.5 w-3.5" />
                <span>{`抗压 ${mobileGlobalSnapshot.grade}级 · ${mobileGlobalSnapshot.runwayDays}天`}</span>
              </button>
            </div>

            {/* Empty Quick-Add Prompt if user hasn't added any items yet */}
            {cashflowEntries.length === 0 && (
              <div className="surface-card rounded-2xl p-5 space-y-3">
                <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  先记下第一笔收入或支出
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { label: '+ 收入入账', kind: 'income' as EntryKind },
                      { label: '+ 日常固定', kind: 'recurring' as EntryKind },
                      { label: '+ 分期还款', kind: 'liability' as EntryKind },
                      { label: '+ 单笔计划', kind: 'oneoff' as EntryKind },
                      { label: '+ 定投理财', kind: 'investment' as EntryKind },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => onOpenNewEntry(item.kind)}
                      className="min-h-[46px] rounded-xl bg-zinc-100 px-3 py-2.5 text-sm font-medium text-zinc-900 active:scale-[0.98] dark:bg-zinc-800 dark:text-zinc-100"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Touch-Friendly Choice (Do vs Skip) & Probability Sliders Card */}
            {(probabilityReport.decisionComparisons.length > 0 || probEntries.length > 0) && (
              <div className="surface-card rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                    <GitBranch className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <span>
                      {probabilityReport.hasChoiceBranches && !probabilityReport.hasChanceBranches
                        ? `抉择分支（${probabilityReport.branchCount} 方案）`
                        : `分支推演（${probabilityReport.branchCount} 分支）`}
                    </span>
                  </span>
                  {probabilityReport.hasChanceBranches && (
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300 tabular-nums">
                      {`达标 ${probabilityReport.safeProbabilityPct}%`}
                    </span>
                  )}
                </div>

                {probabilityReport.decisionComparisons.length > 0 && (
                  <div className="space-y-3">
                    {probabilityReport.decisionComparisons.map((cmp) => (
                      <div
                        key={cmp.entryId}
                        className="rounded-xl border border-violet-200/80 bg-violet-50/35 p-3.5 space-y-2.5 dark:border-violet-500/30 dark:bg-violet-500/10"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                            <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-500/25 dark:text-violet-300">
                              做/不做
                            </span>
                            <span>{cmp.name}</span>
                          </span>
                          <span className="text-xs font-medium text-zinc-500 tabular-nums">
                            {fmtMoney(cmp.occursAmount)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                          <div className="rounded-lg bg-white p-2.5 dark:bg-zinc-900/70">
                            <div className="text-zinc-400">做（执行）</div>
                            <div
                              className={`mt-1 text-sm font-bold ${
                                D(cmp.doMinAvailableBuffer).lt(0)
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-teal-700 dark:text-teal-400'
                              }`}
                            >
                              {fmtMoney(cmp.doMinAvailableBuffer)}
                            </div>
                          </div>
                          <div className="rounded-lg bg-white p-2.5 dark:bg-zinc-900/70">
                            <div className="text-zinc-400">不做（放弃）</div>
                            <div
                              className={`mt-1 text-sm font-bold ${
                                D(cmp.skipMinAvailableBuffer).lt(0)
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-teal-700 dark:text-teal-400'
                              }`}
                            >
                              {fmtMoney(cmp.skipMinAvailableBuffer)}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs tabular-nums">
                          <span className="inline-flex flex-wrap items-center gap-1 text-zinc-500">
                            <span>做 vs 不做：</span>
                            <strong
                              className={
                                D(cmp.minAvailDelta).lt(0)
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : D(cmp.minAvailDelta).gt(0)
                                    ? 'text-teal-700 dark:text-teal-400'
                                    : 'text-zinc-700 dark:text-zinc-300'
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
                          {!isReadOnly && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateEntry(
                                    cmp.entryId,
                                    { branchMode: 'certain', probability: 100, confirmedStatus: 'confirmed', isActive: true },
                                    true,
                                  )
                                }
                                className="rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                拍板：选做
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateEntry(
                                    cmp.entryId,
                                    { branchMode: 'certain', probability: 100, confirmedStatus: 'confirmed', isActive: false },
                                    true,
                                  )
                                }
                                className="rounded-lg bg-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                              >
                                放弃
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {probEntries.length > 0 && (
                  <div className="space-y-4">
                    {probEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-zinc-50 p-3.5 space-y-2 dark:bg-zinc-900/70"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {entry.name}
                          </span>
                          <span className="font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                            {entry.probability ?? 50}%
                          </span>
                        </div>
                        {!isReadOnly && (
                          <ProbabilitySlider
                            touch
                            value={entry.probability ?? 50}
                            onChange={(next) =>
                              onUpdateEntry(
                                entry.id,
                                {
                                  branchMode: next >= 100 ? 'certain' : 'probability',
                                  probability: next,
                                  confirmedStatus: next >= 100 ? 'confirmed' : 'assumed',
                                },
                                true,
                              )
                            }
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            </div>

            {/* Right Pane (Right Screen on Duo): Multi-Dimension Chart + Compounding + Monthly Cards */}
            <div className="min-w-0 space-y-3.5">
            {isDuoWide && mobileChartCard}

            {/* Mobile Investment Goal & Compounding Card */}
            {hasInvestments && invSummary && (
              <div className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                    <TrendingUp className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                    <span>定投复利预期</span>
                  </span>
                  <span className="text-sm font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                    {fmtMoney(invSummary.totalEndingBalance)}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs tabular-nums dark:bg-zinc-900/70">
                  <span className="text-zinc-500">{`本金 ${fmtMoney(invSummary.totalPrincipal)}`}</span>
                  <span className="font-semibold text-violet-600 dark:text-violet-400">
                    {`收益 ${fmtDelta(invSummary.totalGain)}`}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {invSummary.plans.map((plan) => (
                    <div
                      key={plan.entryId}
                      className="rounded-xl border border-zinc-200/75 p-3 space-y-1.5 text-xs tabular-nums dark:border-zinc-800"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {plan.name}
                        </span>
                        <span className="font-bold text-violet-600 dark:text-violet-400">
                          {fmtMoney(plan.endingBalance)}
                        </span>
                      </div>
                      <div className="text-zinc-400">
                        {plan.contributionMode === 'surplus_pct'
                          ? `月余 ${plan.surplusPct ?? '0'}% · 月均 ${fmtMoney(plan.avgMonthlyContribution ?? '0')} · `
                          : plan.contributionMode === 'excess_cash_pct'
                            ? `超备用金 ${plan.surplusPct ?? '0'}% · 月均 ${fmtMoney(plan.avgMonthlyContribution ?? '0')} · `
                            : ''}
                        {plan.stageSummary
                          ? `${plan.stageCount} 阶段：${plan.stageSummary}`
                          : `年化 ${plan.effectiveAnnualRatePct}% · 月化 ${plan.effectiveMonthlyRatePct}%`}
                      </div>
                      {plan.targetAmount && (
                        <div className="flex items-center justify-between pt-1">
                          <span className="inline-flex items-center gap-1 text-zinc-500">
                            <Target className="h-3.5 w-3.5 text-amber-500" />
                            <span>{`目标 ${fmtMoney(plan.targetAmount)}`}</span>
                          </span>
                          <span className="font-semibold text-teal-700 dark:text-teal-400">
                            {plan.targetReachedMonth
                              ? `${plan.targetReachedMonth} 达成`
                              : `进度 ${plan.targetProgressPct ?? 0}%`}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Expandable Monthly Cards — Full-width balanced 2-col grid below Bento, capped to 6 periods initially */}
            </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                  各月结余明细
                </span>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {`共 ${monthlyViews.length} 期`}
                </span>
              </div>
              <div className="duo-split-grid grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {(showAllMonths ? monthlyViews : monthlyViews.slice(0, 6)).map((mv) => {
                const isOpen = expandedMonth === mv.monthKey;
                const isMin = mv.periodIndex === summary.globalMinPeriodIndex;
                return (
                  <div
                    key={mv.monthKey}
                    className={`surface-card overflow-hidden rounded-2xl ${
                      isMin ? 'ring-1.5 ring-rose-300 dark:ring-rose-500/40' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMonth(isOpen ? null : mv.monthKey)}
                      className="flex min-h-[68px] w-full items-center justify-between px-4 py-3.5 text-left tabular-nums active:bg-zinc-50 dark:active:bg-zinc-900/50"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                          <span>{mv.periodIndex === 0 ? '过渡期' : `第 ${mv.periodIndex} 月`}</span>
                          <span className="text-xs font-normal text-zinc-400">
                            {mv.periodIndex === 0 ? mv.startDate.slice(5) : mv.monthKey}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-zinc-400">
                          +{fmtMoney(mv.totalInflow)} · -{fmtMoney(mv.totalOutflow)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 text-right">
                        <div>
                          <div className="text-[15px] font-bold text-zinc-900 dark:text-zinc-100">
                            {fmtMoney(mv.closingBalance)}
                          </div>
                          <div
                            className={`mt-0.5 text-xs ${
                              D(mv.availableBuffer).lt(0)
                                ? mv.reserveCheckActive
                                  ? 'font-semibold text-rose-600'
                                  : 'text-amber-600'
                                : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {`可花 ${fmtMoney(mv.availableBuffer)}`}
                          </div>
                        </div>
                        <ChevronRight
                          className={`h-5 w-5 text-zinc-400 transition-transform duration-200 ease-out ${
                            isOpen ? 'rotate-90 text-zinc-700 dark:text-zinc-200' : ''
                          }`}
                        />
                      </div>
                    </button>

                    <div className="collapse-grid" data-open={isOpen ? 'true' : 'false'}>
                      <div className="collapse-inner">
                        <div className="space-y-2 border-t border-zinc-100 bg-zinc-50/70 px-4 py-3.5 text-sm tabular-nums dark:border-zinc-800 dark:bg-zinc-900/60">
                          <div className="flex justify-between">
                            <span className="text-zinc-400">期初余额</span>
                            <span className="font-medium">{fmtMoney(mv.openingBalance)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-400">自有进账</span>
                            <span className="font-medium text-teal-700 dark:text-teal-400">
                              {fmtMoney(mv.ownInflowTotal)}
                            </span>
                          </div>
                          {Object.entries(mv.outflowByColumn).map(([colKey, amt]) => {
                            const col = columns.find((c) => c.key === colKey);
                            return (
                              <div key={colKey} className="flex justify-between text-xs">
                                <span className="text-zinc-500">{col?.label ?? colKey}</span>
                                <span className="font-medium">-{fmtMoney(amt)}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
              {monthlyViews.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllMonths((v) => !v)}
                  className="btn-press flex w-full items-center justify-center rounded-2xl border border-zinc-200/80 bg-white/80 py-2.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300"
                >
                  {showAllMonths ? '收起明细' : `展开全部 ${monthlyViews.length} 期`}
                </button>
              )}
            </div>
            </>
            );
            })()}
          </div>
        )}

        {/* ==================== TAB 2: LEDGER ==================== */}
        {tab === 'ledger' && (
          <div className="space-y-4">
            {/* Baseline Settings Card + Inline Reality Check-In Strip */}
            <div className="space-y-2.5">
              {isReadOnly ? (
                <div className="surface-card flex min-h-[72px] w-full items-center justify-between rounded-2xl px-4 py-4 text-left tabular-nums">
                  <div>
                    <div className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                      账户基准与应急备用金
                    </div>
                    <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {`起算 ${fmtMoney(ledger.startingCash)} · 过渡期 -${fmtMoney(prePeriod.actualSpent)} · 备用金 ${fmtMoney(summary.reserveAmount)}`}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingPre(true)}
                  className="surface-card flex min-h-[72px] w-full items-center justify-between rounded-2xl px-4 py-4 text-left tabular-nums active:scale-[0.99]"
                >
                  <div>
                    <div className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                      账户基准与应急备用金
                    </div>
                    <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {`起算 ${fmtMoney(ledger.startingCash)} · 过渡期 -${fmtMoney(prePeriod.actualSpent)} · 备用金 ${fmtMoney(summary.reserveAmount)}`}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400" />
                </button>
              )}

              {!isReadOnly && onOpenCheckIn && (
                <button
                  type="button"
                  onClick={onOpenCheckIn}
                  className="btn-press flex w-full items-center justify-between rounded-2xl border border-sky-200/80 bg-sky-50/60 px-4 py-2.5 text-xs font-semibold text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>
                      {latestCheckIn
                        ? `核对今日余额（上次校准 ${latestCheckIn.date.slice(5)}）`
                        : '核对今日真实余额（1 分钟现实校准）'}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 opacity-70" />
                </button>
              )}
            </div>

            {/* Mobile Monthly Cashflow P&L Equation Card (0.5-Second Scan!) */}
            {cashflowEntries.length > 0 && (
              <div className="surface-card rounded-2xl p-3.5 space-y-2.5 tabular-nums">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-teal-50/70 py-2 px-1.5 dark:bg-teal-500/10">
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">月均收入</div>
                    <div className="mt-0.5 truncate text-xs font-bold text-teal-700 dark:text-teal-400">
                      {`+${fmtCompactMoney(mobileMonthlyStruct.monthlyIncome.toFixed(2))}`}
                    </div>
                  </div>
                  <div className="rounded-xl bg-rose-50/70 py-2 px-1.5 dark:bg-rose-500/10">
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">月固定与还债</div>
                    <div className="mt-0.5 truncate text-xs font-bold text-rose-600 dark:text-rose-400">
                      {`-${fmtCompactMoney(mobileMonthlyStruct.monthlyFixedAndDebt.toFixed(2))}`}
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-100/80 py-2 px-1.5 dark:bg-zinc-800/80">
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">月均净留存</div>
                    <div
                      className={`mt-0.5 truncate text-xs font-extrabold ${
                        mobileMonthlyStruct.monthlyNetSurplus.gte(0)
                          ? 'text-zinc-900 dark:text-zinc-50'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {`${mobileMonthlyStruct.monthlyNetSurplus.gte(0) ? '+' : ''}${fmtCompactMoney(
                        mobileMonthlyStruct.monthlyNetSurplus.toFixed(2),
                      )}`}
                    </div>
                  </div>
                </div>
                {mobileMonthlyStruct.monthlyIncome.gt(0) && (
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    {mobileMonthlyStruct.fixedDebtPct > 0 && (
                      <div
                        className="bg-rose-500/80"
                        style={{ width: `${mobileMonthlyStruct.fixedDebtPct}%` }}
                      />
                    )}
                    {mobileMonthlyStruct.investPct > 0 && (
                      <div
                        className="bg-violet-500/85"
                        style={{ width: `${mobileMonthlyStruct.investPct}%` }}
                      />
                    )}
                    {mobileMonthlyStruct.surplusPct > 0 && (
                      <div
                        className="bg-teal-500/85"
                        style={{ width: `${mobileMonthlyStruct.surplusPct}%` }}
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Mobile Built-in Health Self-Audit Radar + High-Interest Debt Payoff Roadmap */}
            <LedgerHealthAndDebtBar
              compact
              ledger={ledger}
              prePeriod={prePeriod}
              entries={entries}
              calc={mobileBaseCalc}
              disabled={isReadOnly}
              onOpenLoanTruthMirror={onOpenLoanTruthMirror}
              onMergeCashIncome={(entryId, amt) => {
                if (onMergeCashIncome) {
                  onMergeCashIncome(entryId, amt);
                } else {
                  onUpdateLedger({
                    startingCash: D(ledger.startingCash || '0').plus(D(amt)).toFixed(2),
                  });
                  onUpdateEntry(entryId, { isActive: false }, true);
                  onCloudSyncToast?.(`已将 ${fmtMoney(amt)} 合并至起算现金，并停用原收入条目`);
                }
              }}
              onSetSurvivalReserve={(amt) => {
                onUpdateReserve(amt, ledger.startDate);
                onCloudSyncToast?.(`已将应急备用金设为 ${fmtMoney(amt)}`);
              }}
              onFillPrePeriodSpend={(amt) => {
                onUpdatePrePeriod({ actualSpent: amt });
                onCloudSyncToast?.(`已预留过渡期花销 ${fmtMoney(amt)}`);
              }}
              onApplyDebtPayoff={(entryId, targetMonthKey) => {
                onUpdateEntry(entryId, { payload: { plannedSettlementMonth: targetMonthKey } }, true);
                onCloudSyncToast?.(`已设为 ${targetMonthKey} 提前结清`);
              }}
              onOpenBaseline={() => !isReadOnly && setEditingPre(true)}
              onSelectEntry={(entryId) => !isReadOnly && setEditingEntryId(entryId)}
            />

            {/* Mobile Collapsible 1-Row Advanced Assets & Accounts Bar */}
            <AdvancedAssetsAndAccountsBar
              compact
              ledger={ledger}
              creditCardAlerts={runData.run.summary.creditCardAlerts}
              disabled={isReadOnly}
              onUpdateLedger={onUpdateLedger}
            />

            {/* Touch-Sized Category Filter Pills with Live Counts */}
            <div className="scroll-rail flex items-center gap-2 overflow-x-auto pb-1">
              {(
                [
                  { key: 'all', label: '全部' },
                  { key: 'income', label: '收入入账' },
                  { key: 'recurring', label: '日常固定' },
                  { key: 'liability', label: '分期还款' },
                  { key: 'oneoff', label: '单笔计划' },
                  { key: 'financing', label: '借贷周转' },
                  { key: 'investment', label: '定投理财' },
                ] as const
              ).map((f) => {
                const cnt = countByKind[f.key] ?? 0;
                const active = ledgerFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setLedgerFilter(f.key)}
                    className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'surface-card text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`text-xs tabular-nums ${active ? 'opacity-70' : 'text-zinc-400'}`}>
                      {cnt}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredMobileEntries.length === 0 ? (
              <div className="surface-card rounded-2xl px-5 py-10 text-center space-y-2.5">
                <div className="text-sm text-zinc-400">
                  {activeBaseMobileEntries.length === 0
                    ? inactiveBaseMobileEntries.length > 0
                      ? '当前基础条目均已停用，可在下方一键恢复启用'
                      : '还没有收支条目，点击右上角「+ 记一笔」开始记录'
                    : '该分类下暂无条目'}
                </div>
                {activeBaseMobileEntries.length > 0 && ledgerFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setLedgerFilter('all')}
                    className="rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {`查看全部 ${activeBaseMobileEntries.length} 条记录`}
                  </button>
                )}
              </div>
            ) : (
              buildSemanticLedgerGroups(filteredMobileEntries)
                .filter((g) => g.entries.length > 0)
                .map((group) => {
                  const groupSummary =
                    group.key === 'income'
                      ? `+${fmtCompactMoney(mobileMonthlyStruct.monthlyIncome.toFixed(2))}/月`
                      : group.key === 'fixed_debt'
                        ? `-${fmtCompactMoney(mobileMonthlyStruct.monthlyFixedAndDebt.toFixed(2))}/月`
                        : group.key === 'oneoff'
                          ? `共 ${group.entries.length} 笔`
                          : `↗${fmtCompactMoney(mobileMonthlyStruct.monthlyInvest.toFixed(2))}/月`;
                  return (
                    <div key={group.key} className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${group.dotClass}`} />
                          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                            {group.title}
                          </span>
                          <span className={`text-[11px] font-semibold tabular-nums ${group.accentTextClass}`}>
                            {groupSummary}
                          </span>
                        </div>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => onOpenNewEntry(group.addKinds[0].kind)}
                            className="inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] font-medium text-zinc-500 active:bg-zinc-100 dark:text-zinc-400"
                          >
                            <Plus className="h-3 w-3" />
                            <span>添加</span>
                          </button>
                        )}
                      </div>
                      <div className="surface-card divide-y divide-zinc-100 overflow-hidden rounded-2xl dark:divide-zinc-800">
                        {group.entries.map((entry) => {
                          const isJustCreated = lastCreated?.entryId === entry.id;
                          return (
                          <button
                            key={entry.id}
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => !isReadOnly && setEditingEntryId(entry.id)}
                            className={`flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left ${isReadOnly ? 'cursor-default' : 'active:bg-zinc-50 dark:active:bg-zinc-900/50'} ${
                              isJustCreated ? 'animate-recalc-flash bg-teal-50/40 dark:bg-teal-500/10' : ''
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`truncate text-[15px] font-semibold ${
                                    !entry.isActive
                                      ? 'line-through text-zinc-400'
                                      : 'text-zinc-900 dark:text-zinc-100'
                                  }`}
                                >
                                  {entry.name}
                                </span>
                                {entry.probability !== undefined && entry.probability < 100 && (
                                  <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                                    {entry.probability}%
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 truncate text-xs text-zinc-400">
                                {getEntrySubtitle(entry)}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <span
                                className={`text-[15px] font-bold tabular-nums ${
                                  entry.kind === 'income'
                                    ? 'text-teal-700 dark:text-teal-400'
                                    : entry.kind === 'financing'
                                      ? 'text-indigo-600 dark:text-indigo-400'
                                      : entry.kind === 'investment'
                                        ? 'text-violet-600 dark:text-violet-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {getEntryAmountDisplay(entry)}
                              </span>
                              <ChevronRight className="h-5 w-5 text-zinc-300 dark:text-zinc-600" />
                            </div>
                          </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
            )}

            {/* Mobile 1-Tap Re-Enable Tray for Paused Base Entries */}
            {inactiveBaseMobileEntries.length > 0 && (
              <section className="surface-card overflow-hidden rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2 bg-zinc-50/75 px-4 py-3 dark:bg-zinc-900/50">
                  <div className="flex items-center gap-2 text-xs">
                    <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
                    <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                      {`已停用条目 (${inactiveBaseMobileEntries.length})`}
                    </span>
                  </div>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onRestoreAllInactive) {
                          onRestoreAllInactive(inactiveBaseMobileEntries.map((x) => x.id));
                        } else {
                          for (const item of inactiveBaseMobileEntries) {
                            onUpdateEntry(item.id, { isActive: true }, true);
                          }
                        }
                      }}
                      className="btn-press inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>全部恢复</span>
                    </button>
                  )}
                </div>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {inactiveBaseMobileEntries.map((item) => (
                    <div
                      key={item.id}
                      className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => !isReadOnly && setEditingEntryId(item.id)}
                        className="min-w-0 flex-1 text-left opacity-60"
                      >
                        <div className="truncate text-sm font-medium text-zinc-700 line-through dark:text-zinc-300">
                          {item.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                          {getEntryAmountDisplay(item)}
                        </div>
                      </button>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => onUpdateEntry(item.id, { isActive: true }, true)}
                          className="btn-press inline-flex shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>恢复启用</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Mobile Modular Overlay Plan Groups Manager */}
            <PlanGroupsSection
              compact
              ledger={ledger}
              prePeriod={prePeriod}
              planGroups={mobilePlanGroups}
              entries={entries}
              analysis={mobilePlanGroupsAnalysis}
              disabled={isReadOnly}
              onUpdatePlanGroups={(next) => onUpdateLedger({ planGroups: next })}
              onAddEntryToGroup={isReadOnly ? undefined : (kind, gid) => onOpenNewEntry(kind, gid)}
              onSelectEntry={(entry) => !isReadOnly && setEditingEntryId(entry.id)}
              onUpdateEntry={onUpdateEntry}
              onJumpToDate={(d) => {
                setSelectedTimelineDate(d);
                setOverviewSubView('timeline');
                setTab('overview');
              }}
            />
          </div>
        )}

        {/* ==================== TAB 3: PROFILE & SETTINGS (我的) ==================== */}
        {tab === 'profile' && !strictReadOnly && (
          <PersonalView
            ledgers={ledgers}
            allLedgerData={allLedgerData}
            activeLedger={ledger}
            runData={runData}
            runs={runs}
            bundle={exportableBundle}
            backupStatus={backupStatus}
            cloudAuth={cloudAuth}
            onOpenAuth={onOpenAuth}
            onOpenLegal={onOpenLegal}
            onOpenFeedback={onOpenFeedback}
            onOpenLoanTruthMirror={onOpenLoanTruthMirror}
            onOpenSponsor={onOpenSponsor}
            onOpenAiCopilot={onOpenAiCopilot}
            aiConfigured={aiConfigured}
            onCloudSyncToast={onCloudSyncToast}
            onMarkBackedUp={onMarkBackedUp}
            onPreviewBundle={onPreviewBundle}
            onExportExcel={onExportExcel}
            onExportPdf={onExportPdf}
            onExportReadOnlyHtml={onExportReadOnlyHtml}
            onSwitchLedger={(id) => {
              onSwitchLedger(id);
              setTab('overview');
            }}
            onCreateLedger={(input) => {
              onCreateLedger(input);
              setTab('overview');
            }}
            onRenameLedger={onRenameLedger}
            onDeleteLedger={onDeleteLedger}
            onLoadDemo={() => {
              onLoadDemo();
              setTab('overview');
            }}
            onLoadTemplate={
              onLoadTemplate
                ? (tplId) => {
                    onLoadTemplate(tplId);
                    setTab('overview');
                  }
                : undefined
            }
            onImportBundle={(b, mode) => {
              onImportBundle(b, mode);
              setTab('overview');
            }}
            onRollbackRun={onRollbackRun}
            onClearAllData={onClearAllData}
          />
        )}
        </div>
      </main>

      {/* Generous Thumb-Friendly 3-Tab Bottom Bar with Sliding Indicator & Double-Tap Scroll-to-Top */}
      <nav className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95">
        {(() => {
          const navItems = strictReadOnly
            ? ([
                { id: 'overview', label: '总览', icon: Activity },
                { id: 'ledger', label: '条目', icon: BookOpen },
              ] as const)
            : ([
                { id: 'overview', label: '总览', icon: Activity },
                { id: 'ledger', label: '账本', icon: BookOpen },
                { id: 'profile', label: '我的', icon: User },
              ] as const);
          const activeIdx = Math.max(0, navItems.findIndex((x) => x.id === tab));
          const handleTabTap = (id: MobileTab) => {
            const now = Date.now();
            const prev = lastTabTapRef.current;
            if (tab === id) {
              if (prev.id === id && now - prev.ts <= 450) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                  try {
                    navigator.vibrate(10);
                  } catch {
                    // ignore unsupported haptic
                  }
                }
                setBouncingTab(id);
                window.setTimeout(() => setBouncingTab((cur) => (cur === id ? null : cur)), 400);
                lastTabTapRef.current = { id, ts: 0 };
                return;
              }
              lastTabTapRef.current = { id, ts: now };
              return;
            }
            lastTabTapRef.current = { id, ts: now };
            setTab(id);
            setBouncingTab(id);
            window.setTimeout(() => setBouncingTab((cur) => (cur === id ? null : cur)), 400);
            window.scrollTo({ top: 0 });
          };

          return (
            <div className="duo-bottom-nav mx-auto max-w-[680px] px-2 md:max-w-[1040px]">
              <div className="relative">
                {/* Hardware-accelerated sliding pill indicator: exact same top-[8px] & h-[30px] as icon slot so top/bottom/left/right icon margins are 100% symmetrical! */}
                <div
                  aria-hidden="true"
                  className="duo-bottom-pill pointer-events-none absolute top-[8px] left-0 h-[30px] transition-transform duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
                  style={{
                    width: `calc(100% / ${navItems.length})`,
                    transform: `translate3d(${activeIdx * 100}%, 0, 0)`,
                  }}
                >
                  <div className="mx-auto h-full w-[52px] rounded-full bg-zinc-900/9 dark:bg-zinc-100/14" />
                </div>

                <div className={`relative grid h-[62px] ${strictReadOnly ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    const bouncing = bouncingTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTabTap(item.id)}
                        className={`btn-press flex flex-col items-center justify-start pt-[8px] text-[11px] leading-[14px] font-medium outline-none transition-colors duration-150 ${
                          active
                            ? 'text-zinc-900 dark:text-zinc-50'
                            : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
                        }`}
                      >
                        <span className="relative inline-flex h-[30px] w-[52px] shrink-0 items-center justify-center rounded-full">
                          <Icon
                            className={`h-[18px] w-[18px] transition-transform duration-200 ease-out ${
                              bouncing ? 'animate-tab-bounce' : active ? 'scale-105' : 'scale-100'
                            }`}
                            strokeWidth={active ? 2.25 : 1.85}
                          />
                          {item.id === 'profile' && backupStatus?.overdue && (
                            <span className="absolute top-1 right-2.5 h-2 w-2 rounded-full bg-amber-500" />
                          )}
                        </span>
                        <span className={`mt-1 transition-transform duration-150 ${active ? 'font-semibold' : ''}`}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </nav>

      {/* Mobile Month Drill-Down Anatomy Sheet */}
      {drilldownPeriod !== null && (
        <MonthDrilldownModal
          periodIndex={drilldownPeriod}
          monthlyViews={monthlyViews}
          events={events}
          birthDate={ledger.birthDate}
          onChangePeriod={setDrilldownPeriod}
          onJumpToDate={(date) => {
            setSelectedTimelineDate(date);
            setOverviewSubView('timeline');
            setTab('overview');
          }}
          onClose={() => setDrilldownPeriod(null)}
        />
      )}

      {/* Dedicated Keyboard-Safe Mobile Daily Expense Quick-Log Bottom Sheet */}
      {!isReadOnly && onAddDailyExpense && quickSpendSheetOpen && (
        <div
          ref={quickSpendSheet.backdropRef}
          style={quickSpendSheet.backdropStyle}
          onClick={quickSpendSheet.requestClose}
          className={`${quickSpendSheet.closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 backdrop-blur-xs`}
        >
          <div
            ref={(el) => {
              quickSpendSheet.panelRef.current = el;
            }}
            onClick={(e) => e.stopPropagation()}
            style={quickSpendSheet.panelStyle}
            className={`${quickSpendSheet.closing ? 'animate-slide-down-sheet' : 'animate-slide-up-sheet'} mobile-sheet-panel safe-bottom flex w-full min-w-0 max-w-[680px] flex-col overflow-hidden rounded-t-3xl bg-[var(--surface)] shadow-2xl`}
          >
            <div
              data-sheet-handle
              className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing"
            >
              <span className="h-1.5 w-11 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  记一笔日常消费
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    quickSpendSheet.requestClose();
                    window.setTimeout(() => onOpenNewEntry('oneoff'), 180);
                  }}
                  className="btn-press inline-flex h-7 items-center rounded-lg bg-zinc-100 px-2.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  改记计划收支 →
                </button>
                <button
                  type="button"
                  onClick={quickSpendSheet.requestClose}
                  aria-label="关闭"
                  className="btn-icon inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!parsedSheetSpend) return;
                onAddDailyExpense({
                  date: sheetSpendDate || todayIso,
                  amount: parsedSheetSpend.amount,
                  category: parsedSheetSpend.category,
                  payMethod: parsedSheetSpend.payMethod,
                  creditCardId:
                    parsedSheetSpend.payMethod === 'credit_card' && sheetSpendCardId
                      ? sheetSpendCardId
                      : null,
                  note:
                    parsedSheetSpend.note ||
                    DAILY_EXPENSE_CATEGORY_LABEL[parsedSheetSpend.category],
                });
                setSheetSpendInput('');
                setSheetSpendCatTouched(false);
                setSheetSpendPayTouched(false);
                quickSpendSheet.requestClose();
              }}
              className="sheet-scroll space-y-3.5 overflow-y-auto px-4 py-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>消费内容与金额（支持四则运算）</span>
                  {parsedSheetSpend && (
                    <span className="font-bold text-teal-700 tabular-nums dark:text-teal-400">
                      {`= ${fmtMoney(parsedSheetSpend.amount)}`}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  aria-label="记日常消费"
                  data-spotlight-submit="true"
                  value={sheetSpendInput}
                  onChange={(e) => setSheetSpendInput(e.target.value)}
                  placeholder="如：午饭 18+12 或 360/4 刷卡"
                  className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-base font-medium focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>

              {/* Date row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSheetSpendDate(todayIso)}
                    className={`btn-press inline-flex h-8 items-center rounded-xl px-3 text-xs font-semibold ${
                      sheetSpendDate === todayIso
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    今天
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetSpendDate(yesterdayIso)}
                    className={`btn-press inline-flex h-8 items-center rounded-xl px-3 text-xs font-semibold ${
                      sheetSpendDate === yesterdayIso
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    昨天
                  </button>
                </div>
                <input
                  type="date"
                  value={sheetSpendDate}
                  onChange={(e) => setSheetSpendDate(e.target.value || todayIso)}
                  aria-label="消费日期"
                  className="h-8 rounded-xl border border-zinc-200 bg-white px-2.5 text-xs tabular-nums focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>

              {/* Categories */}
              <div className="grid grid-cols-3 gap-1.5">
                {DAILY_EXPENSE_CATEGORY_OPTIONS.map((opt) => {
                  const active = (parsedSheetSpend?.category ?? sheetSpendCat) === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSheetSpendCat(opt.value);
                        setSheetSpendCatTouched(true);
                      }}
                      className={`btn-press inline-flex h-8 items-center justify-center rounded-xl text-xs font-semibold ${
                        active
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Payment method + optional credit card */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center rounded-xl bg-zinc-100 p-1 text-xs dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setSheetSpendPay('cash');
                      setSheetSpendPayTouched(true);
                    }}
                    className={`btn-press inline-flex h-7 items-center gap-1 rounded-lg px-3 font-semibold ${
                      effectiveSheetSpendPay === 'cash'
                        ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    <span>现金</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSheetSpendPay('credit_card');
                      setSheetSpendPayTouched(true);
                    }}
                    className={`btn-press inline-flex h-7 items-center gap-1 rounded-lg px-3 font-semibold ${
                      effectiveSheetSpendPay === 'credit_card'
                        ? 'bg-amber-500 text-white shadow-2xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>刷卡</span>
                  </button>
                </div>

                {effectiveSheetSpendPay === 'credit_card' && enabledCreditCards.length > 0 && (
                  <Select
                    size="sm"
                    variant="bordered"
                    value={sheetSpendCardId}
                    onChange={setSheetSpendCardId}
                    options={[
                      { value: '', label: '默认次月还卡' },
                      ...enabledCreditCards.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={!parsedSheetSpend}
                className="btn-press flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                <span>保存消费</span>
                {parsedSheetSpend && (
                  <span className="tabular-nums" data-no-i18n>
                    {`· ${fmtMoney(parsedSheetSpend.amount)}`}
                  </span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Spacious Mobile Bottom Sheet Editor — capped at 78dvh with generous tap-to-close backdrop & conflict-free swipe-down */}
      {!isReadOnly && (editingEntry || editingPre) && (
        <div
          ref={editorSheet.backdropRef}
          style={editorSheet.backdropStyle}
          onClick={editorSheet.requestClose}
          className={`${editorSheet.closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 backdrop-blur-xs`}
        >
          <div
            ref={(el) => {
              editorSheet.panelRef.current = el;
            }}
            onClick={(e) => e.stopPropagation()}
            style={editorSheet.panelStyle}
            className={`${editorSheet.closing ? 'animate-slide-down-sheet' : 'animate-slide-up-sheet'} mobile-sheet-panel safe-bottom flex h-[78dvh] min-h-[60dvh] max-h-[78dvh] w-full min-w-0 max-w-[680px] flex-col overflow-hidden rounded-t-3xl bg-[var(--surface)] shadow-2xl`}
          >
            <div
              data-sheet-handle
              className="flex shrink-0 cursor-grab justify-center pt-3 pb-2 active:cursor-grabbing"
            >
              <span className="h-1.5 w-11 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            </div>
            <div className="sheet-scroll flex-1 overflow-hidden">
              {editingPre ? (
                <PrePeriodEditor
                  ledger={ledger}
                  prePeriod={prePeriod}
                  reserveEntry={reserveEntry}
                  saving={false}
                  onUpdateLedger={onUpdateLedger}
                  onUpdatePrePeriod={onUpdatePrePeriod}
                  onUpdateReserve={onUpdateReserve}
                  onClose={editorSheet.requestClose}
                />
              ) : (
                editingEntry && (
                  <EntryEditor
                    entry={editingEntry}
                    allEntries={entries}
                    firstMonthKey={firstMonthKey}
                    monthKeys={runData.monthlyViews
                      .filter((m) => m.periodIndex > 0)
                      .map((m) => m.monthKey)}
                    ledger={ledger}
                    prePeriod={prePeriod}
                    runSummary={runData.run.summary}
                    saving={false}
                    getEntrySensitivity={getEntrySensitivity}
                    getEarlySettlement={getEarlySettlement}
                    onUpdateEntry={onUpdateEntry}
                    onCloneEntry={onCloneEntry}
                    onDeleteEntry={(e) => {
                      onDeleteEntry(e);
                      editorSheet.requestClose();
                    }}
                    onClose={editorSheet.requestClose}
                  />
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
