import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Cloud,
  CloudOff,
  Coffee,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  GitBranch,
  MessageSquarePlus,
  Plus,
  Redo2,
  Settings,
  Sparkles,
  TrendingUp,
  Undo2,
} from 'lucide-react';
import {
  D,
  applyPlanGroupFilter,
  calculateCashflow,
  calculateEarlySettlement,
  calculateProbabilityBranches,
  computeMonthlyDailyBudgetSummary,
  evaluateAllPlanGroupsImpact,
  extractAiShareCode,
  runEntrySensitivityAnalysis,
  runSensitivityAnalysis,
  type AiActionPreviewResult,
  type DailyExpenseItem,
  type Entry,
  type EntryKind,
  type LifeDecisionSpec,
  type QuizLedgerBundle,
  type SensitivityParamKey,
  type StressCheckupReport,
  type WealthGoalTarget,
} from '@yuliu/shared';
import { useCloudAuth } from './hooks/useCloudAuth.js';
import { useLedgerWorkspace } from './hooks/useLedgerWorkspace.js';
import { useMediaQuery } from './hooks/useMediaQuery.js';
import { isLocalAiConfigured, loadLocalAiConfig } from './lib/aiClient.js';
import { type CloudSyncSummary } from './lib/cloudSync.js';
import { downloadMonthlyCsv, type ShareableLedgerBundle } from './lib/compress.js';
import { fmtMoney, resolveDefaultCalendarDate } from './lib/format.js';
import { bundleToStoredLedger, computeLocalWorkspaceRun } from './lib/localStore.js';
import { LANGUAGE_OPTIONS, usePreferences, type LangMode } from './lib/preferences.js';
import { trackEvent, trackInitialPageView } from './lib/telemetry.js';
import { IdentityPill } from './components/common/Badges.js';
import { BrandMark } from './components/common/BrandMark.js';
import { MobileTextSpotlight } from './components/common/MobileTextSpotlight.js';
import { SegmentedTabs } from './components/common/SegmentedTabs.js';
import { Select } from './components/common/Select.js';
import {
  EntryEditor,
  NewEntryModal,
  PrePeriodEditor,
} from './components/ledger/EntryEditorDrawer.js';
import type { LegalDocTab } from './components/modals/LegalDocsModal.js';
import type { ModalTab } from './components/views/AssumptionsAndRunsModal.js';
import { OnboardingEmptyView } from './components/views/OnboardingEmptyView.js';
import { OverviewView, type OverviewCanvasMode } from './components/views/OverviewView.js';

// Code-split secondary views, mobile shell, and modals for snappy initial load
const MobileApp = lazy(() =>
  import('./components/layout/MobileApp.js').then((m) => ({ default: m.MobileApp })),
);
const LedgerManageView = lazy(() =>
  import('./components/views/LedgerManageView.js').then((m) => ({ default: m.LedgerManageView })),
);
const PersonalView = lazy(() =>
  import('./components/views/PersonalView.js').then((m) => ({ default: m.PersonalView })),
);
const SettingsModal = lazy(() =>
  import('./components/modals/SettingsModal.js').then((m) => ({ default: m.SettingsModal })),
);
const ShareImportModal = lazy(() =>
  import('./components/modals/ShareImportModal.js').then((m) => ({ default: m.ShareImportModal })),
);
const AssumptionsAndRunsModal = lazy(() =>
  import('./components/views/AssumptionsAndRunsModal.js').then((m) => ({
    default: m.AssumptionsAndRunsModal,
  })),
);
const DecisionSandboxModal = lazy(() =>
  import('./components/modals/DecisionSandboxModal.js').then((m) => ({
    default: m.DecisionSandboxModal,
  })),
);
const WealthGoalModal = lazy(() =>
  import('./components/modals/WealthGoalModal.js').then((m) => ({
    default: m.WealthGoalModal,
  })),
);
const StressCheckupModal = lazy(() =>
  import('./components/modals/StressCheckupModal.js').then((m) => ({
    default: m.StressCheckupModal,
  })),
);
const QuickCommandModal = lazy(() =>
  import('./components/modals/QuickCommandModal.js').then((m) => ({
    default: m.QuickCommandModal,
  })),
);
const CheckInModal = lazy(() =>
  import('./components/modals/CheckInModal.js').then((m) => ({
    default: m.CheckInModal,
  })),
);
const CheckupPosterModal = lazy(() =>
  import('./components/modals/CheckupPosterModal.js').then((m) => ({
    default: m.CheckupPosterModal,
  })),
);
const FateQuizModal = lazy(() =>
  import('./components/modals/FateQuizModal.js').then((m) => ({
    default: m.FateQuizModal,
  })),
);
const RetirementPlannerModal = lazy(() =>
  import('./components/modals/RetirementPlannerModal.js').then((m) => ({
    default: m.RetirementPlannerModal,
  })),
);
const QuickSpendCheckModal = lazy(() =>
  import('./components/modals/QuickSpendCheckModal.js').then((m) => ({
    default: m.QuickSpendCheckModal,
  })),
);
const KillLineRescueModal = lazy(() =>
  import('./components/modals/KillLineRescueModal.js').then((m) => ({
    default: m.KillLineRescueModal,
  })),
);
const AuthModal = lazy(() =>
  import('./components/modals/AuthModal.js').then((m) => ({
    default: m.AuthModal,
  })),
);
const LegalDocsModal = lazy(() =>
  import('./components/modals/LegalDocsModal.js').then((m) => ({
    default: m.LegalDocsModal,
  })),
);
const FeedbackModal = lazy(() =>
  import('./components/modals/FeedbackModal.js').then((m) => ({
    default: m.FeedbackModal,
  })),
);
const LoanTruthMirrorModal = lazy(() =>
  import('./components/modals/LoanTruthMirrorModal.js').then((m) => ({
    default: m.LoanTruthMirrorModal,
  })),
);
const SponsorModal = lazy(() =>
  import('./components/modals/SponsorModal.js').then((m) => ({
    default: m.SponsorModal,
  })),
);
const AiCopilotModal = lazy(() =>
  import('./components/modals/AiCopilotModal.js').then((m) => ({
    default: m.AiCopilotModal,
  })),
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard.js').then((m) => ({
    default: m.AdminDashboard,
  })),
);

type DesktopTab = 'overview' | 'ledger' | 'profile';

function estimateMonthlyIncomeForMirror(entries: Entry[]): string | null {
  const total = entries
    .filter(
      (e) =>
        e.isActive &&
        e.kind === 'income' &&
        (e.payload as { frequency?: string }).frequency === 'monthly',
    )
    .reduce((sum, e) => sum.plus(D((e.payload as { amount?: string }).amount ?? '0')), D(0));
  return total.gt(0) ? total.toFixed(0) : null;
}

function ViewFallback() {
  return (
    <div className="surface-card flex h-64 items-center justify-center rounded-2xl text-xs text-zinc-400">
      正在载入视图...
    </div>
  );
}

export function App() {
  // Dedicated operator console at /admin (zero overhead for normal visitors via lazy split)
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname || '/';
    return p === '/admin' || p.startsWith('/admin/');
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      const p = window.location.pathname || '/';
      setIsAdminRoute(p === '/admin' || p.startsWith('/admin/'));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (isAdminRoute) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[var(--canvas)]" />}>
        <AdminDashboard
          onBackToApp={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
          }}
        />
      </Suspense>
    );
  }

  return <YuliuWorkspaceApp />;
}

