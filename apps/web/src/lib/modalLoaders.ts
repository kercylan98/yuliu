/**
 * Centralized dynamic chunk loaders for views & modals + gentle idle prefetcher.
 * Pre-warming common modal JS chunks during browser idle time eliminates the
 * network + ES module parse stall on first click without slowing down initial FCP/TTI.
 */

export const modalLoaders = {
  MobileApp: () =>
    import('../components/layout/MobileApp.js').then((m) => ({ default: m.MobileApp })),
  LedgerManageView: () =>
    import('../components/views/LedgerManageView.js').then((m) => ({
      default: m.LedgerManageView,
    })),
  PersonalView: () =>
    import('../components/views/PersonalView.js').then((m) => ({ default: m.PersonalView })),
  SettingsModal: () =>
    import('../components/modals/SettingsModal.js').then((m) => ({ default: m.SettingsModal })),
  ShareImportModal: () =>
    import('../components/modals/ShareImportModal.js').then((m) => ({
      default: m.ShareImportModal,
    })),
  AssumptionsAndRunsModal: () =>
    import('../components/views/AssumptionsAndRunsModal.js').then((m) => ({
      default: m.AssumptionsAndRunsModal,
    })),
  DecisionSandboxModal: () =>
    import('../components/modals/DecisionSandboxModal.js').then((m) => ({
      default: m.DecisionSandboxModal,
    })),
  WealthGoalModal: () =>
    import('../components/modals/WealthGoalModal.js').then((m) => ({
      default: m.WealthGoalModal,
    })),
  StressCheckupModal: () =>
    import('../components/modals/StressCheckupModal.js').then((m) => ({
      default: m.StressCheckupModal,
    })),
  QuickCommandModal: () =>
    import('../components/modals/QuickCommandModal.js').then((m) => ({
      default: m.QuickCommandModal,
    })),
  CheckInModal: () =>
    import('../components/modals/CheckInModal.js').then((m) => ({ default: m.CheckInModal })),
  CheckupPosterModal: () =>
    import('../components/modals/CheckupPosterModal.js').then((m) => ({
      default: m.CheckupPosterModal,
    })),
  FateQuizModal: () =>
    import('../components/modals/FateQuizModal.js').then((m) => ({ default: m.FateQuizModal })),
  RetirementPlannerModal: () =>
    import('../components/modals/RetirementPlannerModal.js').then((m) => ({
      default: m.RetirementPlannerModal,
    })),
  QuickSpendCheckModal: () =>
    import('../components/modals/QuickSpendCheckModal.js').then((m) => ({
      default: m.QuickSpendCheckModal,
    })),
  KillLineRescueModal: () =>
    import('../components/modals/KillLineRescueModal.js').then((m) => ({
      default: m.KillLineRescueModal,
    })),
  AuthModal: () =>
    import('../components/modals/AuthModal.js').then((m) => ({ default: m.AuthModal })),
  LegalDocsModal: () =>
    import('../components/modals/LegalDocsModal.js').then((m) => ({ default: m.LegalDocsModal })),
  FeedbackModal: () =>
    import('../components/modals/FeedbackModal.js').then((m) => ({ default: m.FeedbackModal })),
  LoanTruthMirrorModal: () =>
    import('../components/modals/LoanTruthMirrorModal.js').then((m) => ({
      default: m.LoanTruthMirrorModal,
    })),
  SponsorModal: () =>
    import('../components/modals/SponsorModal.js').then((m) => ({ default: m.SponsorModal })),
  AiCopilotModal: () =>
    import('../components/modals/AiCopilotModal.js').then((m) => ({ default: m.AiCopilotModal })),
  AdminDashboard: () =>
    import('../components/admin/AdminDashboard.js').then((m) => ({ default: m.AdminDashboard })),
};

const PREFETCH_QUEUE: Array<() => Promise<unknown>> = [
  modalLoaders.AiCopilotModal,
  modalLoaders.WealthGoalModal,
  modalLoaders.StressCheckupModal,
  modalLoaders.DecisionSandboxModal,
  modalLoaders.KillLineRescueModal,
  modalLoaders.RetirementPlannerModal,
  modalLoaders.QuickSpendCheckModal,
  modalLoaders.SettingsModal,
  modalLoaders.CheckInModal,
  modalLoaders.QuickCommandModal,
  modalLoaders.AuthModal,
  modalLoaders.SponsorModal,
  modalLoaders.FeedbackModal,
  modalLoaders.LoanTruthMirrorModal,
  modalLoaders.ShareImportModal,
  modalLoaders.FateQuizModal,
  modalLoaders.CheckupPosterModal,
  modalLoaders.AssumptionsAndRunsModal,
];

let prefetchStarted = false;

/**
 * Gently warms high-frequency modal JS chunks after initial mount when the main thread is idle.
 * Automatically skips when Data Saver or slow 2G connection is detected.
 */
export function scheduleIdleModalPrefetch(): () => void {
  if (typeof window === 'undefined' || prefetchStarted) return () => {};

  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return () => {};
  }

  prefetchStarted = true;
  let cancelled = false;
  let idx = 0;
  let timerId: number | null = null;
  let idleId: number | null = null;

  const ric = (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  }).requestIdleCallback;
  const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;

  const pump = () => {
    if (cancelled || idx >= PREFETCH_QUEUE.length) return;
    const loader = PREFETCH_QUEUE[idx++];
    void loader().catch(() => {});
    if (idx < PREFETCH_QUEUE.length) {
      if (ric) {
        idleId = ric(() => pump(), { timeout: 2500 });
      } else {
        timerId = window.setTimeout(pump, 180);
      }
    }
  };

  // Start after initial paint & interactive hydration settle (~1.2s)
  timerId = window.setTimeout(() => {
    if (cancelled) return;
    if (ric) {
      idleId = ric(() => pump(), { timeout: 2500 });
    } else {
      pump();
    }
  }, 1200);

  return () => {
    cancelled = true;
    if (timerId !== null) window.clearTimeout(timerId);
    if (idleId !== null && cic) cic(idleId);
  };
}
