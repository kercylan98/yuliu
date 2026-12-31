import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  PlusCircle,
  RefreshCw,
  Send,
  Settings2,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Unlock,
  Wand2,
  Wifi,
  X,
} from 'lucide-react';
import {
  D,
  buildAiCopilotSystemPrompt,
  buildLedgerAiContextSnapshot,
  decryptAiShareCode,
  encryptAiShareCode,
  extractAiActionBundleFromText,
  formatAiContextForPrompt,
  generateRandomSharePassphrase,
  previewAiActionBundle,
  resolveBuilderDraftChain,
  type AiActionBundle,
  type AiActionPreviewResult,
  type AiCopilotMode,
  type Entry,
  type Ledger,
  type PrePeriod,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import {
  AI_PROVIDER_PRESETS,
  DEFAULT_LOCAL_AI_CONFIG,
  clearLocalAiConfig,
  isLocalAiConfigured,
  loadLocalAiConfig,
  resolveChatCompletionsUrl,
  saveLocalAiConfig,
  streamLocalAiChat,
  testLocalAiConnection,
  type AiProviderPresetId,
  type ChatTurnMessage,
  type LocalAiConfig,
} from '../../lib/aiClient.js';
import { fmtDelta, fmtMoney } from '../../lib/format.js';
import { todayIso } from '../../lib/localStore.js';
import {
  getLedgerFingerprint,
  getOrComputeCached,
  useDeferredCompute,
} from '../../lib/perfCache.js';
import { usePreferences } from '../../lib/preferences.js';
import { ChatMarkdown } from '../common/ChatMarkdown.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';

interface AiCopilotModalProps {
  existingLedger?: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } | null;
  initialTab?: 'advisor' | 'builder' | 'config';
  initialShareCode?: string | null;
  onApplyPreview: (preview: AiActionPreviewResult) => void;
  onConfigChanged?: (configured: boolean) => void;
  onClose: () => void;
}

interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  rawContent: string;
  reasoning: string;
  streaming?: boolean;
  error?: string;
}

type CopilotTab = 'advisor' | 'builder' | 'config';

