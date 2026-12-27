import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Link2,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import type { FullRunResponse, Ledger } from '@yuliu/shared';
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
import { fmtMoney } from '../../lib/format.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';

interface ShareImportModalProps {
  initialTab?: 'share' | 'import';
  bundle: ShareableLedgerBundle | null;
  ledger: Ledger | null;
  runData: FullRunResponse | null;
  scenarioName?: string;
  incomingBundle?: ShareableLedgerBundle | null;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onExportReadOnlyHtml?: () => void;
  onImport: (bundle: ShareableLedgerBundle, mode: 'new' | 'replace') => void;
  onPreview?: (bundle: ShareableLedgerBundle) => void;
  onClose: () => void;
}

export function ShareImportModal({
  initialTab = 'share',
  bundle,
  ledger,
  runData,
  scenarioName,
  incomingBundle = null,
  onExportExcel,
  onExportPdf,
  onExportReadOnlyHtml,
  onImport,
  onPreview,
  onClose,
}: ShareImportModalProps) {
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const [tab, setTab] = useState<'share' | 'import'>(
    incomingBundle ? 'import' : bundle ? initialTab : 'import',
  );
  const [shareUrl, setShareUrl] = useState('');
  const [readOnlyUrl, setReadOnlyUrl] = useState('');
  const [shareCode, setShareCode] = useState('');
  const [copiedKey, setCopiedKey] = useState<'url' | 'ro' | 'code' | null>(null);
  const [fileStats, setFileStats] = useState<{ raw: number; compressed: number } | null>(null);

  const [pasteText, setPasteText] = useState('');
  const [previewBundle, setPreviewBundle] = useState<ShareableLedgerBundle | null>(incomingBundle);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const copyText = async (text: string, key: 'url' | 'ro' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback
    }
  };

  const handleDownloadCompressed = async () => {
    if (!bundle) return;
    const res = await exportCompressedFile(bundle);
    triggerBlobDownload(res.blob, res.filename);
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

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-lg sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/90">
              {bundle && (
                <button
                  type="button"
                  onClick={() => setTab('share')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition ${
                    tab === 'share'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>分享与导出</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab('import')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition ${
                  tab === 'import'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>导入数据</span>
              </button>
            </div>

            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === 'share' && bundle && (
            <>
              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    一键分享给分析师或另一台设备
                  </span>
                  {shareCode && (
                    <span className="text-[11px] text-zinc-400 tabular-nums">
                      {`已压缩 ${(shareCode.length / 1024).toFixed(1)} KB`}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  全部条目、概率设置与假设情景已压缩编码，对方打开链接或粘贴分享码即可完整还原。
                </p>

                {shareCode && (
                  <div className="mt-2.5 truncate rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 font-mono text-[10px] text-zinc-500 select-all dark:border-zinc-700/80 dark:bg-zinc-950/70 dark:text-zinc-400">
                    {shareCode}
                  </div>
                )}

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={!shareUrl}
                    onClick={() => void copyText(shareUrl, 'url')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                  >
                    {copiedKey === 'url' ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> 已复制分享链接
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" /> 复制分享链接
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!readOnlyUrl}
                    onClick={() => void copyText(readOnlyUrl, 'ro')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-teal-700 active:scale-[0.98]"
                  >
                    {copiedKey === 'ro' ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> 已复制只读链接
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> 复制只读链接
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!shareCode}
                    onClick={() => void copyText(shareCode, 'code')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-medium text-zinc-800 ring-1 ring-zinc-200 transition hover:bg-zinc-50 active:scale-[0.98] dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-700"
                  >
                    {copiedKey === 'code' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-teal-600" /> 已复制口令
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> 复制压缩分享码
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {onExportExcel && (
                  <button
                    type="button"
                    onClick={onExportExcel}
                    className="flex flex-col items-start gap-1 rounded-xl border border-zinc-200/90 p-3 text-left transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <div className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">
                      全细节 Excel (.xlsx)
                    </div>
                    <div className="text-[11px] text-zinc-400">6张表：概览/条目/月度/流水/分支/定投</div>
                  </button>
                )}

                {onExportPdf && (
                  <button
                    type="button"
                    onClick={onExportPdf}
                    className="flex flex-col items-start gap-1 rounded-xl border border-zinc-200/90 p-3 text-left transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <FileText className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    <div className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">
                      一键导出 PDF 报告
                    </div>
                    <div className="text-[11px] text-zinc-400">含走势图、抉择分支与全部明细</div>
                  </button>
                )}

                {onExportReadOnlyHtml && (
                  <button
                    type="button"
                    onClick={onExportReadOnlyHtml}
                    className="flex flex-col items-start gap-1 rounded-xl border border-zinc-200/90 p-3 text-left transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <FileCode2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <div className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">
                      导出只读网页 (.html)
                    </div>
                    <div className="text-[11px] text-zinc-400">纯展示无编辑，发给任何人双击离线看</div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleDownloadCompressed()}
                  className="flex flex-col items-start gap-1 rounded-xl border border-zinc-200/90 p-3 text-left transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  <div className="flex w-full items-center justify-between">
                    <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    {fileStats && (
                      <span className="text-[10px] text-zinc-400 tabular-nums">
                        {(fileStats.compressed / 1024).toFixed(1)} KB
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">
                    导出压缩数据包 (.yuliu)
                  </div>
                  <div className="text-[11px] text-zinc-400">随时可无损导入还原</div>
                </button>
              </div>
              {ledger && runData && !onExportExcel && (
                <button
                  type="button"
                  onClick={() => downloadMonthlyCsv(ledger, runData, scenarioName)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200/90 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300"
                >
                  <FileSpreadsheet className="h-4 w-4" /> 导出月度明细表 (.csv)
                </button>
              )}
            </>
          )}

          {tab === 'import' && (
            <div className="space-y-3.5">
              {!incomingBundle && (
                <>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-4 py-6 text-center transition hover:border-zinc-400 hover:bg-zinc-100/60 dark:border-zinc-700 dark:bg-zinc-900/50 dark:hover:border-zinc-600"
                  >
                    <Upload className="h-5 w-5 text-zinc-400" />
                    <div className="mt-2 font-medium text-zinc-800 dark:text-zinc-200">
                      点击选择 `.yuliu` 压缩包或 JSON 文件
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".yuliu,.json,.txt"
                      className="hidden"
                      onChange={(e) => void handleFileChange(e.target.files?.[0])}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] text-zinc-500">或粘贴分享链接 / 分享码</div>
                    <textarea
                      rows={3}
                      placeholder="粘贴 YL1:... 或完整分享链接"
                      value={pasteText}
                      onChange={(e) => void handleParseText(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-[11px] text-zinc-800 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    />
                  </div>
                </>
              )}

              {parseError && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {parseError}
                </div>
              )}

              {previewBundle && (
                <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-3.5 dark:border-teal-800/60 dark:bg-teal-950/30">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {previewBundle.ledger.name}
                    </span>
                    <span className="text-[11px] text-teal-700 dark:text-teal-400">解析成功</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-zinc-600 dark:text-zinc-300 tabular-nums">
                    <span>{`起算 ${previewBundle.ledger.startDate}`}</span>
                    <span>{`现金 ${fmtMoney(previewBundle.ledger.startingCash)}`}</span>
                    <span>{`${previewBundle.entries.length} 条记录`}</span>
                    <span>{`${previewBundle.scenarios.length} 个情景`}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    {onPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          onPreview(previewBundle);
                          onClose();
                        }}
                        className="btn-press rounded-lg bg-teal-600 px-3 py-1.5 font-medium text-white hover:bg-teal-700"
                      >
                        先只读预览
                      </button>
                    )}
                    {bundle && (
                      <button
                        type="button"
                        onClick={() => {
                          onImport(previewBundle, 'replace');
                          onClose();
                        }}
                        className="btn-press rounded-lg bg-white px-3 py-1.5 font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700"
                      >
                        覆盖当前账本
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onImport(previewBundle, 'new');
                        onClose();
                      }}
                      className="btn-press rounded-lg bg-zinc-900 px-3.5 py-1.5 font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      作为新账本导入
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
