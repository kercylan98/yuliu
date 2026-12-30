import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { D, type ChangeSummary, type IdentityCheckReport } from '@yuliu/shared';
import { fmtDelta, fmtMoney } from '../../lib/format.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';

function cleanMetricLabel(raw: string): string {
  return raw
    .replace(/全程最低可动用缓冲（斩杀线）|全程最低可用缓冲（斩杀线）/g, '最低可花余额')
    .replace(/全程最低可动用缓冲|全程最低可用缓冲/g, '最低可花余额')
    .replace(/全程最低余额/g, '最低账面余额')
    .replace(/1\/5 账单还清后余额/g, '首薪账单后余额')
    .replace(/前 12 月稳态月结余/g, '稳态月结余')
    .replace(/过渡期期末 \/ 第 1 月期初/g, '过渡期末余额');
}

export function AssumedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="待确认"
      className="inline-flex items-center justify-center rounded border border-dashed border-amber-500/70 bg-amber-50/80 px-1 py-0.5 text-[10px] leading-none font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
    >
      {compact ? '?' : '待确认'}
    </span>
  );
}

export function IdentityPill({
  report,
  onClick,
  alwaysShowLabel = false,
}: {
  report: IdentityCheckReport;
  onClick?: () => void;
  alwaysShowLabel?: boolean;
}) {
  if (report.passed) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-teal-700 transition hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-500/15"
        title="各期收支已核平"
      >
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
          <Check className="h-2.5 w-2.5 stroke-[2.5]" />
        </span>
        <span
          className={`${
            alwaysShowLabel ? 'inline' : 'hidden lg:inline'
          } text-xs font-medium sm:text-[11px]`}
        >
          已核平
        </span>
      </button>
    );
  }
  const firstFail = report.failedPeriods[0];
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/30"
      title={firstFail?.errorMessage}
    >
      <AlertTriangle className="h-3.5 w-3.5" />
      <span>{firstFail ? `${firstFail.monthKey} 账目异常` : '账目异常'}</span>
    </button>
  );
}

