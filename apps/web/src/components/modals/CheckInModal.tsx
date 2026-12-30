import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, History, Lock, RefreshCw, Sparkles, Trash2, X } from 'lucide-react';
import {
  D,
  buildRollingForecastAnchor,
  evaluateCheckInImpact,
  type CheckInRecord,
  type Entry,
  type Ledger,
  type PrePeriod,
  type RollingForecastAnchor,
} from '@yuliu/shared';
import { fmtDelta, fmtMoney } from '../../lib/format.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { DatePicker } from '../common/DatePicker.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { todayIso } from '../../lib/localStore.js';

interface CheckInModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  checkIns: CheckInRecord[];
  onCommitCheckIn: (input: {
    date: string;
    actualCash: string;
    expectedCash: string;
    variance: string;
    note: string;
  }) => void;
  onCommitRollingAnchor?: (anchor: RollingForecastAnchor) => void;
  onClearRollingAnchor?: () => void;
  onClose: () => void;
}

export function CheckInModal({
  ledger,
  prePeriod,
  entries,
  checkIns,
  onCommitCheckIn,
  onCommitRollingAnchor,
  onClearRollingAnchor,
  onClose,
}: CheckInModalProps) {
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const [mode, setMode] = useState<'rolling' | 'baseline'>(
    onCommitRollingAnchor ? 'rolling' : 'baseline',
  );
  const [date, setDate] = useState(todayIso() >= ledger.startDate ? todayIso() : ledger.startDate);
  const [actualCash, setActualCash] = useState('');
  const [note, setNote] = useState('');

  const previewImpact = useMemo(() => {
    const val = actualCash.trim() === '' ? ledger.startingCash : actualCash.trim();
    return evaluateCheckInImpact(ledger, prePeriod, entries, date, val);
  }, [ledger, prePeriod, entries, date, actualCash]);

  const rollingPreview = useMemo(() => {
    const val = actualCash.trim() === '' ? previewImpact.expectedCash : actualCash.trim();
    return buildRollingForecastAnchor(ledger, prePeriod, entries, val, date, note);
  }, [ledger, prePeriod, entries, date, actualCash, note, previewImpact.expectedCash]);

  const hasInput = actualCash.trim() !== '';
  const activeVariance = mode === 'rolling' ? rollingPreview.variance : previewImpact.variance;
  const activePlanned = mode === 'rolling' ? rollingPreview.plannedCash : previewImpact.expectedCash;
  const varNum = D(activeVariance);
  const isAhead = varNum.gte(0);

  const combinedHistory = useMemo(() => {
    const rollingHist = (ledger.rollingAnchor?.history ?? []).map((h, i) => ({
      id: `roll-${h.date}-${i}`,
      date: h.date,
      expectedCash: h.plannedCash,
      actualCash: h.actualCash,
      variance: h.variance,
      note: h.note || '',
      isRolling: true,
    }));
    const legacyHist = checkIns.map((ck) => ({
      id: ck.id,
      date: ck.date,
      expectedCash: ck.expectedCash,
      actualCash: ck.actualCash,
      variance: ck.variance,
      note: ck.note,
      isRolling: false,
    }));
    return [...rollingHist, ...legacyHist]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [ledger.rollingAnchor?.history, checkIns]);

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[560px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                <RefreshCw className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  滚动推演 · 现实校准与偏差复盘
                </h3>
                <p className="text-[11px] text-zinc-400">
                  填今天实际余额，保留历史轨迹并从真实余额无缝向前滚动推演
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Active Rolling Anchor Status Strip */}
          {ledger.rollingAnchor && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-[11px] tabular-nums dark:border-sky-500/30 dark:bg-sky-500/10">
              <div className="flex items-center gap-1.5 text-sky-900 dark:text-sky-200">
                <Lock className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <span>
                  {`已锚定 ${ledger.rollingAnchor.anchorDate} 实测余额 ${fmtMoney(ledger.rollingAnchor.actualCash)}（偏差 ${fmtDelta(ledger.rollingAnchor.variance)}）`}
                </span>
              </div>
              {onClearRollingAnchor && (
                <button
                  type="button"
                  onClick={onClearRollingAnchor}
                  className="btn-press inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-1 text-[10px] font-semibold text-rose-600 hover:bg-white dark:bg-zinc-900/70 dark:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>清除滚动锚点</span>
                </button>
              )}
            </div>
          )}

          {/* Mode Selector: Rolling Forecast Anchor vs Baseline Starting Cash Shift */}
          {onCommitRollingAnchor && (
            <SegmentedTabs
              variant="grid"
              value={mode}
              onChange={setMode}
              items={[
                { id: 'rolling', label: '滚动锚点（冻结历史 · 推荐）' },
                { id: 'baseline', label: '直接调整起算现金' },
              ]}
            />
          )}

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="grid grid-cols-2 gap-3">
              <div className="block">
                <span className="text-[11px] text-zinc-500">核对日期</span>
                <DatePicker
                  size="sm"
                  value={date}
                  onChange={setDate}
                  className="mt-1 w-full"
                />
              </div>
              <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200/70 dark:bg-zinc-950/60 dark:ring-zinc-800">
                <div className="text-[10px] text-zinc-400">原计划当日预期余额</div>
                <div className="mt-0.5 text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {fmtMoney(activePlanned)}
                </div>
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                今天全部活期/现金账户实际余额 (¥) *
              </span>
              <MoneyMathInput
                autoFocus
                placeholder={`例如 ${Number(activePlanned).toFixed(0)} 或 微信+银行卡相加`}
                value={actualCash}
                onValueChange={setActualCash}
                wrapperClassName="mt-1.5"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-lg font-bold tabular-nums text-zinc-900 focus:border-zinc-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-zinc-500">偏差归因备注（选填）</span>
              <input
                type="text"
                placeholder="如：本月少聚餐两次 / 临时修车多花 2400 / 收到项目奖金"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>

          {/* Butterfly Effect & Attribution Preview */}
          {hasInput && (
            <div
              className={`rounded-xl border p-4 space-y-2.5 tabular-nums ${
                isAhead
                  ? 'border-teal-200/80 bg-teal-50/60 dark:border-teal-500/30 dark:bg-teal-500/10'
                  : 'border-amber-200/80 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-100">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>{isAhead ? '领跑原预期轨迹' : '暂低于原预期轨迹'}</span>
                </span>
                <span
                  className={`text-base font-bold ${
                    isAhead
                      ? 'text-teal-700 dark:text-teal-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {fmtDelta(activeVariance)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-black/5 pt-2.5 text-[11px] dark:border-white/10">
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {mode === 'rolling' ? '期间已记日常消费' : '全程最低安全垫变化'}
                  </span>
                  <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
                    {mode === 'rolling'
                      ? fmtMoney(rollingPreview.loggedDailySpendSinceStart)
                      : fmtDelta(previewImpact.minAvailDelta)}
                  </div>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">期末总净资产蝴蝶效应</span>
                  <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
                    {fmtDelta(previewImpact.finalNetWorthDelta)}
                  </div>
                </div>
              </div>

              {mode === 'rolling' && (
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {`提交后，${date} 之前的历史账单保持原貌，${date} 起自动按 ${fmtMoney(actualCash)} 向前滚动推演。`}
                </div>
              )}

              {previewImpact.goalMonthsDelta !== null && previewImpact.goalMonthsDelta !== 0 && (
                <div className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                  对投资目标影响：预计
                  {previewImpact.goalMonthsDelta < 0
                    ? `提前 ${Math.abs(previewImpact.goalMonthsDelta)} 个月达成`
                    : `推迟 ${previewImpact.goalMonthsDelta} 个月达成`}
                </div>
              )}
            </div>
          )}

          {/* Previous Reality Check-In & Rolling Variance History */}
          {combinedHistory.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                <History className="h-3.5 w-3.5" />
                <span>{`历史校准与偏差复盘 (${combinedHistory.length} 次)`}</span>
              </div>
              <div className="space-y-1.5">
                {combinedHistory.map((ck) => {
                  const pos = D(ck.variance).gte(0);
                  return (
                    <div
                      key={ck.id}
                      className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 tabular-nums dark:bg-zinc-900/60"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                            {ck.date}
                          </span>
                          {ck.isRolling && (
                            <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                              滚动锚点
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                            <span>{`预期 ${fmtMoney(ck.expectedCash)}`}</span>
                            <ArrowRight className="inline h-3 w-3" />
                            <span>{`实测 ${fmtMoney(ck.actualCash)}`}</span>
                          </span>
                        </div>
                        {ck.note && <div className="mt-0.5 truncate text-[10px] text-zinc-400">{ck.note}</div>}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          pos
                            ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                        }`}
                      >
                        {fmtDelta(ck.variance)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <button
            type="button"
            onClick={requestClose}
            className="btn-press rounded-xl px-4 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!hasInput}
            onClick={() => {
              if (mode === 'rolling' && onCommitRollingAnchor) {
                onCommitRollingAnchor(rollingPreview.nextAnchor);
              } else {
                onCommitCheckIn({
                  date,
                  actualCash: actualCash.trim(),
                  expectedCash: previewImpact.expectedCash,
                  variance: previewImpact.variance,
                  note: note.trim(),
                });
              }
              requestClose();
            }}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{mode === 'rolling' ? '锁定锚点并滚动推演' : '校准账本并记录足迹'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
