import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  PlusCircle,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  Wifi,
  X,
} from 'lucide-react';
import {
  D,
  buildAiCopilotSystemPrompt,
  buildLedgerAiContextSnapshot,
  extractAiActionBundleFromText,
  formatAiContextForPrompt,
  previewAiActionBundle,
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
import { usePreferences } from '../../lib/preferences.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';

interface AiCopilotModalProps {
  existingLedger?: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } | null;
  initialTab?: 'advisor' | 'builder' | 'config';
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

function renderInlineBold(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-zinc-950 dark:text-zinc-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-zinc-200/75 px-1 py-0.5 font-mono text-[11px] text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function SimpleMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <div key={i} className="pt-1 text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {renderInlineBold(trimmed.slice(4))}
            </div>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <div key={i} className="pt-1 text-[13px] font-bold text-zinc-900 dark:text-zinc-100">
              {renderInlineBold(trimmed.slice(3))}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-1.5 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
              <span className="min-w-0 flex-1">{renderInlineBold(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={i} className="flex items-start gap-1.5 pl-1">
              <span className="shrink-0 font-semibold text-teal-600 dark:text-teal-400">
                {numMatch?.[1]}
              </span>
              <span className="min-w-0 flex-1">{renderInlineBold(numMatch?.[2] ?? trimmed)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

function AiActionPreviewCard({
  bundle,
  existingLedger,
  applied,
  onApply,
}: {
  bundle: AiActionBundle;
  existingLedger: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } | null;
  applied: boolean;
  onApply: (preview: AiActionPreviewResult) => void;
}) {
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(bundle.actions.map((_, idx) => idx)),
  );

  const preview = useMemo(
    () => previewAiActionBundle(bundle, existingLedger, todayIso(), selected),
    [bundle, existingLedger, selected],
  );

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
    (preview.mode === 'create_ledger' ? preview.afterMetrics.entryCount > 0 || D(preview.nextLedger.startingCash).gte(0) : selectedValidCount > 0);

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-teal-200/85 bg-white/95 shadow-xs dark:border-teal-500/30 dark:bg-zinc-950/85">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100/80 bg-teal-50/60 px-3.5 py-2.5 dark:border-teal-500/20 dark:bg-teal-500/10">
        <div className="flex min-w-0 items-center gap-1.5">
          <Wand2 className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
          <span className="truncate text-xs font-bold text-teal-950 dark:text-teal-200">
            {preview.mode === 'create_ledger' ? 'AI 建账草稿 · 本地精准预演' : 'AI 优化方案 · 本地精准预演'}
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
            {preview.mode === 'create_ledger' ? '起算现金 / 周期' : '最紧日可花缓冲'}
          </div>
          <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
            {preview.mode === 'create_ledger'
              ? `${fmtMoney(preview.nextLedger.startingCash)} · ${preview.nextLedger.horizonMonths}月`
              : fmtMoney(preview.afterMetrics.minAvailable)}
          </div>
          {preview.deltas && (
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
            {preview.mode === 'create_ledger' ? '预估最低可花' : '期末总净资产'}
          </div>
          <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
            {preview.mode === 'create_ledger'
              ? fmtMoney(preview.afterMetrics.minAvailable)
              : fmtMoney(preview.afterMetrics.finalNetWorth)}
          </div>
          {preview.deltas && (
            <div
              className={`mt-0.5 text-[10px] font-semibold ${
                D(preview.deltas.finalNetWorthDelta).gte(0)
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {fmtDelta(preview.deltas.finalNetWorthDelta)}
            </div>
          )}
        </div>

        <div className="col-span-2 rounded-xl bg-zinc-50 px-2.5 py-2 sm:col-span-1 dark:bg-zinc-900/70">
          <div className="text-[10px] text-zinc-400">
            {preview.mode === 'create_ledger' ? '期末总净资产' : '资金链状态'}
          </div>
          <div
            className={`mt-0.5 font-bold ${
              preview.afterMetrics.firstNegativeDate
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {preview.mode === 'create_ledger'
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
            onClick={() => onApply(preview)}
            className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-teal-700 disabled:opacity-45"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>
              {preview.mode === 'create_ledger'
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
  onApplyPreview,
  onConfigChanged,
  onClose,
}: AiCopilotModalProps) {
  const { prefs, tr } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const [config, setConfig] = useState<LocalAiConfig>(() => loadLocalAiConfig());
  const configured = isLocalAiConfigured(config);

  const defaultTab: CopilotTab =
    initialTab ?? (!configured ? 'config' : existingLedger ? 'advisor' : 'builder');
  const [tab, setTab] = useState<CopilotTab>(
    defaultTab === 'advisor' && !existingLedger ? 'builder' : defaultTab,
  );

  // Config UI state
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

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

  // Ground-truth decimal.js snapshot for advisor mode
  const contextSnapshot = useMemo(() => {
    if (!existingLedger) return null;
    return buildLedgerAiContextSnapshot(
      existingLedger.ledger,
      existingLedger.prePeriod,
      existingLedger.entries,
      { maskSensitiveNotes: config.maskSensitiveNotes },
    );
  }, [existingLedger, config.maskSensitiveNotes]);

  const contextPromptText = useMemo(
    () => (contextSnapshot ? formatAiContextForPrompt(contextSnapshot) : ''),
    [contextSnapshot],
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

    const systemPrompt = buildAiCopilotSystemPrompt({
      mode: activeMode,
      lang: prefs.lang,
      todayIso: todayIso(),
      snapshot: activeMode === 'advisor' ? contextSnapshot : null,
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
          <form
            onSubmit={handleSaveConfig}
            className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs"
          >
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
        )}

        {/* ==================== TAB: ADVISOR / BUILDER CHAT ==================== */}
        {tab !== 'config' && (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Ground-Truth Context Bar for Advisor Mode */}
            {activeMode === 'advisor' && contextSnapshot && (
              <div className="shrink-0 border-b border-zinc-100 bg-zinc-50/60 px-5 py-2 text-[11px] dark:border-zinc-800/80 dark:bg-zinc-900/40">
                <button
                  type="button"
                  onClick={() => setShowContextPreview((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left text-zinc-600 dark:text-zinc-300"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span className="truncate font-medium tabular-nums">
                      {`已同步精确算力：${contextSnapshot.entries.length} 条明细 · 最低可花 ${fmtMoney(contextSnapshot.metrics.globalMinAvailableBuffer)} · 保命月薪 ${fmtMoney(contextSnapshot.metrics.currentSurvivalFloor)}`}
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
                    {contextPromptText}
                  </pre>
                )}
              </div>
            )}

            {/* Chat Messages Scroll Area */}
            <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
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
                  <button
                    type="button"
                    onClick={() => setTab('config')}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    <span>立即配置本机模型 →</span>
                  </button>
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
                      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-zinc-200/80 bg-zinc-50/80 px-4 py-3 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200">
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
                          <SimpleMarkdown text={extracted.displayText} />
                        ) : msg.streaming ? (
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>正在结合账本精确数据推演思考...</span>
                          </span>
                        ) : null}

                        {extracted.parseWarning && !msg.streaming && (
                          <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                            {extracted.parseWarning}
                          </div>
                        )}

                        {/* Interactive Live Dry-Run & 1-Click Apply Card */}
                        {extracted.actionBundle && !msg.streaming && (
                          <AiActionPreviewCard
                            bundle={extracted.actionBundle}
                            existingLedger={activeMode === 'builder' ? null : existingLedger}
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