function ChangeDiffModal({
  changeSummary,
  triggerNote,
  onRollback,
  onClose,
}: {
  changeSummary: ChangeSummary;
  triggerNote?: string;
  onRollback?: (prevRunId: string) => void;
  onClose: () => void;
}) {
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose, { allowDesktopBackdropClose: true });

  // Prioritize key headline cards (lowest spendable + final balance if present)
  const priorityKeys = ['globalMinAvailableBuffer', 'finalBalance', 'globalMinBalance', 'prePeriodEnd'];
  const sortedChanges = [...changeSummary.changedItems].sort((a, b) => {
    const ai = priorityKeys.indexOf(a.key);
    const bi = priorityKeys.indexOf(b.key);
    if (ai >= 0 && bi >= 0) return ai - bi;
    if (ai >= 0) return -1;
    if (bi >= 0) return 1;
    return 0;
  });

  const spotlight = sortedChanges.slice(0, 2);
  const restChanges = sortedChanges.slice(2);

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[86dvh] sm:max-w-[540px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          {/* Mobile drag handle */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>

          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800/90">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <h3 className="truncate text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-50">
                  {triggerNote || '改动影响明细'}
                </h3>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {`共影响 ${changeSummary.changedItems.length} 项指标${
                  changeSummary.unchangedMonthRangeLabel
                    ? ` · ${changeSummary.unchangedMonthRangeLabel}`
                    : ''
                }`}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              aria-label="关闭"
            >
              <X className="h-5 w-5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="sheet-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Spotlight KPI Cards */}
          {spotlight.length > 0 && (
            <div className={`grid gap-3 ${spotlight.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {spotlight.map((item) => {
                const isPos = D(item.delta).gt(0);
                return (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-zinc-200/75 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/75"
                  >
                    <div className="truncate text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {cleanMetricLabel(item.label)}
                    </div>
                    <div className="mt-1.5 text-lg font-bold tracking-tight text-zinc-900 tabular-nums sm:text-base dark:text-zinc-50">
                      {fmtMoney(item.after)}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums">
                      <span className="text-zinc-400 line-through decoration-zinc-300 dark:text-zinc-500 dark:decoration-zinc-700">
                        {fmtMoney(item.before)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isPos
                            ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        {fmtDelta(item.delta)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Detailed Comparison Rows */}
          {restChanges.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                其他变动指标
              </div>
              <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/75 bg-white dark:divide-zinc-800/80 dark:border-zinc-800 dark:bg-zinc-900/50">
                {restChanges.map((item) => {
                  const isPos = D(item.delta).gt(0);
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs tabular-nums"
                    >
                      <span className="min-w-0 truncate font-medium text-zinc-700 dark:text-zinc-300">
                        {cleanMetricLabel(item.label)}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="hidden text-zinc-400 sm:inline dark:text-zinc-500">
                          {fmtMoney(item.before)}
                        </span>
                        <ArrowRight className="hidden h-3 w-3 text-zinc-300 sm:inline dark:text-zinc-600" />
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {fmtMoney(item.after)}
                        </span>
                        <span
                          className={`min-w-[68px] rounded-md px-1.5 py-0.5 text-right text-[11px] font-semibold ${
                            isPos
                              ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          }`}
                        >
                          {fmtDelta(item.delta)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unchanged Items */}
          {changeSummary.unchangedItems.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                未受影响
              </div>
              <div className="flex flex-wrap gap-1.5">
                {changeSummary.unchangedItems.slice(0, 8).map((item) => (
                  <span
                    key={item.key}
                    className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 tabular-nums dark:bg-zinc-800/80 dark:text-zinc-400"
                  >
                    {cleanMetricLabel(item.label)} {fmtMoney(item.value)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800/90">
          {onRollback ? (
            <button
              type="button"
              onClick={() => {
                onRollback(changeSummary.previousRunId);
                onClose();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 sm:min-h-0 sm:rounded-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>撤销本次修改</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[96px] rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.98] sm:min-h-0 sm:rounded-lg dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChangeDiffBanner({
  changeSummary,
  triggerNote,
  actionLabel,
  onAction,
  onRollback,
  onDismiss,
}: {
  changeSummary: ChangeSummary;
  triggerNote?: string;
  actionLabel?: string;
  onAction?: () => void;
  onRollback?: (prevRunId: string) => void;
  onDismiss?: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);

  if (!changeSummary.hasChanges) return null;

  // Show the single most meaningful headline metric on mobile, up to 2 on desktop
  const primaryChange =
    changeSummary.changedItems.find((i) => i.key === 'globalMinAvailableBuffer') ??
    changeSummary.changedItems[0];
  const secondaryChange = changeSummary.changedItems.find(
    (i) => i.key !== primaryChange?.key && i.key === 'finalBalance',
  );
  const headlineChanges = [primaryChange, secondaryChange].filter(Boolean) as typeof changeSummary.changedItems;

  return (
    <>
      <div className="animate-recalc-flash surface-card rounded-2xl px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-teal-500" />
            <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
              {triggerNote || '已更新'}
            </span>

            {headlineChanges.map((item, idx) => {
              const isPos = D(item.delta).gt(0);
              return (
                <span
                  key={item.key}
                  className={`${
                    idx > 0 ? 'hidden md:inline-flex' : 'inline-flex'
                  } items-center gap-1 rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] tabular-nums dark:bg-zinc-800`}
                >
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {cleanMetricLabel(item.label).replace(/（.*?）/g, '')}
                  </span>
                  <span
                    className={`font-semibold ${
                      isPos
                        ? 'text-teal-700 dark:text-teal-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {fmtDelta(item.delta)}
                  </span>
                </span>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={onAction}
                className="inline-flex min-h-[32px] items-center gap-0.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-zinc-800 sm:min-h-0 dark:bg-zinc-100 dark:text-zinc-900"
              >
                <span>{actionLabel}</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-press inline-flex min-h-[32px] items-center gap-0.5 rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200/80 sm:min-h-0 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <span>变化明细</span>
            </button>

            {onRollback && (
              <button
                type="button"
                onClick={() => onRollback(changeSummary.previousRunId)}
                className="btn-press inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 sm:min-h-0 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                title="撤销本次修改"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">撤销</span>
              </button>
            )}

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="btn-icon inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                aria-label="关闭"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <ChangeDiffModal
          changeSummary={changeSummary}
          triggerNote={triggerNote}
          onRollback={onRollback}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}
