import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Flame,
  Globe,
  HardDrive,
  History,
  Link2,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { FullRunResponse, Ledger, LifeTemplateMeta, RunRecord } from '@yuliu/shared';
import {
  buildReadOnlyShareUrl,
  buildShareUrl,
  decodeShareCode,
  downloadMonthlyCsv,
  exportCompressedFile,
  importCompressedFile,
  triggerBlobDownload,
  type ShareableLedgerBundle,
} from '../../lib/compress.js';
import { fmtDateTime, fmtMoney } from '../../lib/format.js';
import type { StoredLedgerData } from '../../lib/localStore.js';
import {
  usePreferences,
  type CurrencyCode,
  type LangMode,
  type ThemeMode,
} from '../../lib/preferences.js';
import { Select } from '../common/Select.js';
import { LedgerCompareModal } from '../modals/LedgerCompareModal.js';
import { TemplatePickerModal } from '../modals/TemplatePickerModal.js';

interface PersonalViewProps {
  ledgers: Ledger[];
  allLedgerData?: StoredLedgerData[];
  activeLedger: Ledger;
  runData: FullRunResponse;
  runs: RunRecord[];
  bundle: ShareableLedgerBundle | null;
  backupStatus?: { needsBackup: boolean; overdue: boolean; lastBackupAt: string | null };
  onMarkBackedUp?: () => void;
  onPreviewBundle?: (bundle: ShareableLedgerBundle) => void;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onExportReadOnlyHtml?: () => void;
  onSwitchLedger: (id: string) => void;
  onCreateLedger: (input: {
    name: string;
    startDate: string;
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
  onRollbackRun: (runId: string) => void;
  onClearAllData: () => void;
}

export function PersonalView({
  ledgers,
  allLedgerData,
  activeLedger,
  runData,
  runs,
  bundle,
  backupStatus,
  onMarkBackedUp,
  onPreviewBundle,
  onExportExcel,
  onExportPdf,
  onExportReadOnlyHtml,
  onSwitchLedger,
  onCreateLedger,
  onRenameLedger,
  onDeleteLedger,
  onLoadDemo,
  onLoadTemplate,
  onImportBundle,
  onRollbackRun,
  onClearAllData,
}: PersonalViewProps) {
  const { prefs, updatePrefs, t } = usePreferences();

  // Share & Export live state
  const [shareUrl, setShareUrl] = useState('');
  const [readOnlyUrl, setReadOnlyUrl] = useState('');
  const [shareCode, setShareCode] = useState('');
  const [fileStats, setFileStats] = useState<{ raw: number; compressed: number } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'url' | 'ro' | 'code' | null>(null);

  // Import state
  const [pasteText, setPasteText] = useState('');
  const [previewBundle, setPreviewBundle] = useState<ShareableLedgerBundle | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New ledger quick-create inline state
  const [creatingLedger, setCreatingLedger] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCash, setNewCash] = useState('');
  const [newHorizon, setNewHorizon] = useState('24');
  const [editingLedgerId, setEditingLedgerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [showAllLedgers, setShowAllLedgers] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  useEffect(() => {
    if (!bundle) return;
    let cancelled = false;
    void buildShareUrl(bundle)
      .then((res) => {
        if (!cancelled) {
          setShareUrl(res.url);
          setShareCode(res.code);
        }
      })
      .catch(() => {});
    void buildReadOnlyShareUrl(bundle)
      .then((res) => {
        if (!cancelled) setReadOnlyUrl(res.url);
      })
      .catch(() => {});
    void exportCompressedFile(bundle)
      .then((res) => {
        if (!cancelled) {
          setFileStats({ raw: res.rawBytes, compressed: res.compressedBytes });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [bundle]);

  const storageKB = useMemo(() => {
    try {
      const raw = localStorage.getItem('yuliu_local_ledgers_v2') ?? '';
      return (new Blob([raw]).size / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }, [ledgers, runs]);

  const copyText = async (text: string, key: 'url' | 'ro' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onMarkBackedUp?.();
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadCompressed = async () => {
    if (!bundle) return;
    const res = await exportCompressedFile(bundle);
    triggerBlobDownload(res.blob, res.filename);
    onMarkBackedUp?.();
  };

  const handleParseText = async (text: string) => {
    setPasteText(text);
    setParseError(null);
    if (!text.trim()) {
      setPreviewBundle(null);
      return;
    }
    try {
      const parsed = await decodeShareCode(text);
      setPreviewBundle(parsed);
    } catch (err) {
      setPreviewBundle(null);
      setParseError((err as Error).message || '解析失败');
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);
    try {
      const parsed = await importCompressedFile(file);
      setPreviewBundle(parsed);
    } catch (err) {
      setPreviewBundle(null);
      setParseError((err as Error).message || '文件无法读取，请确认是 .yuliu 或 JSON 数据包');
    }
  };

  const orderedLedgers = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    const filtered = q
      ? ledgers.filter((l) => l.name.toLowerCase().includes(q))
      : ledgers;
    // Pin active ledger first so user always sees the current one even when collapsed
    return [...filtered].sort((a, b) =>
      a.id === activeLedger.id ? -1 : b.id === activeLedger.id ? 1 : 0,
    );
  }, [ledgers, activeLedger.id, ledgerSearch]);

  const visibleLedgers =
    showAllLedgers || ledgerSearch.trim() !== ''
      ? orderedLedgers
      : orderedLedgers.slice(0, 4);

  const themes: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
    { id: 'light', label: t('themeLight'), icon: Sun },
    { id: 'dark', label: t('themeDark'), icon: Moon },
    { id: 'system', label: t('themeSystem'), icon: Monitor },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12 text-sm sm:text-xs">
      {/* ==================== Left Column (7 cols): Ledgers + Share/Backup ==================== */}
      <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-7">
        {/* 1. Ledgers Management */}
        <section className="surface-card min-w-0 overflow-hidden rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-zinc-500" />
              <h2 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
                我的账本
              </h2>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 sm:text-[11px] dark:bg-zinc-800 dark:text-zinc-400">
                {`${ledgers.length} 个`}
              </span>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              {allLedgerData && allLedgerData.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setShowCompare(true)}
                  className="btn-press inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 sm:min-h-0 sm:rounded-lg dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">对比账本</span>
                </button>
              )}
              {onLoadTemplate && (
                <button
                  type="button"
                  onClick={() => setShowTemplates(true)}
                  className="btn-press inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-100 sm:min-h-0 sm:rounded-lg dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">人生模板</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLoadDemo}
                className="btn-press inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-200/80 sm:min-h-0 sm:rounded-lg dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span className="truncate">载入示例</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatingLedger((v) => !v)}
                className={`btn-press inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 sm:min-h-0 sm:rounded-lg dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white ${
                  !(allLedgerData && allLedgerData.length >= 2) ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">新建账本</span>
              </button>
            </div>
          </div>

          {creatingLedger && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newName.trim()) return;
                onCreateLedger({
                  name: newName.trim(),
                  startDate: activeLedger.startDate,
                  startingCash: newCash.trim() || '0',
                  paydayDay: activeLedger.paydayDay,
                  horizonMonths: Math.max(6, Math.min(360, Number(newHorizon) || 24)),
                });
                setNewName('');
                setNewCash('');
                setNewHorizon('24');
                setCreatingLedger(false);
              }}
              className="animate-field-swap flex flex-col gap-2.5 rounded-xl bg-zinc-50 p-3.5 sm:flex-row sm:items-end dark:bg-zinc-900/70"
            >
              <label className="flex-1">
                <span className="text-xs text-zinc-500 sm:text-[11px]">账本名称</span>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="如：2027 家庭规划"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
              <label className="sm:w-28">
                <span className="text-xs text-zinc-500 sm:text-[11px]">起算现金</span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={newCash}
                  onChange={(e) => setNewCash(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
              <label className="sm:w-24">
                <span className="text-xs text-zinc-500 sm:text-[11px]">推演月数</span>
                <input
                  type="number"
                  min={6}
                  max={360}
                  value={newHorizon}
                  onChange={(e) => setNewHorizon(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white sm:min-h-0 sm:rounded-lg sm:py-1.5 sm:text-xs dark:bg-zinc-100 dark:text-zinc-900"
              >
                创建
              </button>
            </form>
          )}

          {ledgers.length >= 5 && (
            <input
              type="text"
              value={ledgerSearch}
              onChange={(e) => setLedgerSearch(e.target.value)}
              placeholder="搜索账本名称..."
              className="w-full rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs focus:border-zinc-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/60"
            />
          )}

          <div
            className={`divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200/70 dark:divide-zinc-800 dark:border-zinc-800 ${
              showAllLedgers && orderedLedgers.length > 5 ? 'max-h-[380px] overflow-y-auto' : ''
            }`}
          >
            {visibleLedgers.map((l) => {
              const isCurrent = l.id === activeLedger.id;
              const isEditing = editingLedgerId === l.id;
              return (
                <div
                  key={l.id}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 ${
                    isCurrent ? 'bg-zinc-50/90 dark:bg-zinc-900/70' : 'bg-transparent'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onRenameLedger(l.id, editingName);
                          setEditingLedgerId(null);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={() => {
                            if (editingName.trim()) onRenameLedger(l.id, editingName);
                            setEditingLedgerId(null);
                          }}
                          className="w-full max-w-[220px] rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-sm font-semibold sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSwitchLedger(l.id)}
                        className="block w-full text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-zinc-900 sm:text-xs dark:text-zinc-100">
                            {l.name}
                          </span>
                          {isCurrent && (
                            <span className="shrink-0 rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
                              使用中
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-zinc-400 tabular-nums">
                          {`起算 ${l.startDate} · 现金 ${fmtMoney(l.startingCash)} · 推演 ${l.horizonMonths} 月`}
                        </div>
                      </button>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-1">
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => onSwitchLedger(l.id)}
                        className="min-h-[30px] whitespace-nowrap rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200 sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-xs dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        切换
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLedgerId(l.id);
                        setEditingName(l.name);
                      }}
                      className="min-h-[30px] whitespace-nowrap rounded-lg px-2 py-1 text-[11px] text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-700 sm:min-h-0 sm:px-2.5 sm:py-1.5 sm:text-xs dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      改名
                    </button>
                    {ledgers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteLedger(l.id)}
                        className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 sm:min-h-0 sm:min-w-0 sm:p-1.5 dark:hover:bg-rose-950/40"
                        title="删除账本"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {orderedLedgers.length > 4 && ledgerSearch.trim() === '' && (
            <button
              type="button"
              onClick={() => setShowAllLedgers((v) => !v)}
              className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {showAllLedgers ? '收起列表' : `展开全部 ${orderedLedgers.length} 个账本`}
            </button>
          )}
        </section>

        {/* 2. Share, Compressed Export & Import */}
        <section className="surface-card min-w-0 overflow-hidden rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
                数据分享、导出与导入
              </h2>
            </div>
            {shareCode && (
              <span className="text-xs text-zinc-400 sm:text-[11px] tabular-nums">
                {`压缩后 ${(shareCode.length / 1024).toFixed(1)} KB`}
              </span>
            )}
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            账本默认存在你的设备本地。生成压缩分享链接或数据包后，可发送给专业分析师查看或在另一台设备无损导入。
          </p>

          {shareCode && (
            <div className="w-full max-w-full overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50 px-3 py-2.5 font-mono text-xs text-zinc-500 select-all sm:py-2 sm:text-[11px] dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
              <div className="truncate">{shareCode}</div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              disabled={!shareUrl}
              onClick={() => void copyText(shareUrl, 'url')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-40 sm:min-h-0 sm:py-2 sm:text-xs dark:bg-zinc-100 dark:text-zinc-900"
            >
              {copiedKey === 'url' ? (
                <>
                  <Check className="h-4 w-4" /> 已复制分享链接
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4" /> 复制分享链接
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!readOnlyUrl}
              onClick={() => void copyText(readOnlyUrl, 'ro')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-700 active:scale-[0.98] disabled:opacity-40 sm:min-h-0 sm:py-2 sm:text-xs"
            >
              {copiedKey === 'ro' ? (
                <>
                  <Check className="h-4 w-4" /> 已复制只读链接
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" /> 复制只读链接
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!shareCode}
              onClick={() => void copyText(shareCode, 'code')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-800 ring-1 ring-zinc-200 transition hover:bg-zinc-50 active:scale-[0.98] disabled:opacity-40 sm:min-h-0 sm:py-2 sm:text-xs dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-700"
            >
              {copiedKey === 'code' ? (
                <>
                  <Check className="h-4 w-4 text-teal-600" /> 已复制压缩分享码
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> 复制压缩分享码
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {onExportExcel && (
              <button
                type="button"
                onClick={onExportExcel}
                className="flex min-h-[52px] items-center gap-2.5 rounded-xl border border-zinc-200/90 px-4 py-2.5 text-left transition hover:bg-zinc-50 sm:min-h-0 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">全细节 Excel (.xlsx)</div>
                  <div className="text-[11px] text-zinc-400">6 张工作表：概览/条目/月度/流水/分支/定投</div>
                </div>
              </button>
            )}

            {onExportPdf && (
              <button
                type="button"
                onClick={onExportPdf}
                className="flex min-h-[52px] items-center gap-2.5 rounded-xl border border-zinc-200/90 px-4 py-2.5 text-left transition hover:bg-zinc-50 sm:min-h-0 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <FileText className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">一键导出 PDF 报告</div>
                  <div className="text-[11px] text-zinc-400">A4 排版，含走势图与全部明细</div>
                </div>
              </button>
            )}

            {onExportReadOnlyHtml && (
              <button
                type="button"
                onClick={onExportReadOnlyHtml}
                className="flex min-h-[52px] items-center gap-2.5 rounded-xl border border-zinc-200/90 px-4 py-2.5 text-left transition hover:bg-zinc-50 sm:min-h-0 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <FileCode2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">导出只读网页 (.html)</div>
                  <div className="text-[11px] text-zinc-400">零编辑控件，离线双击直接展示</div>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadCompressed()}
              className="flex min-h-[52px] items-center justify-between rounded-xl border border-zinc-200/90 px-4 py-2.5 text-left transition hover:bg-zinc-50 sm:min-h-0 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <div className="flex items-center gap-2.5">
                <Download className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">导出压缩包 (.yuliu)</div>
                  <div className="text-[11px] text-zinc-400">Gzip 压缩，随时无损还原</div>
                </div>
              </div>
              {fileStats && (
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {(fileStats.compressed / 1024).toFixed(1)} KB
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadMonthlyCsv(activeLedger, runData)}
              className="flex min-h-[52px] items-center gap-2.5 rounded-xl border border-zinc-200/90 px-4 py-2.5 text-left transition hover:bg-zinc-50 sm:col-span-2 sm:min-h-0 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-zinc-500" />
              <div>
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">导出轻量月度表 (.csv)</div>
                <div className="text-[11px] text-zinc-400">单表纯文本 CSV，任意表格软件打开</div>
              </div>
            </button>
          </div>

          {/* Inline Import Dropzone + Paste */}
          <div className="space-y-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              导入账本数据包或分享码
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-3 py-3 text-xs font-medium text-zinc-600 transition hover:border-zinc-400 hover:bg-zinc-100/60 dark:border-zinc-700 dark:bg-zinc-900/50 dark:text-zinc-300"
              >
                <Upload className="h-4 w-4 text-zinc-400" />
                <span>选择 .yuliu / JSON 文件</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".yuliu,.json,.txt"
                  className="hidden"
                  onChange={(e) => void handleFileChange(e.target.files?.[0])}
                />
              </button>
              <input
                type="text"
                placeholder="或粘贴 YL1:... 分享码 / 链接"
                value={pasteText}
                onChange={(e) => void handleParseText(e.target.value)}
                className="min-h-[46px] rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-sm sm:min-h-0 sm:text-xs focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>

            {parseError && (
              <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {parseError}
              </div>
            )}

            {previewBundle && (
              <div className="animate-field-swap flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 dark:border-teal-800 dark:bg-teal-950/30">
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {previewBundle.ledger.name}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                    起算 {previewBundle.ledger.startDate} · {previewBundle.entries.length} 条记录
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onPreviewBundle && (
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewBundle(previewBundle);
                        setPreviewBundle(null);
                        setPasteText('');
                      }}
                      className="btn-press inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
                    >
                      <Eye className="h-3.5 w-3.5" /> 只读预览
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onImportBundle(previewBundle, 'replace');
                      setPreviewBundle(null);
                      setPasteText('');
                    }}
                    className="btn-press rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700"
                  >
                    覆盖当前
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onImportBundle(previewBundle, 'new');
                      setPreviewBundle(null);
                      setPasteText('');
                    }}
                    className="btn-press rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    作为新账本导入
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ==================== Right Column (5 cols): Appearance + Preferences + History ==================== */}
      <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-5">
        {/* 3. Appearance & Language & Currency Preferences */}
        <section className="surface-card min-w-0 overflow-hidden rounded-2xl p-4 sm:p-5 space-y-5">
          <h2 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
            外观与偏好设置
          </h2>

          {/* Theme */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">外观主题</div>
            <div className="grid grid-cols-3 gap-2.5">
              {themes.map((item) => {
                const Icon = item.icon;
                const active = prefs.theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updatePrefs({ theme: item.id })}
                    className={`btn-press flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200/80 bg-zinc-50/70 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language & Currency */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <Globe className="h-3.5 w-3.5" />
                <span>界面语言</span>
              </div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={prefs.lang}
                onChange={(v) => updatePrefs({ lang: v as LangMode })}
                options={[
                  { value: 'zh-CN', label: '简体中文' },
                  { value: 'zh-TW', label: '繁體中文' },
                  { value: 'en-US', label: 'English' },
                  { value: 'ja-JP', label: '日本語' },
                  { value: 'ko-KR', label: '한국어' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">货币单位</div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={prefs.currency}
                onChange={(v) => updatePrefs({ currency: v as CurrencyCode })}
                options={[
                  { value: 'CNY', label: 'CNY (¥)' },
                  { value: 'TWD', label: 'TWD (NT$)' },
                  { value: 'USD', label: 'USD ($)' },
                  { value: 'HKD', label: 'HKD (HK$)' },
                  { value: 'EUR', label: 'EUR (€)' },
                  { value: 'JPY', label: 'JPY (¥)' },
                  { value: 'KRW', label: 'KRW (₩)' },
                ]}
              />
            </div>
          </div>

          {/* Display toggles */}
          <div className="space-y-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <label className="flex min-h-[36px] cursor-pointer items-center justify-between">
              <span className="text-zinc-700 dark:text-zinc-300">金额小数位柔化显示</span>
              <input
                type="checkbox"
                checked={prefs.dimCents}
                onChange={(e) => updatePrefs({ dimCents: e.target.checked })}
                className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
              />
            </label>
            <label className="flex min-h-[36px] cursor-pointer items-center justify-between">
              <span className="text-zinc-700 dark:text-zinc-300">数值变动平滑过渡动画</span>
              <input
                type="checkbox"
                checked={prefs.animateNumbers}
                onChange={(e) => updatePrefs({ animateNumbers: e.target.checked })}
                className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
              />
            </label>
            <div className="flex min-h-[38px] items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                <span>长周期通胀折现（今日购买力）</span>
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={15}
                    value={prefs.inflationRatePct}
                    onChange={(e) => updatePrefs({ inflationRatePct: e.target.value || '2.5' })}
                    className="w-11 bg-transparent text-right font-semibold tabular-nums focus:outline-none"
                  />
                  <span className="ml-0.5 text-[11px] text-zinc-400">%/年</span>
                </label>
                <input
                  type="checkbox"
                  checked={prefs.inflationEnabled}
                  onChange={(e) => updatePrefs({ inflationEnabled: e.target.checked })}
                  className="h-4 w-4 accent-amber-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Recent History Snapshots & Local Storage */}
        <section className="surface-card min-w-0 overflow-hidden rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-zinc-500" />
              <h2 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
                最近修改记录
              </h2>
            </div>
            <span className="text-xs text-zinc-400 sm:text-[11px] tabular-nums">
              {`保留最近 ${runs.length} 次`}
            </span>
          </div>

          {runs.length === 0 ? (
            <div className="py-4 text-center text-xs text-zinc-400">暂无修改记录</div>
          ) : (
            <div className="max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
              {runs.slice(0, 8).map((r, idx) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-900/70"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {r.triggerNote || '更新数据'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                      {`${fmtDateTime(r.createdAt)} · 最低可花 ${fmtMoney(r.summary.globalMinAvailableBuffer)}`}
                    </div>
                  </div>
                  {idx === 0 ? (
                    <span className="shrink-0 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                      当前
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRollbackRun(r.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700"
                    >
                      <RotateCcw className="h-3 w-3" /> 恢复
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Local Storage & Backup Reminder Box */}
          <div className="rounded-xl bg-zinc-50 p-3.5 space-y-2.5 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                <HardDrive className="h-3.5 w-3.5 text-zinc-400" />
                <span>本机浏览器存储</span>
              </span>
              <span className="text-xs text-zinc-400 tabular-nums">
                {`${ledgers.length} 个账本 · ${storageKB} KB`}
              </span>
            </div>

            {backupStatus && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[11px] ${
                  backupStatus.needsBackup
                    ? 'bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'bg-white text-zinc-500 dark:bg-zinc-950/60 dark:text-zinc-400'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {backupStatus.needsBackup && <ShieldAlert className="h-3.5 w-3.5 shrink-0" />}
                  <span>
                    {backupStatus.lastBackupAt
                      ? `上次备份：${fmtDateTime(backupStatus.lastBackupAt)}`
                      : '尚未导出本地备份，建议定期保存 .yuliu 防止清缓存丢失'}
                  </span>
                </span>
                {backupStatus.needsBackup && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadCompressed()}
                    className="btn-press rounded-md bg-amber-600 px-2 py-0.5 font-semibold text-white hover:bg-amber-700"
                  >
                    立即备份
                  </button>
                )}
              </div>
            )}

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 sm:min-h-0 dark:border-rose-900/60 dark:bg-zinc-950 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>清空本机全部账本数据</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="flex-1 rounded-lg bg-zinc-200/80 py-2 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={onClearAllData}
                  className="flex-1 rounded-lg bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  确认清空
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {showCompare && allLedgerData && allLedgerData.length >= 2 && (
        <LedgerCompareModal
          allLedgerData={allLedgerData}
          initialLeftId={activeLedger.id}
          onClose={() => setShowCompare(false)}
        />
      )}

      {showTemplates && onLoadTemplate && (
        <TemplatePickerModal
          onSelectTemplate={onLoadTemplate}
          onClose={() => setShowTemplates(false)}
        />
      )}
    </div>
  );
}
