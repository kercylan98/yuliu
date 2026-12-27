import { useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { type FullRunResponse, type RunRecord } from '@yuliu/shared';
import { fmtDateTime, fmtDelta, fmtMoney } from '../../lib/format.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';

export type ModalTab = 'assumptions' | 'identity' | 'runs';

interface AssumptionsAndRunsModalProps {
  initialTab: ModalTab;
  runData: FullRunResponse;
  runs: RunRecord[];
  disabled?: boolean;
  onConfirmAssumption: (targetType: 'entry' | 'pre_period', entryId?: string) => Promise<void>;
  onRollbackRun: (runId: string) => Promise<void>;
  onClose: () => void;
}

export function AssumptionsAndRunsModal({
  initialTab,
  runData,
  runs,
  disabled,
  onConfirmAssumption,
  onRollbackRun,
  onClose,
}: AssumptionsAndRunsModalProps) {
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const { assumptions } = runData.run.summary;
  const { identityCheck } = runData.run;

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
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[86dvh] sm:max-w-3xl sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900">
              {(
                [
                  { id: 'assumptions', label: `概率与待确认 (${assumptions.assumedCount})` },
                  { id: 'identity', label: '账目核对' },
                  { id: 'runs', label: `历史版本 (${runs.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    tab === t.id
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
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

        <div className="sheet-scroll flex-1 overflow-y-auto p-5 text-xs">
          {tab === 'assumptions' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-zinc-50 px-3.5 py-2.5 text-zinc-700 tabular-nums dark:bg-zinc-900/70 dark:text-zinc-300">
                <span>
                  <span>{`${assumptions.confirmedCount} 项已确定`}</span>
                  <span className="mx-1.5">·</span>
                  <strong className={assumptions.assumedCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-teal-700 dark:text-teal-400'}>
                    {`${assumptions.assumedCount} 项待确认`}
                  </strong>
                </span>
                {assumptions.assumedCount > 0 && (
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    {`潜在影响 ${fmtDelta(assumptions.totalDownsideImpact)} ~ ${fmtDelta(assumptions.totalUpsideImpact)}`}
                  </span>
                )}
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {assumptions.items.map((item) => {
                  const isAssumed = item.confirmedStatus === 'assumed' || item.missingValue;
                  return (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.name}
                          </span>
                          {isAssumed ? (
                            <span className="rounded border border-dashed border-amber-400 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                              待确认
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-teal-700 dark:text-teal-400">
                              确定
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {`${item.currentValue}${isAssumed && item.impactDescription ? ` · ${item.impactDescription}` : ''}`}
                        </div>
                      </div>

                      {isAssumed && !disabled && item.targetType !== 'ledger' && (
                        <button
                          type="button"
                          onClick={() =>
                            onConfirmAssumption(
                              item.targetType === 'pre_period' ? 'pre_period' : 'entry',
                              item.entryId,
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-100 dark:bg-teal-500/20 dark:text-teal-300"
                        >
                          <Check className="h-3 w-3" />
                          <span>设为确定</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'identity' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-zinc-50 px-3.5 py-2.5 dark:bg-zinc-900/70">
                <span className={identityCheck.passed ? 'font-semibold text-teal-700 dark:text-teal-400' : 'font-semibold text-rose-600'}>
                  {identityCheck.passed
                    ? `全部 ${identityCheck.totalPeriods} 期收支已核平`
                    : `${identityCheck.failedPeriods.length} 期存在差额`}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-zinc-200 text-[11px] font-medium text-zinc-400 dark:border-zinc-800">
                      <th className="py-2 text-left">期次</th>
                      <th className="px-2 py-2">期初</th>
                      <th className="px-2 py-2">进账</th>
                      <th className="px-2 py-2">开支</th>
                      <th className="px-2 py-2">期末</th>
                      <th className="py-2 text-center">状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {identityCheck.details.map((row) => (
                      <tr key={row.monthKey}>
                        <td className="py-1.5 text-left font-medium text-zinc-800 dark:text-zinc-200">
                          {row.label}
                        </td>
                        <td className="px-2 py-1.5 text-zinc-500 dark:text-zinc-400">
                          {fmtMoney(row.opening)}
                        </td>
                        <td className="px-2 py-1.5 text-teal-700 dark:text-teal-400">
                          {fmtMoney(row.totalInflow)}
                        </td>
                        <td className="px-2 py-1.5 text-zinc-600 dark:text-zinc-300">
                          {fmtMoney(row.totalOutflow)}
                        </td>
                        <td className="px-2 py-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                          {fmtMoney(row.closing)}
                        </td>
                        <td className="py-1.5 text-center">
                          <span
                            className={
                              row.equationPassed && row.continuityPassed
                                ? 'text-teal-700 dark:text-teal-400 font-semibold'
                                : 'text-rose-600 font-semibold'
                            }
                          >
                            {row.equationPassed && row.continuityPassed ? '✓' : '异常'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'runs' && (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {runs.map((r) => {
                const isCurrent = r.id === runData.run.id;
                return (
                  <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {r.triggerNote}
                        </span>
                        {isCurrent && (
                          <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] text-white dark:bg-zinc-100 dark:text-zinc-900">
                            当前
                          </span>
                        )}
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {fmtDateTime(r.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1 flex gap-4 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                        <span>{`最低可花 ${fmtMoney(r.summary.globalMinAvailableBuffer)}`}</span>
                        <span>{`期末 ${fmtMoney(r.summary.finalBalance)}`}</span>
                      </div>
                    </div>
                    {!isCurrent && !disabled && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onRollbackRun(r.id);
                          onClose();
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        <RotateCcw className="h-3 w-3" /> 恢复此版本
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