function YuliuWorkspaceApp() {
  const ws = useLedgerWorkspace();
  const { t, tr, prefs, updatePrefs } = usePreferences();
  // Phones, unfolded touch foldables (iPhone Duo / Z Fold / Surface Duo), and dual-screen spanned postures use the adaptive touch shell
  const isMobile = useMediaQuery(
    '(max-width: 767px), ((max-width: 1220px) and (pointer: coarse)), (horizontal-viewport-segments: 2)',
  );

  const cloudAuth = useCloudAuth({
    allLedgerData: ws.allLedgerData,
    deletedLedgerIds: ws.deletedLedgerIds,
    recalcTick: ws.recalcTick,
    conflictSuffix: tr('同步合并副本'),
    onApplyCloudMerge: ws.applyCloudMergeResult,
  });

  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [legalModalTab, setLegalModalTab] = useState<LegalDocTab | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showLoanTruthMirror, setShowLoanTruthMirror] = useState(false);
  const [showSponsorModal, setShowSponsorModal] = useState(false);
  const [aiCopilotState, setAiCopilotState] = useState<{
    tab?: 'advisor' | 'builder' | 'config';
    initialShareCode?: string | null;
  } | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean>(() =>
    isLocalAiConfigured(loadLocalAiConfig()),
  );

  // Detect client-side `#ai_share=YULIU-AI1:...` hash link (never hits server), strip hash cleanly, and open decrypt panel
  useEffect(() => {
    const consumeHashAiShare = () => {
      if (typeof window === 'undefined' || !window.location.hash) return;
      const hash = window.location.hash;
      if (!hash.includes('ai_share=') && !hash.includes('YULIU-AI1:')) return;
      const code = extractAiShareCode(hash);
      if (!code) return;
      try {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`,
        );
      } catch {
        // ignore history errors
      }
      setAiCopilotState({ tab: 'config', initialShareCode: code });
    };
    consumeHashAiShare();
    window.addEventListener('hashchange', consumeHashAiShare);
    return () => window.removeEventListener('hashchange', consumeHashAiShare);
  }, []);

  // Fire-and-forget anonymous PV telemetry once per page load (skips /admin automatically)
  useEffect(() => {
    trackInitialPageView(prefs.lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [desktopTab, setDesktopTab] = useState<DesktopTab>('overview');
  const [overviewCanvasMode, setOverviewCanvasMode] = useState<OverviewCanvasMode>('chart');
  const jumpToTimelineDate = (date: string) => {
    setSelectedDate(date);
    setOverviewCanvasMode('timeline');
    setDesktopTab('overview');
  };
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [newEntryKind, setNewEntryKind] = useState<EntryKind | null>(null);
  const [newEntryGroupId, setNewEntryGroupId] = useState<string | null>(null);
  const [excludedGroupIds, setExcludedGroupIds] = useState<string[]>([]);
  const [modalTab, setModalTab] = useState<ModalTab | null>(null);
  const [lastCreated, setLastCreated] = useState<{
    entryId: string;
    kind: EntryKind;
    name: string;
    ts: number;
  } | null>(null);
  const [showSettingsOnEmpty, setShowSettingsOnEmpty] = useState(false);
  const [shareImportOpen, setShareImportOpen] = useState(false);

  // Lazy-loaded Killer Value Engine Modals
  const [showQuickSpendCheck, setShowQuickSpendCheck] = useState(false);
  const [showKillLineRescue, setShowKillLineRescue] = useState(false);
  const [decisionSandboxKind, setDecisionSandboxKind] = useState<LifeDecisionSpec['kind'] | null>(null);
  const [showWealthGoal, setShowWealthGoal] = useState(false);
  const [showStressCheckup, setShowStressCheckup] = useState(false);
  const [quickCmdTab, setQuickCmdTab] = useState<'nlp' | 'csv' | null>(null);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [posterStressSeed, setPosterStressSeed] = useState<StressCheckupReport | null>(null);
  const [showPoster, setShowPoster] = useState(false);
  const [fateQuizState, setFateQuizState] = useState<{
    mode: 'quiz' | 'ledger';
    standalone?: boolean;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.has('quiz') || window.location.hash === '#quiz') {
      return { mode: 'quiz', standalone: true };
    }
    return null;
  });

  const [retireModalState, setRetireModalState] = useState<{
    standalone?: boolean;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.has('retire') || window.location.hash === '#retire') {
      return { standalone: true };
    }
    return null;
  });

  // Respect `&lang=` query parameter on incoming viral quiz/retire links so shared cards open in the sender's language
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang') as LangMode | null;
    const validLangs: LangMode[] = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP', 'ko-KR'];
    if (urlLang && validLangs.includes(urlLang) && urlLang !== prefs.lang) {
      updatePrefs({ lang: urlLang });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearQuizUrlParam = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    let dirty = false;
    for (const key of ['quiz', 'retire', 'lang']) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        dirty = true;
      }
    }
    if (url.hash === '#quiz' || url.hash === '#retire') {
      url.hash = '';
      dirty = true;
    }
    if (dirty) {
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  };

  const handleCloseFateQuiz = () => {
    clearQuizUrlParam();
    setFateQuizState(null);
  };

  const handleCloseRetirement = () => {
    clearQuizUrlParam();
    setRetireModalState(null);
  };

  const handleApplyRetirementToLedger = (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
    summaryNote: string,
  ) => {
    if (isPreviewMode) return;
    const id = ws.createEntry(entryInput);
    if (id) {
      setLastCreated({ entryId: id, kind: entryInput.kind, name: entryInput.name, ts: Date.now() });
      setUndoToast(`${tr('已写入退休规划')}：${summaryNote}`);
    }
  };

  const handleConvertQuizToLedger = (bundle: QuizLedgerBundle) => {
    setPreviewBundle(null);
    ws.createLedgerFromQuiz(bundle);
    trackEvent('quiz_completed', { converted: true }, prefs.lang);
    clearQuizUrlParam();
    setFateQuizState(null);
    setDesktopTab('overview');
    setUndoToast(tr('已将命运签转为完整账本，可继续精确规划每一天'));
  };

  // Read-Only Preview Workspace for `#share=YL1:...` or strict `#readonly=YL1:...` (never touches localStorage!)
  const [previewBundle, setPreviewBundle] = useState<ShareableLedgerBundle | null>(null);
  const activeReadOnlyBundle = ws.strictReadOnlyBundle ?? previewBundle;
  const isStrictReadOnly = Boolean(ws.strictReadOnlyBundle);

  const previewWorkspace = useMemo(() => {
    if (!activeReadOnlyBundle) return null;
    const stored = bundleToStoredLedger(activeReadOnlyBundle, activeReadOnlyBundle.ledger.name);
    const computed = computeLocalWorkspaceRun(stored, null, '只读预览分享账本');
    return {
      stored,
      runData: computed.runData,
      probabilityReport: computed.probabilityReport,
    };
  }, [activeReadOnlyBundle]);

  const isPreviewMode = Boolean(previewWorkspace);

  const activeLedger = previewWorkspace?.stored.ledger ?? ws.effective?.ledger ?? null;
  const activePrePeriod = previewWorkspace?.stored.prePeriod ?? ws.effective?.prePeriod ?? null;
  const activeEntries = previewWorkspace?.stored.entries ?? ws.effective?.entries ?? null;
  const activeRunData = previewWorkspace?.runData ?? ws.runData ?? null;
  const activeProbReport = previewWorkspace?.probabilityReport ?? ws.probabilityReport ?? null;

  // Default calendar date to today (clamped cleanly to active ledger range) and reset view filters on ledger switch
  useEffect(() => {
    setExcludedGroupIds([]);
    if (activeLedger && activeRunData) {
      setSelectedDate(
        resolveDefaultCalendarDate(activeRunData.monthlyViews, activeLedger.startDate),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLedger?.id]);

  const toggleExcludeGroup = (groupId: string) => {
    setExcludedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId],
    );
  };

  const planGroupsAnalysis = useMemo(() => {
    if (!activeLedger || !activePrePeriod || !activeEntries) return null;
    return evaluateAllPlanGroupsImpact(activeLedger, activePrePeriod, activeEntries, {
      excludedGroupIds,
    });
  }, [activeLedger, activePrePeriod, activeEntries, excludedGroupIds]);

  const viewComputation = useMemo(() => {
    if (
      !activeLedger ||
      !activePrePeriod ||
      !activeEntries ||
      !activeRunData ||
      !activeProbReport
    ) {
      return null;
    }
    const activeGroups = (activeLedger.planGroups ?? []).filter((g) => g.enabled);
    const effectiveExcluded = excludedGroupIds.filter((id) =>
      activeGroups.some((g) => g.id === id),
    );
    if (effectiveExcluded.length === 0) {
      return {
        entries: activeEntries,
        runData: activeRunData,
        probabilityReport: activeProbReport,
      };
    }
    const filteredEntries = applyPlanGroupFilter(activeLedger, activeEntries, effectiveExcluded);
    const calc = calculateCashflow(activeLedger, activePrePeriod, filteredEntries);
    const prob = calculateProbabilityBranches(activeLedger, activePrePeriod, filteredEntries);
    return {
      entries: filteredEntries,
      runData: {
        ...activeRunData,
        run: {
          ...activeRunData.run,
          paramsHash: calc.paramsHash,
          summary: calc.summary,
          identityCheck: calc.identityCheck,
        },
        columns: calc.columns,
        events: calc.events,
        monthlyViews: calc.monthlyViews,
      },
      probabilityReport: prob,
    };
  }, [
    activeLedger,
    activePrePeriod,
    activeEntries,
    activeRunData,
    activeProbReport,
    excludedGroupIds,
  ]);

  // Auto-open import/preview modal when a `#share=YL1:...` URL is opened
  useEffect(() => {
    if (ws.pendingShareBundle) {
      setShareImportOpen(true);
    }
  }, [ws.pendingShareBundle]);

  // Global Ctrl/Cmd+Z (Undo) and Ctrl/Cmd+Shift+Z / Ctrl+Y (Redo) shortcuts
  const [undoToast, setUndoToast] = useState<string | null>(null);
  useEffect(() => {
    if (!undoToast) return;
    const timer = window.setTimeout(() => setUndoToast(null), 2000);
    return () => window.clearTimeout(timer);
  }, [undoToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPreviewMode) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        setQuickCmdTab((cur) => (cur ? null : 'nlp'));
        return;
      }
      if (key === 'z' && !e.shiftKey) {
        if (ws.canUndo) {
          e.preventDefault();
          const label = ws.undoLabel ?? '上一步操作';
          ws.undo();
          setUndoToast(`已撤销：${label}`);
        }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (ws.canRedo) {
          e.preventDefault();
          const label = ws.redoLabel ?? '重做操作';
          ws.redo();
          setUndoToast(`已重做：${label}`);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPreviewMode, ws]);

  const handleClearAllLocalData = () => {
    localStorage.removeItem('yuliu_local_ledgers_v2');
    localStorage.removeItem('yuliu_auth_session_v1');
    localStorage.removeItem('yuliu_cloud_sync_meta_v1');
    window.location.reload();
  };

  const handleEnterPreview = (bundle: ShareableLedgerBundle) => {
    setPreviewBundle(bundle);
    setDesktopTab('overview');
    setSelectedEntryId(null);
  };

  const handleSavePreviewToLocal = () => {
    if (!previewBundle) return;
    ws.importBundle(previewBundle, 'new');
    setPreviewBundle(null);
    setDesktopTab('overview');
  };

  const handleAuthSuccess = (summary: CloudSyncSummary | null) => {
    if (!summary) {
      setUndoToast('已登录云端账号');
      return;
    }
    if (summary.conflictsDuplicated > 0) {
      setUndoToast(
        `云端合并完成：共 ${summary.totalCloudLedgers} 个账本（保留 ${summary.conflictsDuplicated} 个同步合并副本）`,
      );
    } else if (summary.uploaded > 0 || summary.downloaded > 0) {
      setUndoToast(
        `云端合并完成：上传 ${summary.uploaded} 个 · 拉取 ${summary.downloaded} 个 · 共 ${summary.totalCloudLedgers} 个账本`,
      );
    } else {
      setUndoToast(`已登录云端账号（云端 ${summary.totalCloudLedgers} 个账本已同步）`);
    }
  };

  // ==================== Standalone Viral Quiz / Retirement Landing (`/?quiz=1` or `/?retire=1`) ====================
  if (fateQuizState?.standalone) {
    return (
      <Suspense fallback={<div className="min-h-app-screen bg-[var(--canvas)]" />}>
        <FateQuizModal
          standalone
          initialMode="quiz"
          onConvertQuizToLedger={handleConvertQuizToLedger}
          onClose={handleCloseFateQuiz}
        />
      </Suspense>
    );
  }

  if (retireModalState?.standalone) {
    return (
      <Suspense fallback={<div className="min-h-app-screen bg-[var(--canvas)]" />}>
        <RetirementPlannerModal
          standalone
          existingLedger={
            activeLedger && activePrePeriod && activeEntries
              ? { ledger: activeLedger, prePeriod: activePrePeriod, entries: activeEntries }
              : null
          }
          onSaveProfile={
            activeLedger && !isPreviewMode
              ? (retirementProfile) => ws.updateLedger({ retirementProfile })
              : undefined
          }
          onUpdateBirthDate={
            activeLedger && !isPreviewMode
              ? (birthDate) => ws.updateLedger({ birthDate })
              : undefined
          }
          onApplyToLedger={
            activeLedger && !isPreviewMode ? handleApplyRetirementToLedger : undefined
          }
          onClose={handleCloseRetirement}
        />
      </Suspense>
    );
  }

  // ==================== Empty State Onboarding (Zero pre-filled data!) ====================
  if (!activeLedger || !activePrePeriod || !activeEntries || !activeRunData || !activeProbReport) {
    return (
      <div className="min-h-screen bg-[var(--canvas)]">
        <header className="border-b border-zinc-200/75 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
          <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between px-5 sm:px-6 xl:px-10">
            <div className="flex items-center gap-2">
              <BrandMark size="sm" />
              <span className="text-base font-bold tracking-tight text-zinc-900 sm:text-sm dark:text-zinc-100">
                {t('brand')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {cloudAuth.user ? (
                <button
                  type="button"
                  onClick={() => setAuthModalMode('login')}
                  className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-50 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>{cloudAuth.user.displayName}</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAuthModalMode('login')}
                    className="btn-press inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  >
                    登录
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthModalMode('register')}
                    className="btn-press inline-flex h-8 items-center rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white shadow-2xs hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                  >
                    免费注册
                  </button>
                </div>
              )}
              <Select
                size="sm"
                variant="subtle"
                align="right"
                className="w-[106px]"
                value={prefs.lang}
                onChange={(v) => updatePrefs({ lang: v as LangMode })}
                options={LANGUAGE_OPTIONS.map((l) => ({ value: l.id, label: l.native }))}
              />
              <button
                type="button"
                onClick={() => setShowSettingsOnEmpty(true)}
                className="btn-icon inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                title={t('settings')}
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <OnboardingEmptyView
          onCreateLedger={(input) => {
            ws.createLedger(input);
            trackEvent('ledger_created', { source: 'onboarding' }, prefs.lang);
            setDesktopTab('overview');
          }}
          onOpenImport={() => setShareImportOpen(true)}
          onLoadDemo={() => {
            ws.loadDemoLedger();
            trackEvent('template_loaded', { templateId: 'demo' }, prefs.lang);
            setDesktopTab('overview');
          }}
          onLoadTemplate={(tplId) => {
            ws.loadTemplateLedger(tplId);
            trackEvent('template_loaded', { templateId: tplId }, prefs.lang);
            setDesktopTab('overview');
          }}
          onOpenFateQuiz={() => setFateQuizState({ mode: 'quiz' })}
          onOpenRetirement={() => setRetireModalState({})}
          onOpenLoanTruthMirror={() => setShowLoanTruthMirror(true)}
          onOpenAiCopilot={(tab = 'builder') => setAiCopilotState({ tab })}
          onOpenAuth={(m = 'login') => setAuthModalMode(m)}
          onOpenLegal={(tab) => setLegalModalTab(tab)}
          onOpenFeedback={() => setShowFeedbackModal(true)}
          onOpenSponsor={() => setShowSponsorModal(true)}
          cloudUserEmail={cloudAuth.user?.email ?? null}
        />

        <Suspense fallback={null}>
          {showSettingsOnEmpty && (
            <SettingsModal
              ledgerCount={ws.ledgers.length}
              onOpenShare={() => setShareImportOpen(true)}
              onClearAllData={handleClearAllLocalData}
              onClose={() => setShowSettingsOnEmpty(false)}
            />
          )}

          {shareImportOpen && (
            <ShareImportModal
              initialTab="import"
              bundle={null}
              ledger={null}
              runData={null}
              incomingBundle={ws.pendingShareBundle}
              onPreview={(b) => {
                handleEnterPreview(b);
                ws.setPendingShareBundle(null);
              }}
              onImport={(b, mode) => {
                ws.importBundle(b, mode);
                ws.setPendingShareBundle(null);
              }}
              onClose={() => {
                setShareImportOpen(false);
                ws.setPendingShareBundle(null);
              }}
            />
          )}

          {authModalMode && (
            <AuthModal
              auth={cloudAuth}
              localLedgerCount={ws.ledgers.length}
              initialMode={authModalMode}
              onOpenLegal={(tab) => setLegalModalTab(tab)}
              onSuccess={handleAuthSuccess}
              onClose={() => setAuthModalMode(null)}
            />
          )}

          {legalModalTab && (
            <LegalDocsModal
              initialTab={legalModalTab}
              onClose={() => setLegalModalTab(null)}
            />
          )}

          {showFeedbackModal && (
            <FeedbackModal
              defaultContact={cloudAuth.user?.email ?? ''}
              onClose={() => setShowFeedbackModal(false)}
            />
          )}

          {showLoanTruthMirror && (
            <LoanTruthMirrorModal onClose={() => setShowLoanTruthMirror(false)} />
          )}

          {showSponsorModal && <SponsorModal onClose={() => setShowSponsorModal(false)} />}

          {aiCopilotState && (
            <AiCopilotModal
              existingLedger={null}
              initialTab={aiCopilotState.tab ?? 'builder'}
              initialShareCode={aiCopilotState.initialShareCode}
              onApplyPreview={(preview: AiActionPreviewResult) => {
                const res = ws.applyAiCopilotPreview(preview);
                setAiCopilotState(null);
                setDesktopTab('overview');
                trackEvent('ledger_created', { source: 'ai_copilot' }, prefs.lang);
                setUndoToast(`AI 已为你创建新账本「${res.ledgerName}」`);
              }}
              onConfigChanged={setAiConfigured}
              onClose={() => setAiCopilotState(null)}
            />
          )}

          {fateQuizState && !fateQuizState.standalone && (
            <FateQuizModal
              initialMode="quiz"
              onConvertQuizToLedger={handleConvertQuizToLedger}
              onClose={handleCloseFateQuiz}
            />
          )}

          {retireModalState && !retireModalState.standalone && (
            <RetirementPlannerModal
              onClose={handleCloseRetirement}
            />
          )}
        </Suspense>
      </div>
    );
  }

  const ledger = activeLedger;
  const prePeriod = activePrePeriod;
  const entries = activeEntries;
  const runData = activeRunData;
  const probabilityReport = activeProbReport;
  const viewEntries = viewComputation?.entries ?? entries;
  const viewRunData = viewComputation?.runData ?? runData;
  const viewProbReport = viewComputation?.probabilityReport ?? probabilityReport;
  const firstMonthKey = prePeriod.endDate.slice(0, 7);
  const reserveEntry = entries.find((e) => e.kind === 'reserve' && e.isActive) ?? null;

  // Lazy-loaded Full Export Suite (keeps main JS bundle ultra-fast!)
  const runExport = async (kind: 'excel' | 'pdf' | 'html') => {
    const mod = await import('./lib/exporters.js');
    const payload = {
      ledger,
      prePeriod,
      entries,
      runData,
      probabilityReport,
      lang: prefs.lang,
    };
    if (kind === 'excel') mod.exportFullDetailExcel(payload);
    else if (kind === 'pdf') mod.exportFullPdfReport(payload);
    else mod.exportReadOnlyHtmlPage(payload);
  };

  // Preview/ReadOnly-aware analytics helpers for ToolsView
  const activeGetSensitivity = (param: SensitivityParamKey, values?: string[]) =>
    isPreviewMode
      ? runSensitivityAnalysis(ledger, prePeriod, entries, param, values)
      : ws.getSensitivity(param, values);

  const activeGetEntrySensitivity = (entryId: string, values?: string[]) =>
    isPreviewMode
      ? runEntrySensitivityAnalysis(ledger, prePeriod, entries, entryId, values)
      : ws.getEntrySensitivity(entryId, values);

  const activeGetEarlySettlement = (financingEntryId: string, targetMonthKey: string) =>
    isPreviewMode
      ? calculateEarlySettlement(
          {
            paramsHash: runData.run.paramsHash,
            columns: runData.columns,
            events: runData.events,
            monthlyViews: runData.monthlyViews,
            identityCheck: runData.run.identityCheck,
            summary: runData.run.summary,
          },
          entries,
          financingEntryId,
          targetMonthKey,
        )
      : ws.getEarlySettlement(financingEntryId, targetMonthKey);

  const selectedEntry: Entry | null =
    selectedEntryId && selectedEntryId !== '__pre_period__'
      ? entries.find((e) => e.id === selectedEntryId) ?? null
      : null;

  const handleConfirmAssumption = async (
    targetType: 'entry' | 'pre_period',
    entryId?: string,
  ) => {
    if (isPreviewMode) return;
    if (targetType === 'pre_period') {
      ws.updatePrePeriod({ confirmedStatus: 'confirmed' });
    } else if (entryId) {
      ws.updateEntry(entryId, { confirmedStatus: 'confirmed', probability: 100 }, true);
    }
  };

  const handleSaveQuickSpend = (
    input: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
    mode: 'commit' | 'choice',
  ) => {
    if (isPreviewMode) return;
    const id = ws.createEntry(input);
    if (id) {
      setLastCreated({ entryId: id, kind: input.kind, name: input.name, ts: Date.now() });
      setUndoToast(
        mode === 'choice'
          ? `已加入「做/不做」抉择：${input.name}`
          : `已记入账本：${input.name}`,
      );
    }
  };

  const handleAddDailyExpense = (
    item: Omit<DailyExpenseItem, 'id' | 'createdAt'>,
  ) => {
    if (isPreviewMode) return;
    const beforeSummary = computeMonthlyDailyBudgetSummary(
      ledger,
      entries,
      item.date.slice(0, 7),
      item.date,
      prePeriod,
    );
    const nextItem: DailyExpenseItem = {
      ...item,
      id: `daily-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    const nextList = [...(ledger.dailyExpenses ?? []), nextItem];
    const afterSummary = computeMonthlyDailyBudgetSummary(
      { ...ledger, dailyExpenses: nextList },
      entries,
      item.date.slice(0, 7),
      item.date,
      prePeriod,
    );
    ws.updateLedger({ dailyExpenses: nextList });

    const cashDelta = D(afterSummary.cashOverspend).minus(D(beforeSummary.cashOverspend));
    const cardDelta = D(afterSummary.creditCardOverspend).minus(D(beforeSummary.creditCardOverspend));
    const tagText = `${item.note || '日常消费'} -${fmtMoney(item.amount)}`;
    if (cashDelta.gt('0.005')) {
      setUndoToast(
        afterSummary.mode === 'pre_period' && D(afterSummary.budgetMonthly).lte(0)
          ? `已记「${tagText}」· 过渡期直扣现金 -${fmtMoney(cashDelta.toFixed(2))}`
          : `已记「${tagText}」· 超预算扣减余额 -${fmtMoney(cashDelta.toFixed(2))}`,
      );
    } else if (cardDelta.gt('0.005')) {
      setUndoToast(`已记刷卡「${tagText}」· 超预算 ${fmtMoney(cardDelta.toFixed(2))} 下月还卡`);
    } else {
      setUndoToast(`已记「${tagText}」· 预算内，可用余额不变`);
    }
  };

  const handleDeleteDailyExpense = (id: string) => {
    if (isPreviewMode) return;
    const nextList = (ledger.dailyExpenses ?? []).filter((d) => d.id !== id);
    ws.updateLedger({ dailyExpenses: nextList });
  };

  const handleSetDailyBudgetOverride = (amount: string | null) => {
    if (isPreviewMode) return;
    ws.updateLedger({ dailyBudgetMonthlyOverride: amount });
  };

  const handleCalibrateLivingBudget = (amount: string, livingEntryId: string | null) => {
    if (isPreviewMode) return;
    ws.calibrateLivingBudget(amount, livingEntryId);
    setUndoToast(`已将生活费预算校准为 ${fmtMoney(amount)}/月`);
  };

  const handleMergeCashIncome = (entryId: string, amount: string) => {
    if (isPreviewMode) return;
    const res = ws.mergeCashIncomeToStartingCash(entryId, amount);
    if (res) {
      setUndoToast(`已将 ${fmtMoney(res.mergedAmount)} 合并至起算现金，并停用「${res.entryName}」`);
    }
  };

  const handleRestoreAllInactive = (entryIds: string[]) => {
    if (isPreviewMode || entryIds.length === 0) return;
    ws.restoreEntriesBatch(entryIds);
    setUndoToast(`已恢复启用 ${entryIds.length} 条停用条目`);
  };

  const handleSolidifyUnexpectedBuffer = (
    input: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
  ) => {
    if (isPreviewMode) return;
    const id = ws.createEntry(input);
    if (id) {
      setLastCreated({ entryId: id, kind: input.kind, name: input.name, ts: Date.now() });
      setUndoToast(`已固化为账本条目：${input.name}`);
    }
  };

  const handleApplyKillLineRescue = (
    items: Array<
      Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>
    >,
    mode: 'commit' | 'choice',
  ) => {
    if (isPreviewMode || items.length === 0) return;
    const lastId = ws.createEntriesBatch(
      items,
      mode === 'choice' ? `加入「做/不做」抉择 (${items.length} 项)` : `写入解危方案 (${items.length} 项)`,
    );
    if (lastId) {
      const last = items[items.length - 1];
      setLastCreated({ entryId: lastId, kind: last.kind, name: last.name, ts: Date.now() });
      setUndoToast(
        mode === 'choice'
          ? `已加入「做/不做」抉择 (${items.length} 项)`
          : `已写入解危方案 (${items.length} 项)`,
      );
    }
  };

  if (isMobile) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[var(--canvas)]" />}>
        <MobileApp
          ledgers={ws.ledgers}
          allLedgerData={ws.allLedgerData}
          ledger={ledger}
          prePeriod={prePeriod}
          entries={entries}
          runData={viewRunData}
          runs={isPreviewMode ? [] : ws.runs}
          probabilityReport={viewProbReport}
          excludedGroupIds={excludedGroupIds}
          onToggleExcludeGroup={toggleExcludeGroup}
          onResetExcludedGroups={() => setExcludedGroupIds([])}
          planGroupsAnalysis={planGroupsAnalysis}
          exportableBundle={isPreviewMode ? activeReadOnlyBundle : ws.exportableBundle}
          backupStatus={ws.backupStatus}
          cloudAuth={isStrictReadOnly ? undefined : cloudAuth}
          onOpenAuth={isStrictReadOnly ? undefined : (m = 'login') => setAuthModalMode(m)}
          onOpenLegal={(tab) => setLegalModalTab(tab)}
          onOpenFeedback={isStrictReadOnly ? undefined : () => setShowFeedbackModal(true)}
          onOpenLoanTruthMirror={() => setShowLoanTruthMirror(true)}
          onOpenSponsor={isStrictReadOnly ? undefined : () => setShowSponsorModal(true)}
          onOpenAiCopilot={
            isStrictReadOnly || isPreviewMode
              ? undefined
              : (tab) => setAiCopilotState({ tab })
          }
          aiConfigured={aiConfigured}
          onCloudSyncToast={(msg) => setUndoToast(msg)}
          onMarkBackedUp={ws.markBackedUp}
          onPreviewBundle={handleEnterPreview}
          isPreviewMode={isPreviewMode}
          strictReadOnly={isStrictReadOnly}
          onSavePreview={isStrictReadOnly ? undefined : handleSavePreviewToLocal}
          onExitPreview={isStrictReadOnly ? undefined : () => setPreviewBundle(null)}
          onExportExcel={() => void runExport('excel')}
          onExportPdf={() => void runExport('pdf')}
          onExportReadOnlyHtml={() => void runExport('html')}
          lastCreated={lastCreated}
          onSwitchLedger={(id) => {
            setPreviewBundle(null);
            ws.switchLedger(id);
          }}
          onCreateLedger={(input) => {
            setPreviewBundle(null);
            ws.createLedger(input);
            trackEvent('ledger_created', { source: 'mobile' }, prefs.lang);
          }}
          onRenameLedger={(id, name) => ws.renameLedger(id, name)}
          onDeleteLedger={(id) => ws.deleteLedger(id)}
          onLoadDemo={() => {
            setPreviewBundle(null);
            ws.loadDemoLedger();
            trackEvent('template_loaded', { templateId: 'demo' }, prefs.lang);
          }}
          onLoadTemplate={(tplId) => {
            setPreviewBundle(null);
            ws.loadTemplateLedger(tplId);
            trackEvent('template_loaded', { templateId: tplId }, prefs.lang);
          }}
          onImportBundle={(b, mode) => {
            setPreviewBundle(null);
            ws.importBundle(b, mode);
          }}
          onUpdateLedger={(patch) => !isPreviewMode && ws.updateLedger(patch)}
          onUpdatePrePeriod={(patch) => !isPreviewMode && ws.updatePrePeriod(patch)}
          onUpdateReserve={(amt, checkFrom) => !isPreviewMode && ws.upsertReserve(amt, checkFrom)}
          onUpdateEntry={(id, patch, imm) => !isPreviewMode && ws.updateEntry(id, patch, imm)}
          onCloneEntry={(e) => !isPreviewMode && ws.cloneEntry(e.id)}
          onDeleteEntry={(e) => !isPreviewMode && ws.deleteEntry(e.id)}
          onMergeCashIncome={handleMergeCashIncome}
          onRestoreAllInactive={handleRestoreAllInactive}
          onOpenNewEntry={(kind, groupId) => {
            if (!isPreviewMode) {
              setNewEntryGroupId(groupId ?? null);
              setNewEntryKind(kind);
            }
          }}
          onAddDailyExpense={isPreviewMode ? undefined : handleAddDailyExpense}
          onDeleteDailyExpense={isPreviewMode ? undefined : handleDeleteDailyExpense}
          onSetDailyBudgetOverride={isPreviewMode ? undefined : handleSetDailyBudgetOverride}
          onCalibrateLivingBudget={isPreviewMode ? undefined : handleCalibrateLivingBudget}
          onSaveInlineWhatIf={isPreviewMode ? undefined : handleSolidifyUnexpectedBuffer}
          onOpenQuickSpendCheck={() => setShowQuickSpendCheck(true)}
          onOpenKillLineRescue={() => setShowKillLineRescue(true)}
          onSolidifyUnexpectedBuffer={isPreviewMode ? undefined : handleSolidifyUnexpectedBuffer}
          onOpenDecisionSandbox={
            isStrictReadOnly
              ? undefined
              : (k) => setDecisionSandboxKind(k ?? 'big_purchase')
          }
          onOpenWealthGoal={() => setShowWealthGoal(true)}
          onOpenStressCheckup={() => setShowStressCheckup(true)}
          onOpenQuickCommand={isPreviewMode ? undefined : (t = 'nlp') => setQuickCmdTab(t)}
          onOpenCheckIn={isPreviewMode ? undefined : () => setShowCheckIn(true)}
          onOpenPoster={() => {
            setPosterStressSeed(null);
            setShowPoster(true);
            trackEvent('poster_exported', { source: 'mobile' }, prefs.lang);
          }}
          onOpenFateQuiz={(m = 'ledger') => setFateQuizState({ mode: m })}
          onOpenRetirement={() => setRetireModalState({})}
          checkIns={ws.checkIns}
          getSensitivity={activeGetSensitivity}
          getEntrySensitivity={activeGetEntrySensitivity}
          getEarlySettlement={activeGetEarlySettlement}
          onSaveRetirementProfile={
            isPreviewMode ? undefined : (retirementProfile) => ws.updateLedger({ retirementProfile })
          }
          onApplyRetirementToLedger={isPreviewMode ? undefined : handleApplyRetirementToLedger}
          onOpenModal={(tab) => setModalTab(tab)}
          onRollbackRun={(runId) => !isPreviewMode && ws.rollbackToRun(runId)}
          onClearAllData={handleClearAllLocalData}
        />

        {newEntryKind && !isPreviewMode && (
          <NewEntryModal
            initialKind={newEntryKind}
            initialGroupId={newEntryGroupId}
            planGroups={ledger.planGroups ?? []}
            defaultDate={ledger.startDate}
            firstMonthKey={firstMonthKey}
            paydayDay={ledger.paydayDay}
            onSwitchToQuickCommand={() => setQuickCmdTab('nlp')}
            onCancel={() => {
              setNewEntryKind(null);
              setNewEntryGroupId(null);
            }}
            onCreate={async (input) => {
              const id = ws.createEntry(input);
              if (id) {
                setLastCreated({ entryId: id, kind: input.kind, name: input.name, ts: Date.now() });
              }
              setNewEntryKind(null);
              setNewEntryGroupId(null);
            }}
          />
        )}

        {modalTab && (
          <AssumptionsAndRunsModal
            initialTab={modalTab}
            runData={runData}
            runs={isPreviewMode ? [] : ws.runs}
            disabled={isPreviewMode}
            onConfirmAssumption={handleConfirmAssumption}
            onRollbackRun={async (id) => ws.rollbackToRun(id)}
            onClose={() => setModalTab(null)}
          />
        )}

        {shareImportOpen && (
          <ShareImportModal
            initialTab="import"
            bundle={ws.exportableBundle}
            ledger={ledger}
            runData={runData}
            incomingBundle={ws.pendingShareBundle}
            onExportExcel={() => void runExport('excel')}
            onExportPdf={() => void runExport('pdf')}
            onExportReadOnlyHtml={() => void runExport('html')}
            onPreview={(b) => {
              handleEnterPreview(b);
              ws.setPendingShareBundle(null);
            }}
            onImport={(b, mode) => {
              setPreviewBundle(null);
              ws.importBundle(b, mode);
              ws.setPendingShareBundle(null);
            }}
            onClose={() => {
              setShareImportOpen(false);
              ws.setPendingShareBundle(null);
            }}
          />
        )}

        {decisionSandboxKind && (
          <DecisionSandboxModal
            initialKind={decisionSandboxKind}
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            onApplyDecision={(verdict) => {
              if (!isPreviewMode) {
                ws.applyDecisionVerdict(verdict);
                setUndoToast(`已写入决策：${verdict.spec.title}`);
              }
            }}
            onSwitchToQuickSpend={() => {
              setDecisionSandboxKind(null);
              setShowQuickSpendCheck(true);
            }}
            onClose={() => setDecisionSandboxKind(null)}
          />
        )}

        {showWealthGoal && (
          <WealthGoalModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            readOnly={isPreviewMode}
            onSaveGoal={(goal: WealthGoalTarget | null) => {
              if (!isPreviewMode) {
                ws.updateLedger({ wealthGoal: goal });
                setUndoToast(goal ? '已钉上目标资产靶点' : '已清除目标资产靶点');
              }
            }}
            onSaveLifeGoals={(lifeGoals) => {
              if (!isPreviewMode) {
                ws.updateLedger({ lifeGoals });
                setUndoToast('已更新串联多阶段目标时间线');
              }
            }}
            onApplyPacing={(action) => {
              if (!isPreviewMode) {
                ws.applyWealthGoalPacing(action);
                setUndoToast(
                  action.kind === 'combo_salary_step' || action.kind === 'combo_annual_raise'
                    ? '已将调薪与定投组合写入账本（可随时撤销）'
                    : '已应用目标投资节奏到「投资规划」',
                );
              }
            }}
            onExtendHorizon={(months) => {
              if (!isPreviewMode) {
                ws.updateLedger({ horizonMonths: Math.min(1200, Math.max(ledger.horizonMonths, months)) });
              }
            }}
            onSwitchToRetirement={() => {
              setShowWealthGoal(false);
              setRetireModalState({ standalone: false });
            }}
            onClose={() => setShowWealthGoal(false)}
          />
        )}

        {showStressCheckup && (
          <StressCheckupModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            onOpenPoster={(rep) => {
              setPosterStressSeed(rep);
              setShowStressCheckup(false);
              setShowPoster(true);
            }}
            onJumpToDate={jumpToTimelineDate}
            onClose={() => setShowStressCheckup(false)}
          />
        )}

        {quickCmdTab && !isPreviewMode && (
          <QuickCommandModal
            initialTab={quickCmdTab}
            baseDate={ledger.startDate}
            firstMonthKey={firstMonthKey}
            paydayDay={ledger.paydayDay}
            onExecuteItems={(items) => {
              ws.executeQuickCommands(items);
              setUndoToast(`已写入 ${items.length} 项建模指令`);
            }}
            onClose={() => setQuickCmdTab(null)}
          />
        )}

        {showCheckIn && !isPreviewMode && (
          <CheckInModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            checkIns={ws.checkIns}
            onCommitCheckIn={(input) => {
              ws.commitCheckIn(input);
              setUndoToast(`已完成 ${input.date} 现实校准`);
            }}
            onCommitRollingAnchor={(rollingAnchor) => {
              ws.updateLedger({ rollingAnchor });
              setUndoToast(`已锚定 ${rollingAnchor.anchorDate} 余额并开启滚动推演`);
            }}
            onClearRollingAnchor={() => {
              ws.updateLedger({ rollingAnchor: null });
              setUndoToast('已清除滚动推演锚点');
            }}
            onClose={() => setShowCheckIn(false)}
          />
        )}

        {showPoster && (
          <CheckupPosterModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            runData={runData}
            precomputedStress={posterStressSeed}
            onClose={() => setShowPoster(false)}
          />
        )}

        {showQuickSpendCheck && (
          <QuickSpendCheckModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            unexpectedBuffer={ledger.unexpectedBuffer ?? null}
            readOnly={isPreviewMode}
            onSaveEntry={isPreviewMode ? undefined : handleSaveQuickSpend}
            onJumpToDate={jumpToTimelineDate}
            onSwitchToDecisionSandbox={() => {
              setShowQuickSpendCheck(false);
              setDecisionSandboxKind('big_purchase');
            }}
            onClose={() => setShowQuickSpendCheck(false)}
          />
        )}

        {showKillLineRescue && (
          <KillLineRescueModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            readOnly={isPreviewMode}
            onSavePool={
              isPreviewMode ? undefined : (liquidityPool) => ws.updateLedger({ liquidityPool })
            }
            onApplyEntries={isPreviewMode ? undefined : handleApplyKillLineRescue}
            onClose={() => setShowKillLineRescue(false)}
          />
        )}

        {authModalMode && (
          <AuthModal
            auth={cloudAuth}
            localLedgerCount={ws.ledgers.length}
            initialMode={authModalMode}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
            onSuccess={handleAuthSuccess}
            onClose={() => setAuthModalMode(null)}
          />
        )}

        {legalModalTab && (
          <LegalDocsModal
            initialTab={legalModalTab}
            onClose={() => setLegalModalTab(null)}
          />
        )}

        {showFeedbackModal && (
          <FeedbackModal
            defaultContact={cloudAuth.user?.email ?? ''}
            onClose={() => setShowFeedbackModal(false)}
          />
        )}

        {showLoanTruthMirror && (
          <LoanTruthMirrorModal
            defaultMonthlyIncome={estimateMonthlyIncomeForMirror(entries)}
            onClose={() => setShowLoanTruthMirror(false)}
          />
        )}

        {showSponsorModal && <SponsorModal onClose={() => setShowSponsorModal(false)} />}

        {aiCopilotState && (
          <AiCopilotModal
            existingLedger={isPreviewMode ? null : { ledger, prePeriod, entries }}
            initialTab={aiCopilotState.tab}
            initialShareCode={aiCopilotState.initialShareCode}
            onApplyPreview={(preview: AiActionPreviewResult) => {
              const res = ws.applyAiCopilotPreview(preview);
              if (res.mode === 'create_ledger') {
                setAiCopilotState(null);
                setUndoToast(`AI 已为你创建新账本「${res.ledgerName}」`);
              } else {
                setUndoToast('已应用 AI 优化方案（支持撤销）');
              }
            }}
            onConfigChanged={setAiConfigured}
            onClose={() => setAiCopilotState(null)}
          />
        )}

        {fateQuizState && !fateQuizState.standalone && (
          <FateQuizModal
            initialMode={fateQuizState.mode}
            existingLedger={{ ledger, prePeriod, entries }}
            onConvertQuizToLedger={handleConvertQuizToLedger}
            onClose={handleCloseFateQuiz}
          />
        )}

        {retireModalState && !retireModalState.standalone && (
          <RetirementPlannerModal
            existingLedger={{ ledger, prePeriod, entries }}
            onSaveProfile={
              isPreviewMode ? undefined : (retirementProfile) => ws.updateLedger({ retirementProfile })
            }
            onUpdateBirthDate={
              isPreviewMode ? undefined : (birthDate) => ws.updateLedger({ birthDate })
            }
            onApplyToLedger={isPreviewMode ? undefined : handleApplyRetirementToLedger}
            onSwitchToWealthGoal={() => {
              setRetireModalState(null);
              setShowWealthGoal(true);
            }}
            onClose={handleCloseRetirement}
          />
        )}
        {undoToast && (
          <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2">
            <div className="animate-pop-in rounded-full bg-zinc-900/95 px-4 py-2 text-center text-xs font-medium text-white shadow-lg dark:bg-zinc-100/95 dark:text-zinc-900">
              {undoToast}
            </div>
          </div>
        )}
        <MobileTextSpotlight />
      </Suspense>
    );
  }

  return (
    <div className="h-app-screen flex flex-col overflow-hidden bg-[var(--canvas)]">
      {/* ==================== Clean Aligned Desktop / Tablet / Foldable Header ==================== */}
      <header className="z-20 shrink-0 border-b border-zinc-200/75 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90">
        <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-2 px-3 md:px-4 lg:gap-3 lg:px-6 xl:gap-4 xl:px-10">
          {/* Left: Brand + Responsive Ledger Selector */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <BrandMark size="sm" />
              <span className="hidden text-sm font-bold tracking-tight text-zinc-900 lg:inline dark:text-zinc-100">
                {t('brand')}
              </span>
            </div>

            <span className="hidden text-zinc-300 lg:inline dark:text-zinc-700">/</span>

            {isPreviewMode ? (
              <span className="inline-flex h-8 max-w-[150px] lg:max-w-[210px] items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 text-xs font-medium text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ledger.name}</span>
              </span>
            ) : (
              <Select
                size="sm"
                variant="subtle"
                className="w-[126px] md:w-[140px] lg:w-[168px] xl:w-[196px]"
                value={ws.activeLedgerId ?? ''}
                onChange={(id) => ws.switchLedger(id)}
                options={ws.ledgers.map((l) => ({
                  value: l.id,
                  label: l.name,
                }))}
              />
            )}
          </div>

          {/* Center: 3 Ultra-Clean Cohesive Primary Views (总览 · 账本 · 我的) */}
          <SegmentedTabs
            variant="nav"
            value={isStrictReadOnly && desktopTab === 'profile' ? 'overview' : desktopTab}
            onChange={(next) => {
              setDesktopTab(next);
              if (next === 'overview') setOverviewCanvasMode('chart');
            }}
            items={
              isStrictReadOnly
                ? [
                    { id: 'overview', label: t('navOverview') },
                    { id: 'ledger', label: t('navLedger') },
                  ]
                : [
                    { id: 'overview', label: t('navOverview') },
                    { id: 'ledger', label: t('navLedger') },
                    {
                      id: 'profile',
                      label: t('navProfile'),
                      icon:
                        ws.backupStatus.overdue && !isPreviewMode ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        ) : undefined,
                    },
                  ]
            }
          />

          {/* Right: Language + Cloud Auth + Undo/Redo + Branch badge + Balance Check + Quick + Add CTA */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden lg:flex items-center">
              <Select
                size="sm"
                variant="subtle"
                align="right"
                className="w-[96px]"
                value={prefs.lang}
                onChange={(v) => updatePrefs({ lang: v as LangMode })}
                options={LANGUAGE_OPTIONS.map((l) => ({ value: l.id, label: l.native }))}
              />
            </div>

            {!isStrictReadOnly && !isPreviewMode && (
              <button
                type="button"
                onClick={() => setAiCopilotState({})}
                title="本地 AI 财务副驾（自带密钥 · 仅存本机）"
                className="btn-press relative inline-flex h-8 items-center gap-1 rounded-lg border border-violet-200/85 bg-violet-50/75 px-2.5 text-xs font-semibold text-violet-800 hover:bg-violet-100/80 dark:border-violet-500/30 dark:bg-violet-500/12 dark:text-violet-300 dark:hover:bg-violet-500/20"
              >
                <Bot className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" />
                <span className="hidden sm:inline">AI 副驾</span>
                {aiConfigured && (
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                )}
              </button>
            )}

            {!isStrictReadOnly && !isPreviewMode && (
              <button
                type="button"
                onClick={() => setShowSponsorModal(true)}
                title="请作者喝杯咖啡 · 打赏支持"
                className="btn-press hidden h-8 items-center gap-1 rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-800 hover:bg-amber-100/80 xl:inline-flex dark:border-amber-500/25 dark:bg-amber-500/12 dark:text-amber-300 dark:hover:bg-amber-500/20"
              >
                <Coffee className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                <span>赞赏</span>
              </button>
            )}

            {!isStrictReadOnly && !isPreviewMode && (
              <button
                type="button"
                onClick={() => setShowFeedbackModal(true)}
                title="意见反馈与建议"
                className="btn-press inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200/90 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-teal-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-teal-300"
              >
                <MessageSquarePlus className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                <span className="hidden xl:inline">反馈</span>
              </button>
            )}

            {!isStrictReadOnly && !isPreviewMode && (
              <button
                type="button"
                onClick={() =>
                  cloudAuth.isSignedIn ? setDesktopTab('profile') : setAuthModalMode('login')
                }
                title={
                  cloudAuth.isSignedIn
                    ? `${cloudAuth.user?.email} · 云端同步管理`
                    : '登录 / 注册开启多端云同步'
                }
                className={`btn-press inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium ${
                  cloudAuth.isSignedIn
                    ? 'bg-teal-50 text-teal-800 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25'
                    : 'border border-zinc-200/90 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                {cloudAuth.syncStatus === 'offline' ? (
                  <CloudOff className="h-3.5 w-3.5 text-amber-500" />
                ) : (
                  <Cloud
                    className={`h-3.5 w-3.5 ${
                      cloudAuth.syncStatus === 'syncing'
                        ? 'animate-pulse text-sky-500'
                        : 'text-teal-600 dark:text-teal-400'
                    }`}
                  />
                )}
                <span className="hidden max-w-[76px] truncate xl:inline xl:max-w-[92px]">
                  {cloudAuth.isSignedIn
                    ? cloudAuth.user?.displayName || '云同步'
                    : '登录 / 云同步'}
                </span>
              </button>
            )}
            {!isPreviewMode && (ws.canUndo || ws.canRedo) && (
              <div className="flex items-center rounded-lg border border-zinc-200/80 bg-zinc-50/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  disabled={!ws.canUndo}
                  onClick={() => {
                    const label = ws.undoLabel ?? '上一步';
                    ws.undo();
                    setUndoToast(`已撤销：${label}`);
                  }}
                  title={ws.canUndo ? `撤销「${ws.undoLabel}」(Ctrl+Z)` : '无可撤销操作'}
                  className="btn-icon inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-white hover:text-zinc-900 disabled:opacity-30 disabled:hover:bg-transparent dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!ws.canRedo}
                  onClick={() => {
                    const label = ws.redoLabel ?? '下一步';
                    ws.redo();
                    setUndoToast(`已重做：${label}`);
                  }}
                  title={ws.canRedo ? `重做「${ws.redoLabel}」(Ctrl+Shift+Z)` : '无可重做操作'}
                  className="btn-icon inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-white hover:text-zinc-900 disabled:opacity-30 disabled:hover:bg-transparent dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {probabilityReport.hasBranches && (
              <button
                type="button"
                onClick={() => setDesktopTab('overview')}
                className="btn-press hidden h-8 items-center gap-1 rounded-lg bg-teal-50 px-2.5 text-xs font-medium text-teal-800 hover:bg-teal-100 lg:inline-flex dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25 tabular-nums"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>{`${probabilityReport.branchCount} 分支`}</span>
              </button>
            )}

            {!runData.run.identityCheck.passed && (
              <div className="inline-flex">
                <IdentityPill
                  report={runData.run.identityCheck}
                  onClick={() => setModalTab('identity')}
                />
              </div>
            )}

            {isStrictReadOnly ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void runExport('excel')}
                  className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => void runExport('pdf')}
                  className="btn-press inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200/90 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <FileText className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => void runExport('html')}
                  className="btn-press hidden h-8 items-center gap-1 rounded-lg border border-zinc-200/90 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 xl:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>HTML</span>
                </button>
              </div>
            ) : (
              !isPreviewMode && (
                <button
                  type="button"
                  onClick={() => setNewEntryKind('oneoff')}
                  title="记一笔 / 支持 Ctrl+K 一句话快记与 CSV 导入"
                  className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white hover:bg-zinc-800 lg:px-3.5 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{t('addEntry')}</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {/* ==================== Aligned Wide Workspace Canvas (stable scrollbar-gutter, zero shift) ==================== */}
      <div className="relative flex flex-1 overflow-hidden">
        <main className="sheet-scroll flex-1 overflow-y-auto [scrollbar-gutter:stable] py-5 lg:py-6">
          <div className="mx-auto max-w-[1480px] space-y-5 px-3 md:px-4 lg:px-6 xl:px-10">
            {/* Strict Read-Only Presentation Banner (Zero Edit/Import Controls!) OR Interactive Share Preview Banner */}
            {isStrictReadOnly ? (
              <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/75 px-4 py-2.5 text-xs text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span>
                    <strong>只读展示视图</strong>
                    <span> · 仅用于审阅与报表导出，不包含任何编辑控件</span>
                  </span>
                </div>
                <span className="text-[11px] opacity-75 tabular-nums">
                  {`${ledger.startDate} · ${ledger.horizonMonths} 个月 · ${entries.length} 条记录`}
                </span>
              </div>
            ) : isPreviewMode ? (
              <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/80 px-4 py-2.5 text-xs text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span>
                    正在<strong>只读预览</strong>分享账本「{ledger.name}」 · 不会改动你的本机数据
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSavePreviewToLocal}
                    className="btn-press rounded-lg bg-teal-600 px-3 py-1.5 font-semibold text-white hover:bg-teal-700"
                  >
                    保存到我的账本
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewBundle(null)}
                    className="btn-press rounded-lg bg-white px-3 py-1.5 font-medium text-teal-900 ring-1 ring-teal-200 hover:bg-teal-50 dark:bg-zinc-900 dark:text-teal-200 dark:ring-teal-500/30"
                  >
                    退出预览
                  </button>
                </div>
              </div>
            ) : null}

            {ws.error && (
              <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                <span>{ws.error}</span>
                <button
                  type="button"
                  onClick={() => ws.setError(null)}
                  className="font-medium underline"
                >
                  关闭
                </button>
              </div>
            )}

            <div key={desktopTab} className="animate-view-enter">
              <Suspense fallback={<ViewFallback />}>
                {desktopTab === 'overview' && (
                  <OverviewView
                    ledger={ledger}
                    prePeriod={prePeriod}
                    entries={viewEntries}
                    runData={viewRunData}
                    probabilityReport={viewProbReport}
                    excludedGroupIds={excludedGroupIds}
                    onToggleExcludeGroup={toggleExcludeGroup}
                    onResetExcludedGroups={() => setExcludedGroupIds([])}
                    planGroupsAnalysis={planGroupsAnalysis}
                    canvasMode={overviewCanvasMode}
                    onCanvasModeChange={setOverviewCanvasMode}
                    selectedDate={
                      selectedDate ||
                      resolveDefaultCalendarDate(runData.monthlyViews, ledger.startDate)
                    }
                    onSelectDate={setSelectedDate}
                    onAddDailyExpense={isPreviewMode ? undefined : handleAddDailyExpense}
                    onDeleteDailyExpense={isPreviewMode ? undefined : handleDeleteDailyExpense}
                    onSetDailyBudgetOverride={
                      isPreviewMode ? undefined : handleSetDailyBudgetOverride
                    }
                    onCalibrateLivingBudget={
                      isPreviewMode ? undefined : handleCalibrateLivingBudget
                    }
                    onExportCsv={() => downloadMonthlyCsv(ledger, runData)}
                    onExportExcel={() => void runExport('excel')}
                    onExportPdf={() => void runExport('pdf')}
                    onExportReadOnlyHtml={() => void runExport('html')}
                    onSelectPrePeriod={() => !isPreviewMode && setSelectedEntryId('__pre_period__')}
                    onOpenLedger={() => setDesktopTab('ledger')}
                    onJumpToDate={jumpToTimelineDate}
                    onAddEntry={(kind) => !isPreviewMode && setNewEntryKind(kind)}
                    onSaveInlineWhatIf={isPreviewMode ? undefined : handleSolidifyUnexpectedBuffer}
                    onOpenQuickSpendCheck={() => setShowQuickSpendCheck(true)}
                    onOpenKillLineRescue={() => setShowKillLineRescue(true)}
                    onOpenDecisionSandbox={
                      isStrictReadOnly
                        ? undefined
                        : (k) => setDecisionSandboxKind(k ?? 'big_purchase')
                    }
                    onOpenWealthGoal={() => setShowWealthGoal(true)}
                    onOpenStressCheckup={() => setShowStressCheckup(true)}
                    onOpenRetirement={() => setRetireModalState({})}
                    onOpenFateQuiz={(m = 'ledger') => setFateQuizState({ mode: m })}
                    onOpenPoster={() => {
                      setPosterStressSeed(null);
                      setShowPoster(true);
                    }}
                    readOnly={isPreviewMode}
                    onUpdateHorizon={(horizonMonths) =>
                      !isPreviewMode && ws.updateLedger({ horizonMonths })
                    }
                    onUpdateUnexpectedBuffer={(unexpectedBuffer) =>
                      !isPreviewMode && ws.updateLedger({ unexpectedBuffer })
                    }
                    onSolidifyUnexpectedBuffer={
                      isPreviewMode ? undefined : handleSolidifyUnexpectedBuffer
                    }
                    onUpdateEntryBranch={(entryId, patch) =>
                      !isPreviewMode &&
                      ws.updateEntry(
                        entryId,
                        {
                          ...patch,
                          confirmedStatus:
                            patch.branchMode === 'certain' ||
                            (patch.branchMode === undefined &&
                              (patch.probability === undefined || patch.probability >= 100))
                              ? 'confirmed'
                              : 'assumed',
                        },
                        true,
                        true,
                      )
                    }
                  />
                )}

                {desktopTab === 'ledger' && (
                  <LedgerManageView
                    ledger={ledger}
                    prePeriod={prePeriod}
                    entries={entries}
                    runData={runData}
                    disabled={isPreviewMode}
                    lastCreated={isPreviewMode ? null : lastCreated}
                    latestCheckInDate={ws.checkIns[ws.checkIns.length - 1]?.date ?? null}
                    onOpenCheckIn={isPreviewMode ? undefined : () => setShowCheckIn(true)}
                    onAddEntry={
                      isPreviewMode
                        ? undefined
                        : (kind, groupId) => {
                            setNewEntryGroupId(groupId ?? null);
                            setNewEntryKind(kind);
                          }
                    }
                    onJumpToDate={jumpToTimelineDate}
                    onUpdateLedger={(patch) => ws.updateLedger(patch)}
                    onUpdatePrePeriod={(patch) => ws.updatePrePeriod(patch)}
                    onUpdateReserve={(amt, checkFrom) => ws.upsertReserve(amt, checkFrom)}
                    onUpdateEntry={(id, patch, imm) => ws.updateEntry(id, patch, imm)}
                    onSelectEntry={(entry) => !isPreviewMode && setSelectedEntryId(entry.id)}
                    onSelectPrePeriod={() => !isPreviewMode && setSelectedEntryId('__pre_period__')}
                    onCloneEntry={(e) => ws.cloneEntry(e.id)}
                    onDeleteEntry={(e) => ws.deleteEntry(e.id)}
                    onMergeCashIncome={handleMergeCashIncome}
                    onRestoreAllInactive={handleRestoreAllInactive}
                    onOpenLoanTruthMirror={() => setShowLoanTruthMirror(true)}
                    onNotify={(msg) => setUndoToast(msg)}
                  />
                )}

                {desktopTab === 'profile' && !isStrictReadOnly && (
                  <PersonalView
                    ledgers={ws.ledgers}
                    allLedgerData={ws.allLedgerData}
                    activeLedger={ledger}
                    runData={runData}
                    runs={ws.runs}
                    bundle={isPreviewMode ? activeReadOnlyBundle : ws.exportableBundle}
                    backupStatus={ws.backupStatus}
                    cloudAuth={cloudAuth}
                    onOpenAuth={(m = 'login') => setAuthModalMode(m)}
                    onOpenLegal={(tab) => setLegalModalTab(tab)}
                    onOpenFeedback={() => setShowFeedbackModal(true)}
                    onOpenLoanTruthMirror={() => setShowLoanTruthMirror(true)}
                    onOpenSponsor={() => setShowSponsorModal(true)}
                    onOpenAiCopilot={(tab) => setAiCopilotState({ tab })}
                    aiConfigured={aiConfigured}
                    onCloudSyncToast={(msg) => setUndoToast(msg)}
                    onMarkBackedUp={ws.markBackedUp}
                    onPreviewBundle={handleEnterPreview}
                    onExportExcel={() => void runExport('excel')}
                    onExportPdf={() => void runExport('pdf')}
                    onExportReadOnlyHtml={() => void runExport('html')}
                    onSwitchLedger={(id) => {
                      setPreviewBundle(null);
                      ws.switchLedger(id);
                    }}
                    onCreateLedger={(input) => {
                      setPreviewBundle(null);
                      ws.createLedger(input);
                      trackEvent('ledger_created', { source: 'desktop' }, prefs.lang);
                      setDesktopTab('overview');
                    }}
                    onRenameLedger={(id, name) => ws.renameLedger(id, name)}
                    onDeleteLedger={(id) => ws.deleteLedger(id)}
                    onLoadDemo={() => {
                      setPreviewBundle(null);
                      ws.loadDemoLedger();
                      trackEvent('template_loaded', { templateId: 'demo' }, prefs.lang);
                      setDesktopTab('overview');
                    }}
                    onLoadTemplate={(tplId) => {
                      setPreviewBundle(null);
                      ws.loadTemplateLedger(tplId);
                      trackEvent('template_loaded', { templateId: tplId }, prefs.lang);
                      setDesktopTab('overview');
                    }}
                    onImportBundle={(b, mode) => {
                      setPreviewBundle(null);
                      ws.importBundle(b, mode);
                      setDesktopTab('overview');
                    }}
                    onRollbackRun={(id) => ws.rollbackToRun(id)}
                    onClearAllData={handleClearAllLocalData}
                  />
                )}
              </Suspense>
            </div>
          </div>
        </main>

        {/* Right Slide-Over Editor Drawer (disabled in read-only mode) */}
        {!isPreviewMode && selectedEntryId && (
          <>
            <div
              onClick={(e) => {
                const isTouchLike =
                  typeof window !== 'undefined' &&
                  (window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ||
                    window.innerWidth < 768);
                if (isTouchLike) {
                  setSelectedEntryId(null);
                  return;
                }
                const drawer = e.currentTarget.nextElementSibling as HTMLElement | null;
                if (drawer) {
                  drawer.classList.remove('animate-slide-in-right', 'animate-modal-nudge');
                  void drawer.offsetWidth;
                  drawer.classList.add('animate-modal-nudge');
                  window.setTimeout(() => drawer.classList.remove('animate-modal-nudge'), 260);
                }
              }}
              className="animate-backdrop-in absolute inset-0 z-20 bg-zinc-950/25 backdrop-blur-[1.5px]"
            />
            <aside className="animate-slide-in-right surface-elevated absolute inset-y-0 right-0 z-30 w-[432px] max-w-full pr-[env(safe-area-inset-right)]">
              {selectedEntryId === '__pre_period__' ? (
                <PrePeriodEditor
                  ledger={ledger}
                  prePeriod={prePeriod}
                  reserveEntry={reserveEntry}
                  disabled={isPreviewMode}
                  saving={false}
                  onUpdateLedger={(patch) => ws.updateLedger(patch)}
                  onUpdatePrePeriod={(patch) => ws.updatePrePeriod(patch)}
                  onUpdateReserve={(amt, checkFrom) => ws.upsertReserve(amt, checkFrom)}
                  onClose={() => setSelectedEntryId(null)}
                />
              ) : selectedEntry ? (
                <EntryEditor
                  entry={selectedEntry}
                  allEntries={entries}
                  firstMonthKey={firstMonthKey}
                  monthKeys={runData.monthlyViews
                    .filter((m) => m.periodIndex > 0)
                    .map((m) => m.monthKey)}
                  ledger={ledger}
                  prePeriod={prePeriod}
                  runSummary={runData.run.summary}
                  disabled={isPreviewMode}
                  saving={false}
                  getEntrySensitivity={activeGetEntrySensitivity}
                  getEarlySettlement={activeGetEarlySettlement}
                  onUpdateEntry={(id, patch, imm) => ws.updateEntry(id, patch, imm)}
                  onCloneEntry={(e) => ws.cloneEntry(e.id)}
                  onDeleteEntry={(e) => {
                    ws.deleteEntry(e.id);
                    setSelectedEntryId(null);
                  }}
                  onClose={() => setSelectedEntryId(null)}
                />
              ) : null}
            </aside>
          </>
        )}
      </div>

      {/* ==================== Modals ==================== */}
      {newEntryKind && !isPreviewMode && (
        <NewEntryModal
          initialKind={newEntryKind}
          initialGroupId={newEntryGroupId}
          planGroups={ledger.planGroups ?? []}
          defaultDate={ledger.startDate}
          firstMonthKey={firstMonthKey}
          paydayDay={ledger.paydayDay}
          onSwitchToQuickCommand={() => setQuickCmdTab('nlp')}
          onCancel={() => {
            setNewEntryKind(null);
            setNewEntryGroupId(null);
          }}
          onCreate={async (input) => {
            const id = ws.createEntry(input);
            if (id) {
              setLastCreated({ entryId: id, kind: input.kind, name: input.name, ts: Date.now() });
            }
            setNewEntryKind(null);
            setNewEntryGroupId(null);
          }}
        />
      )}

      <Suspense fallback={null}>
        {modalTab && (
          <AssumptionsAndRunsModal
            initialTab={modalTab}
            runData={runData}
            runs={isPreviewMode ? [] : ws.runs}
            disabled={isPreviewMode}
            onConfirmAssumption={handleConfirmAssumption}
            onRollbackRun={async (id) => ws.rollbackToRun(id)}
            onClose={() => setModalTab(null)}
          />
        )}

        {shareImportOpen && (
          <ShareImportModal
            initialTab="import"
            bundle={ws.exportableBundle}
            ledger={ledger}
            runData={runData}
            incomingBundle={ws.pendingShareBundle}
            onExportExcel={() => void runExport('excel')}
            onExportPdf={() => void runExport('pdf')}
            onExportReadOnlyHtml={() => void runExport('html')}
            onPreview={(b) => {
              handleEnterPreview(b);
              ws.setPendingShareBundle(null);
            }}
            onImport={(b, mode) => {
              setPreviewBundle(null);
              ws.importBundle(b, mode);
              ws.setPendingShareBundle(null);
            }}
            onClose={() => {
              setShareImportOpen(false);
              ws.setPendingShareBundle(null);
            }}
          />
        )}

        {decisionSandboxKind && (
          <DecisionSandboxModal
            initialKind={decisionSandboxKind}
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            onApplyDecision={(verdict) => {
              if (!isPreviewMode) {
                ws.applyDecisionVerdict(verdict);
                setUndoToast(`已写入决策：${verdict.spec.title}`);
              }
            }}
            onSwitchToQuickSpend={() => {
              setDecisionSandboxKind(null);
              setShowQuickSpendCheck(true);
            }}
            onClose={() => setDecisionSandboxKind(null)}
          />
        )}

        {showWealthGoal && (
          <WealthGoalModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            readOnly={isPreviewMode}
            onSaveGoal={(goal: WealthGoalTarget | null) => {
              if (!isPreviewMode) {
                ws.updateLedger({ wealthGoal: goal });
                setUndoToast(goal ? '已钉上目标资产靶点' : '已清除目标资产靶点');
              }
            }}
            onSaveLifeGoals={(lifeGoals) => {
              if (!isPreviewMode) {
                ws.updateLedger({ lifeGoals });
                setUndoToast('已更新串联多阶段目标时间线');
              }
            }}
            onApplyPacing={(action) => {
              if (!isPreviewMode) {
                ws.applyWealthGoalPacing(action);
                setUndoToast(
                  action.kind === 'combo_salary_step' || action.kind === 'combo_annual_raise'
                    ? '已将调薪与定投组合写入账本（可随时撤销）'
                    : '已应用目标投资节奏到「投资规划」',
                );
              }
            }}
            onExtendHorizon={(months) => {
              if (!isPreviewMode) {
                ws.updateLedger({ horizonMonths: Math.min(1200, Math.max(ledger.horizonMonths, months)) });
              }
            }}
            onSwitchToRetirement={() => {
              setShowWealthGoal(false);
              setRetireModalState({ standalone: false });
            }}
            onClose={() => setShowWealthGoal(false)}
          />
        )}

        {showStressCheckup && (
          <StressCheckupModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            onOpenPoster={(rep) => {
              setPosterStressSeed(rep);
              setShowStressCheckup(false);
              setShowPoster(true);
            }}
            onJumpToDate={jumpToTimelineDate}
            onClose={() => setShowStressCheckup(false)}
          />
        )}

        {quickCmdTab && !isPreviewMode && (
          <QuickCommandModal
            initialTab={quickCmdTab}
            baseDate={ledger.startDate}
            firstMonthKey={firstMonthKey}
            paydayDay={ledger.paydayDay}
            onExecuteItems={(items) => {
              ws.executeQuickCommands(items);
              setUndoToast(`已写入 ${items.length} 项建模指令`);
            }}
            onClose={() => setQuickCmdTab(null)}
          />
        )}

        {showCheckIn && !isPreviewMode && (
          <CheckInModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            checkIns={ws.checkIns}
            onCommitCheckIn={(input) => {
              ws.commitCheckIn(input);
              setUndoToast(`已完成 ${input.date} 现实校准`);
            }}
            onCommitRollingAnchor={(rollingAnchor) => {
              ws.updateLedger({ rollingAnchor });
              setUndoToast(`已锚定 ${rollingAnchor.anchorDate} 余额并开启滚动推演`);
            }}
            onClearRollingAnchor={() => {
              ws.updateLedger({ rollingAnchor: null });
              setUndoToast('已清除滚动推演锚点');
            }}
            onClose={() => setShowCheckIn(false)}
          />
        )}

        {showPoster && (
          <CheckupPosterModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            runData={runData}
            precomputedStress={posterStressSeed}
            onClose={() => setShowPoster(false)}
          />
        )}

        {showQuickSpendCheck && (
          <QuickSpendCheckModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            unexpectedBuffer={ledger.unexpectedBuffer ?? null}
            readOnly={isPreviewMode}
            onSaveEntry={isPreviewMode ? undefined : handleSaveQuickSpend}
            onJumpToDate={jumpToTimelineDate}
            onSwitchToDecisionSandbox={() => {
              setShowQuickSpendCheck(false);
              setDecisionSandboxKind('big_purchase');
            }}
            onClose={() => setShowQuickSpendCheck(false)}
          />
        )}

        {showKillLineRescue && (
          <KillLineRescueModal
            ledger={ledger}
            prePeriod={prePeriod}
            entries={entries}
            readOnly={isPreviewMode}
            onSavePool={
              isPreviewMode ? undefined : (liquidityPool) => ws.updateLedger({ liquidityPool })
            }
            onApplyEntries={isPreviewMode ? undefined : handleApplyKillLineRescue}
            onJumpToDate={jumpToTimelineDate}
            onClose={() => setShowKillLineRescue(false)}
          />
        )}

        {authModalMode && (
          <AuthModal
            auth={cloudAuth}
            localLedgerCount={ws.ledgers.length}
            initialMode={authModalMode}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
            onSuccess={handleAuthSuccess}
            onClose={() => setAuthModalMode(null)}
          />
        )}

        {legalModalTab && (
          <LegalDocsModal
            initialTab={legalModalTab}
            onClose={() => setLegalModalTab(null)}
          />
        )}

        {showFeedbackModal && (
          <FeedbackModal
            defaultContact={cloudAuth.user?.email ?? ''}
            onClose={() => setShowFeedbackModal(false)}
          />
        )}

        {showLoanTruthMirror && (
          <LoanTruthMirrorModal
            defaultMonthlyIncome={estimateMonthlyIncomeForMirror(entries)}
            onClose={() => setShowLoanTruthMirror(false)}
          />
        )}

        {showSponsorModal && <SponsorModal onClose={() => setShowSponsorModal(false)} />}

        {aiCopilotState && (
          <AiCopilotModal
            existingLedger={isPreviewMode ? null : { ledger, prePeriod, entries }}
            initialTab={aiCopilotState.tab}
            initialShareCode={aiCopilotState.initialShareCode}
            onApplyPreview={(preview: AiActionPreviewResult) => {
              const res = ws.applyAiCopilotPreview(preview);
              if (res.mode === 'create_ledger') {
                setAiCopilotState(null);
                setUndoToast(`AI 已为你创建新账本「${res.ledgerName}」`);
              } else {
                setUndoToast('已应用 AI 优化方案（支持撤销）');
              }
            }}
            onConfigChanged={setAiConfigured}
            onClose={() => setAiCopilotState(null)}
          />
        )}

        {fateQuizState && !fateQuizState.standalone && (
          <FateQuizModal
            initialMode={fateQuizState.mode}
            existingLedger={{ ledger, prePeriod, entries }}
            onConvertQuizToLedger={handleConvertQuizToLedger}
            onClose={handleCloseFateQuiz}
          />
        )}

        {retireModalState && !retireModalState.standalone && (
          <RetirementPlannerModal
            existingLedger={{ ledger, prePeriod, entries }}
            onSaveProfile={
              isPreviewMode ? undefined : (retirementProfile) => ws.updateLedger({ retirementProfile })
            }
            onUpdateBirthDate={
              isPreviewMode ? undefined : (birthDate) => ws.updateLedger({ birthDate })
            }
            onApplyToLedger={isPreviewMode ? undefined : handleApplyRetirementToLedger}
            onSwitchToWealthGoal={() => {
              setRetireModalState(null);
              setShowWealthGoal(true);
            }}
            onClose={handleCloseRetirement}
          />
        )}
      </Suspense>
      {/* Floating Undo/Redo Feedback Toast */}
      {undoToast && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
          <div className="animate-pop-in rounded-full bg-zinc-900/95 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-zinc-100/95 dark:text-zinc-900">
            {undoToast}
          </div>
        </div>
      )}
      <MobileTextSpotlight />
    </div>
  );
}

export default App;