function AiActionPreviewCard({
  bundle,
  existingLedger,
  isBuilderMode = false,
  applied,
  onApply,
}: {
  bundle: AiActionBundle;
  existingLedger: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } | null;
  isBuilderMode?: boolean;
  applied: boolean;
  onApply: (preview: AiActionPreviewResult) => void;
}) {
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(bundle.actions.map((_, idx) => idx)),
  );

  const effectiveBundle = useMemo<AiActionBundle>(() => {
    if (existingLedger) {
      return { ...bundle, mode: 'mutate_ledger' };
    }
    return bundle;
  }, [bundle, existingLedger]);

  const preview = useMemo(
    () => previewAiActionBundle(effectiveBundle, existingLedger, todayIso(), selected),
    [effectiveBundle, existingLedger, selected],
  );

  const isCreateCard = isBuilderMode || preview.mode === 'create_ledger';
  const isBuilderRefinement = isBuilderMode && existingLedger !== null;

  const toggleIdx = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const selectedValidCount = preview.items.filter((i) => i.valid && selected.has(i.index)).length;
  const canApply =
    !applied &&
    (isCreateCard
      ? preview.afterMetrics.entryCount > 0 || D(preview.nextLedger.startingCash).gte(0)
      : selectedValidCount > 0);

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-teal-200/85 bg-white/95 shadow-xs dark:border-teal-500/30 dark:bg-zinc-950/85">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100/80 bg-teal-50/60 px-3.5 py-2.5 dark:border-teal-500/20 dark:bg-teal-500/10">
        <div className="flex min-w-0 items-center gap-1.5">
          <Wand2 className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
          <span className="truncate text-xs font-bold text-teal-950 dark:text-teal-200">
            {isBuilderRefinement
              ? 'AI 建账草稿（基于上轮累计）· 本地精准预演'
              : isCreateCard
                ? 'AI 建账草稿 · 本地精准预演'
                : 'AI 优化方案 · 本地精准预演'}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            preview.identityPassed
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
              : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
          }`}
        >
          <CheckCircle2 className="h-3 w-3" />
          <span>{preview.identityPassed ? '恒等式 100% 核平' : '需核对'}</span>
        </span>
      </div>

      {/* Exact Decimal Dry-Run Metrics */}
      <div className="grid grid-cols-2 gap-2 border-b border-zinc-100 p-3 text-[11px] tabular-nums sm:grid-cols-3 dark:border-zinc-800">
        <div className="rounded-xl bg-zinc-50 px-2.5 py-2 dark:bg-zinc-900/70">
          <div className="text-[10px] text-zinc-400">
            {isCreateCard ? '起算现金 / 周期' : '最紧日可花缓冲'}
          </div>
          <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
            {isCreateCard
              ? `${fmtMoney(preview.nextLedger.startingCash)} · ${preview.nextLedger.horizonMonths}月`
              : fmtMoney(preview.afterMetrics.minAvailable)}
          </div>
          {!isCreateCard && preview.deltas && (
            <div
              className={`mt-0.5 text-[10px] font-semibold ${
                D(preview.deltas.minAvailableDelta).gte(0)
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {fmtDelta(preview.deltas.minAvailableDelta)}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-zinc-50 px-2.5 py-2 dark:bg-zinc-900/70">
          <div className="text-[10px] text-zinc-400">
            {isCreateCard ? '预估最低可花' : '期末总净资产'}
          </div>
          <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
            {isCreateCard
              ? fmtMoney(preview.afterMetrics.minAvailable)
              : fmtMoney(preview.afterMetrics.finalNetWorth)}
          </div>
          {preview.deltas && (
            <div
              className={`mt-0.5 text-[10px] font-semibold ${
                D(isCreateCard ? preview.deltas.minAvailableDelta : preview.deltas.finalNetWorthDelta).gte(0)
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {fmtDelta(isCreateCard ? preview.deltas.minAvailableDelta : preview.deltas.finalNetWorthDelta)}
            </div>
          )}
        </div>

        <div className="col-span-2 rounded-xl bg-zinc-50 px-2.5 py-2 sm:col-span-1 dark:bg-zinc-900/70">
          <div className="text-[10px] text-zinc-400">
            {isCreateCard ? '期末总净资产' : '资金链状态'}
          </div>
          <div
            className={`mt-0.5 font-bold ${
              preview.afterMetrics.firstNegativeDate
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {isCreateCard
              ? fmtMoney(preview.afterMetrics.finalNetWorth)
              : preview.afterMetrics.firstNegativeDate
                ? `${preview.afterMetrics.firstNegativeDate} 穿底`
                : '全程不断流'}
          </div>
          <div className="mt-0.5 text-[10px] text-zinc-400">
            {`共 ${preview.afterMetrics.entryCount} 条账本明细`}
          </div>
        </div>
      </div>

      {/* Interactive Checklist */}
      {preview.items.length > 0 && (
        <div className="max-h-[190px] divide-y divide-zinc-100 overflow-y-auto px-3 py-1 dark:divide-zinc-800/80">
          {preview.items.map((item) => (
            <label
              key={item.index}
              className={`flex cursor-pointer items-start gap-2 py-2 text-[11px] ${
                !item.valid ? 'opacity-50' : ''
              }`}
            >
              <input
                type="checkbox"
                disabled={!item.valid || applied}
                checked={item.valid && selected.has(item.index)}
                onChange={() => toggleIdx(item.index)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-teal-600"
              />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-zinc-800 dark:text-zinc-100">{item.label}</div>
                {item.detail && (
                  <div className="mt-0.5 truncate text-[10px] text-zinc-500 tabular-nums dark:text-zinc-400">
                    {item.detail}
                  </div>
                )}
                {item.warning && (
                  <div className="mt-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                    {item.warning}
                  </div>
                )}
              </div>
            </label>
          ))}
        </div>
      )}

      {/* Apply Button */}
      <div className="flex items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <span className="truncate text-[10px] text-zinc-400">{preview.summary}</span>
        {applied ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
            <Check className="h-3.5 w-3.5" />
            <span>已写入账本</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={!canApply}
            onClick={() =>
              onApply(isBuilderMode ? { ...preview, mode: 'create_ledger' } : preview)
            }
            className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-teal-700 disabled:opacity-45"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>
              {isCreateCard
                ? '一键创建为新账本'
                : `一键应用 (${selectedValidCount} 项)`}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function AiCopilotModal({
  existingLedger = null,
  initialTab,
  initialShareCode = null,
  onApplyPreview,
  onConfigChanged,
  onClose,
}: AiCopilotModalProps) {
  const { prefs, tr } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const [config, setConfig] = useState<LocalAiConfig>(() => loadLocalAiConfig());
  const configured = isLocalAiConfigured(config);

  const defaultTab: CopilotTab = initialShareCode
    ? 'config'
    : (initialTab ?? (!configured ? 'config' : existingLedger ? 'advisor' : 'builder'));
  const [tab, setTab] = useState<CopilotTab>(
    defaultTab === 'advisor' && !existingLedger ? 'builder' : defaultTab,
  );

  // Config UI state
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  // Encrypted local key sharing (export / import) state
  const [sharePanelMode, setSharePanelMode] = useState<'none' | 'export' | 'import'>(() =>
    initialShareCode ? 'import' : 'none',
  );
  const [sharePassphrase, setSharePassphrase] = useState(() => generateRandomSharePassphrase(6));
  const [showSharePass, setShowSharePass] = useState(true);
  const [shareLabel, setShareLabel] = useState('');
  const [shareExpiryHours, setShareExpiryHours] = useState<'never' | '24' | '168' | '720'>('168');
  const [shareConfirmStep, setShareConfirmStep] = useState(false);
  const [shareRiskAck, setShareRiskAck] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [generatedShareCode, setGeneratedShareCode] = useState<string | null>(null);
  const [copiedShareKind, setCopiedShareKind] = useState<'code' | 'link' | 'pass' | null>(null);

  const [importCodeInput, setImportCodeInput] = useState(initialShareCode ?? '');
  const [importPassphrase, setImportPassphrase] = useState('');
  const [showImportPass, setShowImportPass] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<{ label?: string; model: string } | null>(null);

  // Sync incoming #ai_share hash code even if modal is already mounted
  useEffect(() => {
    if (!initialShareCode) return;
    setTab('config');
    setSharePanelMode('import');
    setImportCodeInput(initialShareCode);
    setImportError(null);
  }, [initialShareCode]);

  // Chat state (separate histories for Advisor vs Builder)
  const [advisorMsgs, setAdvisorMsgs] = useState<UiChatMessage[]>([]);
  const [builderMsgs, setBuilderMsgs] = useState<UiChatMessage[]>([]);
  const [draftInput, setDraftInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [appliedMsgIds, setAppliedMsgIds] = useState<Set<string>>(() => new Set());
  const [showContextPreview, setShowContextPreview] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const activeMode: AiCopilotMode = tab === 'builder' ? 'builder' : 'advisor';
  const activeMsgs = activeMode === 'builder' ? builderMsgs : advisorMsgs;
  const setActiveMsgs = activeMode === 'builder' ? setBuilderMsgs : setAdvisorMsgs;

  // Ground-truth decimal.js snapshot for advisor mode (deferred + LRU-cached; skipped on config/builder!)
  const advisorCtxKey = useMemo(() => {
    if (tab !== 'advisor' || !existingLedger) return null;
    const fp = getLedgerFingerprint(
      existingLedger.ledger,
      existingLedger.prePeriod,
      existingLedger.entries,
    );
    return `ai_ctx:${fp}:${config.maskSensitiveNotes ? 1 : 0}`;
  }, [tab, existingLedger, config.maskSensitiveNotes]);

  const { data: contextSnapshot } = useDeferredCompute(advisorCtxKey, () =>
    buildLedgerAiContextSnapshot(
      existingLedger!.ledger,
      existingLedger!.prePeriod,
      existingLedger!.entries,
      { maskSensitiveNotes: config.maskSensitiveNotes },
    ),
  );

  // Cumulative multi-turn draft chain for builder mode (Turn 2/3/N always builds on prior turns!)
  const builderDraftChain = useMemo(
    () => (tab === 'builder' ? resolveBuilderDraftChain(builderMsgs, todayIso()) : { latestDraft: null, baseByMsgId: new Map() }),
    [tab, builderMsgs],
  );

  const builderCtxKey = useMemo(() => {
    if (tab !== 'builder' || !builderDraftChain.latestDraft) return null;
    const d = builderDraftChain.latestDraft;
    const fp = getLedgerFingerprint(d.ledger, d.prePeriod, d.entries);
    return `ai_draft_ctx:${fp}:${config.maskSensitiveNotes ? 1 : 0}`;
  }, [tab, builderDraftChain.latestDraft, config.maskSensitiveNotes]);

  const { data: builderDraftSnapshot } = useDeferredCompute(builderCtxKey, () => {
    const d = builderDraftChain.latestDraft!;
    return buildLedgerAiContextSnapshot(d.ledger, d.prePeriod, d.entries, {
      maskSensitiveNotes: config.maskSensitiveNotes,
    });
  });

  const activeSnapshot = activeMode === 'advisor' ? contextSnapshot : builderDraftSnapshot;
  const activePromptText = useMemo(
    () => (activeSnapshot ? formatAiContextForPrompt(activeSnapshot) : ''),
    [activeSnapshot],
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMsgs.length, isStreaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const persistConfig = (next: LocalAiConfig) => {
    setConfig(next);
    saveLocalAiConfig(next);
    onConfigChanged?.(isLocalAiConfigured(next));
  };

  const handleSelectPreset = (presetId: AiProviderPresetId) => {
    const preset = AI_PROVIDER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTestResult(null);
    persistConfig({
      ...config,
      presetId,
      baseUrl: preset.baseUrl || config.baseUrl,
      model: preset.defaultModel || config.model,
    });
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    persistConfig(config);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleTestConnection = async () => {
    persistConfig(config);
    setTesting(true);
    setTestResult(null);
    const res = await testLocalAiConnection(config);
    setTesting(false);
    if (res.ok) {
      setTestResult({
        ok: true,
        msg: `连接成功 (${res.latencyMs}ms) · 模型响应：${res.replyPreview}`,
      });
    } else {
      setTestResult({ ok: false, msg: res.error });
    }
  };

  const handleClearConfig = () => {
    clearLocalAiConfig();
    setConfig(DEFAULT_LOCAL_AI_CONFIG);
    setTestResult(null);
    onConfigChanged?.(false);
  };

  const sendMessage = async (textOverride?: string) => {
    const userText = (textOverride ?? draftInput).trim();
    if (!userText || isStreaming) return;
    if (!configured) {
      setTab('config');
      return;
    }

    const userMsg: UiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      rawContent: userText,
      reasoning: '',
    };
    const asstId = `a-${Date.now() + 1}`;
    const asstPlaceholder: UiChatMessage = {
      id: asstId,
      role: 'assistant',
      rawContent: '',
      reasoning: '',
      streaming: true,
    };

    const nextHistory = [...activeMsgs, userMsg];
    setActiveMsgs([...nextHistory, asstPlaceholder]);
    setDraftInput('');
    setIsStreaming(true);

    const resolvedSnapshot =
      activeMode === 'advisor'
        ? contextSnapshot ??
          (existingLedger
            ? getOrComputeCached(
                advisorCtxKey ??
                  `ai_ctx:${getLedgerFingerprint(existingLedger.ledger, existingLedger.prePeriod, existingLedger.entries)}:${config.maskSensitiveNotes ? 1 : 0}`,
                () =>
                  buildLedgerAiContextSnapshot(
                    existingLedger.ledger,
                    existingLedger.prePeriod,
                    existingLedger.entries,
                    { maskSensitiveNotes: config.maskSensitiveNotes },
                  ),
              )
            : null)
        : builderDraftSnapshot ??
          (builderDraftChain.latestDraft
            ? getOrComputeCached(
                builderCtxKey ??
                  `ai_draft_ctx:${getLedgerFingerprint(builderDraftChain.latestDraft.ledger, builderDraftChain.latestDraft.prePeriod, builderDraftChain.latestDraft.entries)}:${config.maskSensitiveNotes ? 1 : 0}`,
                () =>
                  buildLedgerAiContextSnapshot(
                    builderDraftChain.latestDraft!.ledger,
                    builderDraftChain.latestDraft!.prePeriod,
                    builderDraftChain.latestDraft!.entries,
                    { maskSensitiveNotes: config.maskSensitiveNotes },
                  ),
              )
            : null);

    const systemPrompt = buildAiCopilotSystemPrompt({
      mode: activeMode,
      lang: prefs.lang,
      todayIso: todayIso(),
      snapshot: resolvedSnapshot,
    });

    const apiMessages: ChatTurnMessage[] = [
      { role: 'system', content: systemPrompt },
      ...nextHistory.slice(-12).map((m) => ({
        role: m.role,
        content: m.rawContent,
      })),
    ];

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const final = await streamLocalAiChat(config, apiMessages, {
        signal: controller.signal,
        onDelta: (fullContent, fullReasoning) => {
          setActiveMsgs((prev) =>
            prev.map((m) =>
              m.id === asstId
                ? { ...m, rawContent: fullContent, reasoning: fullReasoning }
                : m,
            ),
          );
        },
      });
      setActiveMsgs((prev) =>
        prev.map((m) =>
          m.id === asstId
            ? {
                ...m,
                rawContent: final.content,
                reasoning: final.reasoning,
                streaming: false,
              }
            : m,
        ),
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const isAbort = errMsg.toLowerCase().includes('abort');
      setActiveMsgs((prev) =>
        prev.map((m) =>
          m.id === asstId
            ? {
                ...m,
                streaming: false,
                error: isAbort ? undefined : errMsg,
                rawContent: m.rawContent || (isAbort ? '（已停止生成）' : ''),
              }
            : m,
        ),
      );
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const resetShareOutput = () => {
    setGeneratedShareCode(null);
    setShareConfirmStep(false);
    setShareRiskAck(false);
    setShareError(null);
    setCopiedShareKind(null);
  };

  const handleRequestShareConfirm = () => {
    setShareError(null);
    if (!config.baseUrl.trim() || !config.model.trim()) {
      setShareError('请先填写完整的 API Base URL 和模型名称');
      return;
    }
    if (sharePassphrase.trim().length < 4) {
      setShareError('请设置至少 4 位加密口令（建议 6 位以上字母与数字组合）');
      return;
    }
    setGeneratedShareCode(null);
    setShareRiskAck(false);
    setShareConfirmStep(true);
  };

  const handleConfirmGenerateShareCode = async () => {
    if (!shareRiskAck || shareBusy) return;
    setShareBusy(true);
    setShareError(null);
    try {
      const expiresAt =
        shareExpiryHours === 'never'
          ? null
          : new Date(Date.now() + Number(shareExpiryHours) * 3600 * 1000).toISOString();
      const code = await encryptAiShareCode(
        {
          presetId: config.presetId,
          baseUrl: config.baseUrl,
          model: config.model,
          apiKey: config.apiKey,
          temperature: config.temperature,
          label: shareLabel.trim() || undefined,
          expiresAt,
        },
        sharePassphrase,
      );
      setGeneratedShareCode(code);
      setShareConfirmStep(false);
      setShareRiskAck(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'WEB_CRYPTO_UNAVAILABLE') {
        setShareError('当前环境不支持本地 Web Crypto 加密，请在 HTTPS 或 localhost 下使用');
      } else if (msg === 'PASSPHRASE_TOO_SHORT') {
        setShareError('请设置至少 4 位加密口令（建议 6 位以上字母与数字组合）');
      } else {
        setShareError('生成加密分享码失败，请检查配置后重试');
      }
    } finally {
      setShareBusy(false);
    }
  };

  const handleCopyShare = async (kind: 'code' | 'link' | 'pass') => {
    if (!generatedShareCode && kind !== 'pass') return;
    const text =
      kind === 'pass'
        ? sharePassphrase.trim()
        : kind === 'code'
          ? generatedShareCode!
          : `${window.location.origin}${window.location.pathname}#ai_share=${encodeURIComponent(generatedShareCode!)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShareKind(kind);
      window.setTimeout(() => setCopiedShareKind((cur) => (cur === kind ? null : cur)), 2000);
    } catch {
      // fallback ignore
    }
  };

  const handleImportShareCode = async () => {
    if (importBusy) return;
    setImportBusy(true);
    setImportError(null);
    try {
      const res = await decryptAiShareCode(importCodeInput, importPassphrase);
      if (!res.ok) {
        const errMap: Record<typeof res.code, string> = {
          no_crypto: '当前环境不支持本地 Web Crypto 解密，请在 HTTPS 或 localhost 下使用',
          empty_passphrase: '请输入朋友给你的解密口令',
          invalid_format: '未识别到有效的 YULIU-AI1 加密分享码，请检查是否粘贴完整',
          expired: '该分享码已超过分享者设定的有效期，请向朋友重新获取',
          wrong_passphrase: '口令错误或分享码已损坏，请向朋友核对口令',
        };
        setImportError(errMap[res.code]);
        return;
      }
      const matchedPreset = AI_PROVIDER_PRESETS.find((p) => p.id === res.payload.presetId);
      const nextCfg: LocalAiConfig = {
        ...config,
        presetId: matchedPreset ? matchedPreset.id : 'custom',
        baseUrl: res.payload.baseUrl,
        model: res.payload.model,
        apiKey: res.payload.apiKey,
        temperature: res.payload.temperature ?? config.temperature,
      };
      persistConfig(nextCfg);
      setTestResult(null);
      setImportCodeInput('');
      setImportPassphrase('');
      setSharePanelMode('none');
      setImportNotice({
        label: res.payload.label,
        model: res.payload.model,
      });
      setTab(existingLedger ? 'advisor' : 'builder');
    } finally {
      setImportBusy(false);
    }
  };

  const activePreset = AI_PROVIDER_PRESETS.find((p) => p.id === config.presetId);
  const resolvedUrl = resolveChatCompletionsUrl(config.baseUrl);

  const advisorStarters = [
    '帮我做一次全面财务体检：指出最危险的时间点、斩杀线隐患和前 3 个最高杠杆优化动作',
    '结合我的高息负债路线图，对比「优先提前结清高息债」和「先攒够应急备用金」哪种更划算？并直接给出可落地动作',
    '结合我的保命最低月薪红线与裁员/降薪测算，如果突然降薪 30% 或被裁，我该怎么调整账本提前布防？',
    '帮我新建一个「稳健结余定投」规划组，把每月结余的 35% 拿去做年化 6% 定投，并验证会不会踩破资金底线',
  ];

  const builderStarters = [
    '我是上班族，请分轮问我几个简单问题，3 分钟帮我建立我的现金流基准账本',
    '我有房租、日常开销和几笔消费分期，帮我一步步录成账本并算出最紧日和上岸时间',
    '请引导我建立一个双薪家庭含房贷与育儿储备的长期账本',
    '我担心裁员或想换赛道，请引导我建立一个含 N+1 赔偿与支出压缩的过渡求职跑道账本',
  ];

  const tabItems: Array<{ id: CopilotTab; label: string }> = existingLedger
    ? [
        { id: 'advisor', label: '诊断与优化' },
        { id: 'builder', label: '对话建账' },
        { id: 'config', label: '本机模型配置' },
      ]
    : [
        { id: 'builder', label: '对话建账' },
        { id: 'config', label: '本机模型配置' },
      ];

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:h-[84dvh] sm:max-w-[780px] sm:rounded-2xl`}
      >
        {/* Top Handle & Header */}
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500/20 via-violet-500/20 to-sky-500/20 text-teal-700 ring-1 ring-teal-500/25 dark:text-teal-300">
                <Bot className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    本地 AI 财务副驾
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      configured
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                    }`}
                  >
                    <Lock className="h-2.5 w-2.5" />
                    <span className="max-w-[140px] truncate" data-no-i18n={configured ? '' : undefined}>
                      {configured ? config.model : '未配置本机密钥'}
                    </span>
                  </span>
                </div>
                <p className="truncate text-[11px] text-zinc-400">
                  自带密钥 · 仅存本机浏览器不同步 · 精准算力引擎直连驱动
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="border-b border-zinc-100 bg-zinc-50/70 px-5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
            <SegmentedTabs variant="grid" value={tab} onChange={setTab} items={tabItems} />
          </div>
        </div>

        {/* ==================== TAB: CONFIG (LOCAL BYOK) ==================== */}
        {tab === 'config' && (
          <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
            {/* Strict Local-Only Privacy Banner */}
            <div className="flex items-start gap-2.5 rounded-2xl border border-teal-200/80 bg-teal-50/65 p-3.5 text-[11px] leading-relaxed text-teal-900 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
              <div>
                <div className="font-bold">隐私铁律：密钥与端点 100% 仅存本机浏览器</div>
                <p className="mt-0.5 opacity-90">
                  你的 API Key 单独隔离在当前设备的本地存储中，绝不上传至预流服务器，也绝不进入云同步、.yuliu 备份或分享码。请求由你的浏览器直连所选模型厂商。
                </p>
              </div>
            </div>

            {/* Quick Local Encrypted Key Share / Import Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setSharePanelMode((cur) => (cur === 'import' ? 'none' : 'import'));
                }}
                className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  sharePanelMode === 'import'
                    ? 'border-violet-500 bg-violet-600 text-white shadow-2xs'
                    : 'border-violet-200/90 bg-violet-50/70 text-violet-800 hover:bg-violet-100/80 dark:border-violet-500/30 dark:bg-violet-500/12 dark:text-violet-300 dark:hover:bg-violet-500/20'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>导入朋友分享的密钥</span>
              </button>

              {configured && (
                <button
                  type="button"
                  onClick={() => {
                    resetShareOutput();
                    setSharePanelMode((cur) => (cur === 'export' ? 'none' : 'export'));
                  }}
                  className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    sharePanelMode === 'export'
                      ? 'border-amber-500 bg-amber-600 text-white shadow-2xs'
                      : 'border-amber-200/90 bg-amber-50/75 text-amber-900 hover:bg-amber-100/80 dark:border-amber-500/30 dark:bg-amber-500/12 dark:text-amber-300 dark:hover:bg-amber-500/20'
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>本地加密分享给朋友</span>
                </button>
              )}
            </div>

            {/* Inline Panel A: Import Friend's Encrypted Key Share Code */}
            {sharePanelMode === 'import' && (
              <div className="space-y-3 rounded-2xl border border-violet-200/90 bg-violet-50/50 p-4 dark:border-violet-500/30 dark:bg-violet-500/10">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-violet-950 dark:text-violet-200">
                      <Unlock className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      <span>导入朋友本地加密分享的密钥</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-violet-800/85 dark:text-violet-300/85">
                      粘贴以 YULIU-AI1: 开头的分享码（或整段聊天/导入链接），输入朋友给你的解密口令即可在本机解密启用。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSharePanelMode('none')}
                    className="rounded-lg p-1 text-violet-500 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <label className="block">
                  <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    加密分享码或链接
                  </span>
                  <textarea
                    rows={3}
                    spellCheck={false}
                    value={importCodeInput}
                    onChange={(e) => {
                      setImportCodeInput(e.target.value);
                      setImportError(null);
                    }}
                    placeholder={tr('粘贴 YULIU-AI1:... 分享码或完整导入链接')}
                    className="mt-1 w-full resize-none rounded-xl border border-violet-200 bg-white px-3 py-2 font-mono text-base sm:text-xs dark:border-violet-500/30 dark:bg-zinc-950"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    解密口令
                  </span>
                  <div className="relative mt-1">
                    <input
                      type={showImportPass ? 'text' : 'password'}
                      autoComplete="off"
                      spellCheck={false}
                      value={importPassphrase}
                      onChange={(e) => {
                        setImportPassphrase(e.target.value);
                        setImportError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleImportShareCode();
                        }
                      }}
                      placeholder={tr('输入朋友告知你的口令')}
                      className="w-full rounded-xl border border-violet-200 bg-white py-2 pl-3 pr-10 font-mono text-base sm:text-xs dark:border-violet-500/30 dark:bg-zinc-950"
                    />
                    <button
                      type="button"
                      onClick={() => setShowImportPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      {showImportPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                {importError && (
                  <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-[11px] text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    解密完全在你的浏览器本地完成，不会向预流发送任何密钥
                  </span>
                  <button
                    type="button"
                    disabled={importBusy || !importCodeInput.trim() || !importPassphrase.trim()}
                    onClick={() => void handleImportShareCode()}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-45"
                  >
                    {importBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Unlock className="h-3.5 w-3.5" />}
                    <span>{importBusy ? '解密中...' : '解密并立即启用'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Inline Panel B: Encrypt & Share My Key to Friends (with Mandatory 2nd Confirmation!) */}
            {sharePanelMode === 'export' && configured && (
              <div className="space-y-3 rounded-2xl border border-amber-200/90 bg-amber-50/45 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-amber-950 dark:text-amber-200">
                      <Share2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <span>本地加密分享当前 AI 配置</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-amber-900/80 dark:text-amber-300/85">
                      将当前接口地址、模型名称与 API Key 在本机用 AES-256-GCM 加密为分享码，朋友输入口令即可快速使用。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetShareOutput();
                      setSharePanelMode('none');
                    }}
                    className="rounded-lg p-1 text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Share params */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="flex items-center justify-between text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      <span>加密口令（至少 4 位）</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSharePassphrase(generateRandomSharePassphrase(6));
                          resetShareOutput();
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
                      >
                        <RefreshCw className="h-2.5 w-2.5" />
                        <span>随机口令</span>
                      </button>
                    </span>
                    <div className="relative mt-1">
                      <input
                        type={showSharePass ? 'text' : 'password'}
                        autoComplete="off"
                        spellCheck={false}
                        value={sharePassphrase}
                        onChange={(e) => {
                          setSharePassphrase(e.target.value);
                          resetShareOutput();
                        }}
                        placeholder={tr('设置分享口令')}
                        className="w-full rounded-xl border border-amber-200 bg-white py-2 pl-3 pr-10 font-mono text-base sm:text-xs dark:border-amber-500/30 dark:bg-zinc-950"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSharePass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        {showSharePass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      分享备注（选填）
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={shareLabel}
                      onChange={(e) => {
                        setShareLabel(e.target.value);
                        resetShareOutput();
                      }}
                      placeholder={tr('例如：朋友体验用 · DeepSeek')}
                      className="mt-1 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-base sm:text-xs dark:border-amber-500/30 dark:bg-zinc-950"
                    />
                  </label>
                </div>

                {/* Expiry pills */}
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    导入提醒有效期（仅前端校验）
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['24', '24 小时'],
                        ['168', '7 天'],
                        ['720', '30 天'],
                        ['never', '不限'],
                      ] as const
                    ).map(([val, text]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setShareExpiryHours(val);
                          resetShareOutput();
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          shareExpiryHours === val
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>

                {shareError && (
                  <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-[11px] text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{shareError}</span>
                  </div>
                )}

                {/* Step 1 Action Button */}
                {!shareConfirmStep && !generatedShareCode && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleRequestShareConfirm}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>生成本地加密分享码</span>
                    </button>
                  </div>
                )}

                {/* Step 2: Mandatory High-Visibility Risk Secondary Confirmation */}
                {shareConfirmStep && !generatedShareCode && (
                  <div className="space-y-3 rounded-xl border-2 border-rose-400/80 bg-rose-50/90 p-3.5 text-[11px] leading-relaxed text-rose-950 dark:border-rose-500/50 dark:bg-rose-950/55 dark:text-rose-100">
                    <div className="flex items-start gap-2">
                      <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                          安全风险二次确认：即便本地加密，依然不可靠且存在泄露风险
                        </div>
                        <ul className="list-disc space-y-1 pl-4 text-rose-900/90 dark:text-rose-200/90">
                          <li>
                            <strong>本地加密不等于绝对安全：</strong>
                            <span>一旦口令较短，或分享码与口令经同一聊天渠道发出，仍可能被截获或离线暴力破解。</span>
                          </li>
                          <li>
                            <strong>朋友解密后即持有明文 API Key：</strong>
                            <span>对方设备、浏览器插件或二次转发都可能导致你的密钥泄露并产生不可控计费。</span>
                          </li>
                          <li>
                            <strong>有效期仅为前端提醒：</strong>
                            <span>无法从服务端强制收回权限。强烈建议在模型商后台单独新建带消费限额的子 Key，停用时务必去后台吊销或重置。</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-white/80 p-2.5 dark:bg-zinc-950/60">
                      <input
                        type="checkbox"
                        checked={shareRiskAck}
                        onChange={(e) => setShareRiskAck(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-rose-600"
                      />
                      <span className="font-medium text-rose-900 dark:text-rose-200">
                        我已明确知晓即便本地加密仍不可靠、存在 API Key 泄露与计费风险，愿意自行承担并继续生成
                      </span>
                    </label>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShareConfirmStep(false);
                          setShareRiskAck(false);
                        }}
                        className="btn-press rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        取消分享
                      </button>
                      <button
                        type="button"
                        disabled={!shareRiskAck || shareBusy}
                        onClick={() => void handleConfirmGenerateShareCode()}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-45"
                      >
                        {shareBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
                        <span>{shareBusy ? '本地加密中...' : '确认知晓风险，生成分享码'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Generated Encrypted Share Code Output */}
                {generatedShareCode && (
                  <div className="space-y-2.5 rounded-xl border border-teal-300/80 bg-white/95 p-3.5 dark:border-teal-500/35 dark:bg-zinc-950/85">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-teal-800 dark:text-teal-300">
                      <span>已生成本地加密分享码（AES-256-GCM）</span>
                      <span className="font-mono text-[10px] text-zinc-400" data-no-i18n>
                        {`${generatedShareCode.length} chars`}
                      </span>
                    </div>
                    <textarea
                      readOnly
                      rows={3}
                      value={generatedShareCode}
                      onFocus={(e) => e.currentTarget.select()}
                      data-no-i18n
                      className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 p-2 font-mono text-[11px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyShare('code')}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                      >
                        {copiedShareKind === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedShareKind === 'code' ? '已复制分享码' : '复制加密分享码'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyShare('link')}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        {copiedShareKind === 'link' ? <Check className="h-3.5 w-3.5 text-teal-500" /> : <Link2 className="h-3.5 w-3.5" />}
                        <span>{copiedShareKind === 'link' ? '已复制导入链接' : '复制一键导入链接'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyShare('pass')}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        {copiedShareKind === 'pass' ? <Check className="h-3.5 w-3.5 text-teal-500" /> : <KeyRound className="h-3.5 w-3.5" />}
                        <span>{copiedShareKind === 'pass' ? '已复制口令' : '复制口令'}</span>
                      </button>
                    </div>
                    <p className="text-[10px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                      导入链接仅含 # 哈希密文（绝不经过服务器，也不含口令）。请务必将分享码/链接与口令通过不同渠道分开发送。
                    </p>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSaveConfig} className="space-y-4">

            {/* Provider Presets */}
            <div className="space-y-2">
              <div className="font-semibold text-zinc-700 dark:text-zinc-200">
                1. 选择模型服务预设（支持 OpenAI 兼容协议）
              </div>
              <div className="flex flex-wrap gap-1.5">
                {AI_PROVIDER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      config.presetId === preset.id
                        ? 'bg-zinc-900 text-white shadow-2xs dark:bg-zinc-100 dark:text-zinc-950'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800/90 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {activePreset && (
                <div className="text-[11px] text-zinc-400">{activePreset.hint}</div>
              )}
            </div>

            {/* Endpoint + Model + Key */}
            <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  API Base URL
                </span>
                <input
                  type="url"
                  required
                  value={config.baseUrl}
                  onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
                  placeholder="https://api.deepseek.com/v1"
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-base sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
                {resolvedUrl && (
                  <div className="mt-1 truncate font-mono text-[10px] text-zinc-400" data-no-i18n>
                    {`POST ${resolvedUrl}`}
                  </div>
                )}
              </label>

              <div className="space-y-1.5">
                <label className="block">
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    模型名称 (Model)
                  </span>
                  <input
                    type="text"
                    required
                    value={config.model}
                    onChange={(e) => setConfig({ ...config, model: e.target.value })}
                    placeholder="deepseek-chat"
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-base sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </label>
                {activePreset && activePreset.suggestedModels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activePreset.suggestedModels.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setConfig({ ...config, model: m })}
                        data-no-i18n
                        className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-medium transition ${
                          config.model === m
                            ? 'bg-teal-600 text-white'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <label className="block">
                <span className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  <span>API Key（仅存本机）</span>
                  {!activePreset?.requiresKey && (
                    <span className="text-teal-600 dark:text-teal-400">本地 Ollama 可留空</span>
                  )}
                </span>
                <div className="relative mt-1">
                  <input
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={config.apiKey}
                    onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                    placeholder={activePreset?.requiresKey ? 'sk-...' : tr('选填')}
                    className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-3 pr-10 font-mono text-base sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <div className="font-medium text-zinc-700 dark:text-zinc-200">
                    发送给模型前自动隐藏机构名与账本标题
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    仅传输结构化数值与精准算力摘要，保护个人隐私
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.maskSensitiveNotes}
                  onChange={(e) =>
                    persistConfig({ ...config, maskSensitiveNotes: e.target.checked })
                  }
                  className="h-4 w-4 shrink-0 accent-teal-600"
                />
              </label>
            </div>

            {testResult && (
              <div
                className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
                  testResult.ok
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-200'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1 leading-relaxed">{testResult.msg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
                >
                  {savedFlag ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <KeyRound className="h-3.5 w-3.5" />}
                  <span>{savedFlag ? '已保存至本机' : '保存本机配置'}</span>
                </button>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => void handleTestConnection()}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />}
                  <span>{testing ? '测试中...' : '测试连通性'}</span>
                </button>
              </div>

              {configured && (
                <button
                  type="button"
                  onClick={handleClearConfig}
                  className="btn-press inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>清除本机密钥</span>
                </button>
              )}
            </div>

            {configured && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setTab(existingLedger ? 'advisor' : 'builder')}
                  className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{existingLedger ? '开始 AI 账本诊断与优化 →' : '开始 AI 对话式建账 →'}</span>
                </button>
              </div>
            )}
            </form>
          </div>
        )}

        {/* ==================== TAB: ADVISOR / BUILDER CHAT ==================== */}
        {tab !== 'config' && (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Ground-Truth Context Bar (Advisor live ledger OR Builder accumulated draft) */}
            {activeSnapshot && (
              <div className="shrink-0 border-b border-zinc-100 bg-zinc-50/60 px-5 py-2 text-[11px] dark:border-zinc-800/80 dark:bg-zinc-900/40">
                <button
                  type="button"
                  onClick={() => setShowContextPreview((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left text-zinc-600 dark:text-zinc-300"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span className="truncate font-medium tabular-nums">
                      {activeMode === 'advisor'
                        ? `已同步精确算力：${activeSnapshot.entries.length} 条明细 · 最低可花 ${fmtMoney(activeSnapshot.metrics.globalMinAvailableBuffer)} · 保命月薪 ${fmtMoney(activeSnapshot.metrics.currentSurvivalFloor)}`
                        : `当前累计草稿：${activeSnapshot.entries.length} 条明细 · 起算 ${fmtMoney(activeSnapshot.startingCash)} · 最低可花 ${fmtMoney(activeSnapshot.metrics.globalMinAvailableBuffer)}`}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-zinc-400">
                    <span>查看摘要</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${showContextPreview ? 'rotate-180' : ''}`}
                    />
                  </span>
                </button>
                {showContextPreview && (
                  <pre
                    data-no-i18n
                    className="mt-2 max-h-[160px] overflow-auto rounded-xl bg-zinc-950 p-3 font-mono text-[10px] leading-relaxed text-zinc-300"
                  >
                    {activePromptText}
                  </pre>
                )}
              </div>
            )}

            {/* Chat Messages Scroll Area */}
            <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {importNotice && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200/80 bg-teal-50/75 px-3.5 py-2 text-[11px] font-medium text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/12 dark:text-teal-200">
                  <span className="inline-flex min-w-0 flex-wrap items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span>已解密启用朋友共享配置</span>
                    {importNotice.label && (
                      <span className="font-semibold" data-no-i18n>
                        {`· ${importNotice.label}`}
                      </span>
                    )}
                    <span className="font-mono text-[10px] opacity-85" data-no-i18n>
                      {`(${importNotice.model})`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setImportNotice(null)}
                    className="rounded p-0.5 text-teal-600 hover:bg-teal-100 dark:text-teal-300 dark:hover:bg-teal-900/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
              {!configured ? (
                <div className="mx-auto my-6 max-w-md rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5 text-center space-y-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                  <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    先配置你自己的大模型 API Key
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    支持 DeepSeek / 硅基流动 / 通义千问 / 智谱 / OpenAI / 本地 Ollama 等全部 OpenAI 兼容模型。密钥仅存本机，绝不上传预流服务器。
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSharePanelMode('none');
                        setTab('config');
                      }}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      <span>立即配置本机模型 →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImportError(null);
                        setSharePanelMode('import');
                        setTab('config');
                      }}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50/80 px-3.5 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>导入朋友分享的密钥</span>
                    </button>
                  </div>
                </div>
              ) : activeMsgs.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-zinc-200/75 bg-zinc-50/75 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {activeMode === 'advisor'
                        ? 'AI 账本诊断与优化军师已就绪'
                        : 'AI 多轮对话式建账采访师已就绪'}
                    </div>
                    <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {activeMode === 'advisor'
                        ? '所有数字已由本地精确引擎核算完毕。你可以直接追问分析，也可以让我直接帮你增改条目、建规划组或设提前结清——每套方案都会先跑本地精准预演，确认后再一键写入。'
                        : '不需要填复杂表单，聊 3 分钟告诉我你的现金、工资、房租开销和分期情况，我会在本地跑完会计恒等式校验后，为你一键生成可继续微调的专属账本。'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-zinc-400">快捷开场提问：</div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(activeMode === 'advisor' ? advisorStarters : builderStarters).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void sendMessage(q)}
                          className="btn-press rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-left text-xs leading-relaxed text-zinc-700 transition hover:border-teal-400 hover:bg-teal-50/40 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:border-teal-500/50"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                activeMsgs.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-zinc-900 px-3.5 py-2.5 text-xs leading-relaxed text-white dark:bg-zinc-100 dark:text-zinc-950">
                          {msg.rawContent}
                        </div>
                      </div>
                    );
                  }

                  const extracted = extractAiActionBundleFromText(msg.rawContent);
                  const reasoningText = [msg.reasoning, extracted.thinkingText]
                    .filter(Boolean)
                    .join('\n')
                    .trim();

                  return (
                    <div key={msg.id} className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                        <Bot className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 overflow-hidden rounded-2xl rounded-tl-sm border border-zinc-200/80 bg-zinc-50/80 px-4 py-3 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200">
                        {reasoningText && (
                          <details className="mb-2 rounded-xl bg-zinc-200/55 px-3 py-1.5 text-[11px] text-zinc-500 dark:bg-zinc-800/70 dark:text-zinc-400">
                            <summary className="cursor-pointer font-medium">
                              思考过程（点击展开）
                            </summary>
                            <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                              {reasoningText}
                            </p>
                          </details>
                        )}

                        {msg.error ? (
                          <div className="flex items-start gap-2 text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{msg.error}</span>
                          </div>
                        ) : extracted.displayText ? (
                          <ChatMarkdown text={extracted.displayText} />
                        ) : msg.streaming ? (
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>正在结合账本精确数据推演思考...</span>
                          </span>
                        ) : null}

                        {msg.streaming && extracted.hasPendingActionBlock && (
                          <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-teal-200/80 bg-teal-50/70 px-3 py-2 text-[11px] font-medium text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/12 dark:text-teal-300">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>正在生成并校验可执行账本方案...</span>
                          </div>
                        )}

                        {extracted.parseWarning && !msg.streaming && (
                          <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                            {extracted.parseWarning}
                          </div>
                        )}

                        {/* Interactive Live Dry-Run & 1-Click Apply Card */}
                        {extracted.actionBundle && !msg.streaming && (
                          <AiActionPreviewCard
                            bundle={extracted.actionBundle}
                            existingLedger={
                              activeMode === 'builder'
                                ? (builderDraftChain.baseByMsgId.get(msg.id) ?? null)
                                : existingLedger
                            }
                            isBuilderMode={activeMode === 'builder'}
                            applied={appliedMsgIds.has(msg.id)}
                            onApply={(preview) => {
                              onApplyPreview(preview);
                              setAppliedMsgIds((prev) => new Set(prev).add(msg.id));
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Bottom Composer */}
            <div className="shrink-0 border-t border-zinc-100 bg-white/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/90">
              <div className="flex items-end gap-2">
                {activeMsgs.length > 0 && !isStreaming && (
                  <button
                    type="button"
                    title="清空当前对话"
                    onClick={() => setActiveMsgs([])}
                    className="btn-icon mb-1 shrink-0 rounded-xl p-2 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <textarea
                  rows={1}
                  disabled={!configured}
                  value={draftInput}
                  onChange={(e) => setDraftInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder={
                    configured
                      ? activeMode === 'advisor'
                        ? tr('追问诊断，或直接说「把房租改成 2800，再加一笔月定投 1500」...')
                        : tr('告诉我你的手头现金、月薪、房租或分期，随时开始建账...')
                      : tr('请先在上方「本机模型配置」填写你自己的 API Key')
                  }
                  className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-base sm:text-xs focus:border-teal-500 focus:bg-white focus:outline-none disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:bg-zinc-950"
                />
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="btn-press inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>停止</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!configured || !draftInput.trim()}
                    onClick={() => void sendMessage()}
                    className="btn-press inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-950"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>发送</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
