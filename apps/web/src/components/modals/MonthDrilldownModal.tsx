import { useMemo } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  X,
} from 'lucide-react';
import { D, computeAgeAtMonthKey, type CashEvent, type MonthlyView } from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { FLOW_TYPE_META, fmtDelta, fmtMoney } from '../../lib/format.js';

interface MonthDrilldownModalProps {
  periodIndex: number;
  monthlyViews: MonthlyView[];
  events: CashEvent[];
  birthDate?: string | null;
  onChangePeriod: (nextPeriodIndex: number) => void;
  onJumpToDate: (date: string) => void;
  onClose: () => void;
}

export function MonthDrilldownModal({
  periodIndex,
  monthlyViews,
  events,
  birthDate = null,
  onChangePeriod,
  onJumpToDate,
  onClose,
}: MonthDrilldownModalProps) {
  const mv = monthlyViews.find((m) => m.periodIndex === periodIndex) ?? monthlyViews[0];
  const periodAge = computeAgeAtMonthKey(birthDate, mv.monthKey, mv.endDate || mv.startDate);

  const monthEvents = useMemo(
    () =>
      events
        .filter((e) => e.periodIndex === mv.periodIndex)
        .sort((a, b) => a.sequence - b.sequence),
    [events, mv.periodIndex],
  );

  const canPrev = mv.periodIndex > 0;
  const canNext = mv.periodIndex < monthlyViews.length - 1;
  const hasInv = D(mv.endingInvestmentBalance ?? '0').gt(0);
  const isAvailNeg = D(mv.availableBuffer).lt(0);
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose, { allowDesktopBackdropClose: true });

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[600px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          {/* Mobile grab bar */}
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>

        {/* Header with Prev / Next Month Stepping */}
          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex shrink-0 items-center rounded-lg border border-zinc-200/80 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                disabled={!canPrev}
                onClick={() => canPrev && onChangePeriod(mv.periodIndex - 1)}
                className="btn-icon inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-white hover:text-zinc-900 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                title="上一个月"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!canNext}
                onClick={() => canNext && onChangePeriod(mv.periodIndex + 1)}
                className="btn-icon inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-white hover:text-zinc-900 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                title="下一个月"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {mv.periodIndex === 0 ? '过渡期收支解剖' : `第 ${mv.periodIndex} 月收支解剖`}
              </h3>
              <p className="truncate text-[11px] text-zinc-400 tabular-nums">
                {periodAge !== null
                  ? `${mv.startDate} ~ ${mv.endDate} · ${periodAge}岁 · 共 ${monthEvents.length} 笔流水`
                  : `${mv.startDate} ~ ${mv.endDate} · 共 ${monthEvents.length} 笔流水`}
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
        </div>

        {/* Summary KPI Strip — 2-col on mobile, iPhone Duo & compact modals, 4-col only on wide desktop (zero number overflow or clipping!) */}
        <div className="grid grid-cols-2 gap-2 border-b border-zinc-100 bg-zinc-50/70 px-4 py-3 sm:px-5 xl:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="min-w-0 overflow-hidden rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/60 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">期初现金</div>
            <div className="mt-0.5 break-all text-[12px] leading-snug font-bold text-zinc-900 tabular-nums sm:text-[13px] dark:text-zinc-100">
              {fmtMoney(mv.openingBalance)}
            </div>
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/60 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">当月进账</div>
            <div className="mt-0.5 break-all text-[12px] leading-snug font-bold text-teal-700 tabular-nums sm:text-[13px] dark:text-teal-400">
              +{fmtMoney(mv.totalInflow)}
            </div>
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/60 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">当月支出</div>
            <div className="mt-0.5 break-all text-[12px] leading-snug font-bold text-rose-600 tabular-nums sm:text-[13px] dark:text-rose-400">
              -{fmtMoney(mv.totalOutflow)}
            </div>
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/60 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">期末余额</div>
            <div className="mt-0.5 break-all text-[12px] leading-snug font-bold text-zinc-900 tabular-nums sm:text-[13px] dark:text-zinc-100">
              {fmtMoney(mv.closingBalance)}
            </div>
            <div
              className={`mt-0.5 break-all text-[10px] leading-snug tabular-nums ${
                isAvailNeg
                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                  : 'text-teal-700 dark:text-teal-400'
              }`}
            >
              {`可花 ${fmtMoney(mv.availableBuffer)}`}
            </div>
          </div>
        </div>

        {/* Optional Investment Snapshot Strip */}
        {hasInv && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-zinc-100 bg-violet-50/50 px-4 py-2 text-[11px] tabular-nums sm:px-5 dark:border-zinc-800 dark:bg-violet-500/10">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-violet-700 dark:text-violet-300">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{`月末投资市值 ${fmtMoney(mv.endingInvestmentBalance)}`}</span>
            </span>
            <span className="min-w-0 truncate text-zinc-500 dark:text-zinc-400">
              总净资产{' '}
              <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                {fmtMoney(mv.endingNetWorth ?? mv.closingBalance)}
              </strong>
            </span>
          </div>
        )}

        {/* Day-by-Day Event List */}
        <div className="sheet-scroll flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5">
          {monthEvents.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-400">
              本月无现金变动流水，余额保持不变
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {monthEvents.map((ev) => {
                const fm = FLOW_TYPE_META[ev.flowType];
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
                        {ev.date.slice(5)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                          {ev.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400">
                          <span>{fm.label}</span>
                          {ev.tags.includes('reserve_breach') && (
                            <span className="rounded bg-rose-50 px-1 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                              低于备用线
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <div className={`whitespace-nowrap font-bold ${fm.textClass}`}>
                        {fmtDelta(ev.signedCashDelta)}
                      </div>
                      <div className="whitespace-nowrap text-[10px] text-zinc-400">
                        {`余 ${fmtMoney(ev.balanceAfter)}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer CTA: Jump to Day Calendar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-4 py-3 sm:px-5 dark:border-zinc-800">
          <span className="min-w-0 truncate text-[11px] text-zinc-400 tabular-nums">
            {`当月日内最低 ${fmtMoney(mv.minIntradayBalance)} (${mv.minIntradayDate.slice(5)})`}
          </span>
          <button
            type="button"
            onClick={() => {
              onJumpToDate(monthEvents[0]?.date ?? mv.startDate);
              onClose();
            }}
            className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>在日历查看</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
