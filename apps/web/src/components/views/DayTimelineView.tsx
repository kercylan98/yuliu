import { useEffect, useMemo, useState } from 'react';
import { Banknote, ChevronLeft, ChevronRight, CreditCard, Plus, Trash2, Wallet } from 'lucide-react';
import {
  D,
  getDayView,
  type CashEvent,
  type DailyExpenseCategory,
  type DailyExpenseItem,
  type DailyExpensePayMethod,
  type FullRunResponse,
} from '@yuliu/shared';
import {
  DAILY_EXPENSE_CATEGORY_LABEL,
  DAILY_EXPENSE_CATEGORY_OPTIONS,
  FLOW_TYPE_META,
  fmtDelta,
  fmtMoney,
  getLocalTodayIso,
  resolveDefaultCalendarDate,
} from '../../lib/format.js';
import { AssumedBadge } from '../common/Badges.js';
import { parseQuickDailyExpense } from '../common/DailyBudgetBar.js';
import { DatePicker } from '../common/DatePicker.js';
import { Money } from '../common/Money.js';
import { Select } from '../common/Select.js';

interface DayTimelineViewProps {
  runData: FullRunResponse;
  selectedDate: string;
  dailyExpenses?: DailyExpenseItem[];
  readOnly?: boolean;
  onSelectDate: (date: string) => void;
  onAddDailyExpense?: (item: Omit<DailyExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteDailyExpense?: (id: string) => void;
}

export function DayTimelineView({
  runData,
  selectedDate,
  dailyExpenses = [],
  readOnly = false,
  onSelectDate,
  onAddDailyExpense,
  onDeleteDailyExpense,
}: DayTimelineViewProps) {
  const { run, events, monthlyViews, columns } = runData;
  const todayIso = getLocalTodayIso();
  const clampedToday = useMemo(
    () => resolveDefaultCalendarDate(monthlyViews, selectedDate),
    [monthlyViews, selectedDate],
  );

  const [daySpendInput, setDaySpendInput] = useState('');
  const [daySpendCat, setDaySpendCat] = useState<DailyExpenseCategory>('food');
  const [dayCatTouched, setDayCatTouched] = useState(false);
  const [dayPayMethod, setDayPayMethod] = useState<DailyExpensePayMethod>('cash');
  const [dayPayTouched, setDayPayTouched] = useState(false);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CashEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const dailyByDate = useMemo(() => {
    const map = new Map<string, DailyExpenseItem[]>();
    for (const item of dailyExpenses) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [dailyExpenses]);

  const selectedDayDailyItems = useMemo(
    () => dailyByDate.get(selectedDate) ?? [],
    [dailyByDate, selectedDate],
  );

  const selectedDayDailyTotal = useMemo(
    () => selectedDayDailyItems.reduce((s, it) => s.plus(D(it.amount)), D(0)),
    [selectedDayDailyItems],
  );

  const parsedDaySpend = useMemo(
    () =>
      parseQuickDailyExpense(
        daySpendInput,
        daySpendCat,
        dayCatTouched,
        dayPayMethod,
        dayPayTouched,
      ),
    [daySpendInput, daySpendCat, dayCatTouched, dayPayMethod, dayPayTouched],
  );
  const effectiveDayPay = parsedDaySpend?.payMethod ?? dayPayMethod;

  const eventDates = useMemo(
    () => Array.from(eventsByDate.keys()).sort(),
    [eventsByDate],
  );

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const mv = monthlyViews.find(
      (m) => selectedDate >= m.startDate && selectedDate <= m.endDate,
    );
    return mv?.monthKey ?? monthlyViews[1]?.monthKey ?? monthlyViews[0]?.monthKey ?? 'PRE';
  });

  // Keep month strip synced whenever selectedDate jumps externally (e.g. clicking Today or jumping from chart)
  useEffect(() => {
    const mv = monthlyViews.find(
      (m) => selectedDate >= m.startDate && selectedDate <= m.endDate,
    );
    if (mv && mv.monthKey !== selectedMonth) {
      setSelectedMonth(mv.monthKey);
    }
  }, [selectedDate, monthlyViews, selectedMonth]);

  const activePeriod =
    monthlyViews.find((m) => m.monthKey === selectedMonth) ?? monthlyViews[1] ?? monthlyViews[0];

  const daysInPeriod = useMemo(() => {
    if (!activePeriod) return [];
    const out: string[] = [];
    const [sy, sm, sd] = activePeriod.startDate.split('-').map(Number);
    const [ey, em, ed] = activePeriod.endDate.split('-').map(Number);
    let cur = Date.UTC(sy, sm - 1, sd);
    const end = Date.UTC(ey, em - 1, ed);
    while (cur <= end) {
      const dt = new Date(cur);
      const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
      out.push(iso);
      cur += 86400000;
    }
    return out;
  }, [activePeriod]);

  const dayView = useMemo(
    () =>
      getDayView(
        {
          paramsHash: run.paramsHash,
          columns,
          events,
          monthlyViews,
          identityCheck: run.identityCheck,
          summary: run.summary,
        },
        selectedDate,
      ),
    [run, columns, events, monthlyViews, selectedDate],
  );

  const periodIdx = monthlyViews.findIndex((m) => m.monthKey === selectedMonth);

  return (
    <div className="space-y-4">
      <section className="surface-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={periodIdx <= 0}
              onClick={() => {
                const prev = monthlyViews[periodIdx - 1];
                if (prev) {
                  setSelectedMonth(prev.monthKey);
                  onSelectDate(prev.minIntradayDate);
                }
              }}
              className="btn-icon rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <Select
              size="sm"
              variant="subtle"
              className="w-44"
              value={selectedMonth}
              onChange={(mk) => {
                setSelectedMonth(mk);
                const mv = monthlyViews.find((m) => m.monthKey === mk);
                if (mv) onSelectDate(mv.minIntradayDate);
              }}
              options={monthlyViews.map((mv) => ({
                value: mv.monthKey,
                label: mv.label,
              }))}
            />

            <button
              type="button"
              disabled={periodIdx >= monthlyViews.length - 1}
              onClick={() => {
                const next = monthlyViews[periodIdx + 1];
                if (next) {
                  setSelectedMonth(next.monthKey);
                  onSelectDate(next.minIntradayDate);
                }
              }}
              className="btn-icon rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onSelectDate(clampedToday);
                const mv = monthlyViews.find(
                  (m) => clampedToday >= m.startDate && clampedToday <= m.endDate,
                );
                if (mv) setSelectedMonth(mv.monthKey);
              }}
              className={`btn-press rounded-lg px-2.5 py-1.5 font-medium ${
                selectedDate === clampedToday
                  ? 'bg-teal-600 text-white'
                  : 'bg-teal-50 text-teal-800 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25'
              }`}
            >
              回到今天
            </button>

            <button
              type="button"
              onClick={() => {
                const d = run.summary.globalMinDate;
                onSelectDate(d);
                const mv = monthlyViews.find((m) => d >= m.startDate && d <= m.endDate);
                if (mv) setSelectedMonth(mv.monthKey);
              }}
              className={`btn-press rounded-lg px-2.5 py-1.5 font-medium ${
                selectedDate === run.summary.globalMinDate
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-zinc-50'
              }`}
            >
              {`最低日 ${run.summary.globalMinDate.slice(5)}`}
            </button>

            <DatePicker
              size="sm"
              className="w-[130px]"
              value={selectedDate}
              onChange={(d) => {
                if (!d) return;
                onSelectDate(d);
                const mv = monthlyViews.find((m) => d >= m.startDate && d <= m.endDate);
                if (mv) setSelectedMonth(mv.monthKey);
              }}
            />
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1.5">
          {daysInPeriod.map((d) => {
            const evs = eventsByDate.get(d) ?? [];
            const dayLogs = dailyByDate.get(d) ?? [];
            const isSelected = d === selectedDate;
            const isToday = d === todayIso;
            const hasPayday = evs.some((e) => e.tags.includes('payday'));
            const hasFinancing = evs.some((e) => e.flowType === 'financing_inflow');
            const hasOneoff = evs.some((e) => e.tags.includes('oneoff'));
            const hasRepay = evs.some((e) => e.flowType === 'repayment');
            const isGlobalMin = d === run.summary.globalMinDate;

            return (
              <button
                key={d}
                type="button"
                onClick={() => onSelectDate(d)}
                className={`btn-press relative flex w-[50px] shrink-0 flex-col items-center rounded-xl px-2 py-2 text-xs ${
                  isSelected
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                    : isToday
                      ? 'bg-teal-50 text-teal-900 ring-1 ring-inset ring-teal-400/75 hover:bg-teal-100/75 dark:bg-teal-500/15 dark:text-teal-200 dark:ring-teal-400/45'
                      : isGlobalMin
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100/70 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30 dark:hover:bg-rose-500/25'
                        : evs.length > 0 || dayLogs.length > 0
                          ? 'bg-zinc-100/75 text-zinc-800 hover:bg-zinc-200/75 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-700/80'
                          : 'text-zinc-400 hover:bg-zinc-100/60 hover:text-zinc-700 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-200'
                }`}
              >
                {isToday && (
                  <span
                    className={`absolute top-1 right-1 rounded px-1 text-[8px] leading-tight font-bold ${
                      isSelected
                        ? 'bg-teal-400 text-zinc-950'
                        : 'bg-teal-600 text-white dark:bg-teal-400 dark:text-zinc-950'
                    }`}
                  >
                    今
                  </span>
                )}
                <span className="text-[10px] opacity-60">{`${Number(d.slice(5, 7))}月`}</span>
                <span className="mt-0.5 text-sm font-semibold tabular-nums">{d.slice(8)}</span>
                <div className="mt-1 flex h-2 items-center gap-0.5">
                  {hasPayday && <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />}
                  {hasFinancing && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />}
                  {hasRepay && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
                  {hasOneoff && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                  {dayLogs.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card rounded-2xl p-5 lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-zinc-100 pb-4 dark:border-zinc-800">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                <span>{monthlyViews[dayView.periodIndex]?.label}</span>
                {dayView.date === todayIso && (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                    今天
                  </span>
                )}
              </div>
              <h3 className="mt-0.5 text-xl font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                {dayView.date}
              </h3>
            </div>
            <div className="flex items-center gap-6 text-right">
              <div>
                <div className="text-[11px] text-zinc-400">日初</div>
                <Money value={dayView.openingBalance} className="text-sm font-semibold text-zinc-600 dark:text-zinc-300" />
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">日终余额</div>
                <Money value={dayView.closingBalance} className="text-lg font-bold text-zinc-900 dark:text-zinc-100" />
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">可花余额</div>
                <Money
                  value={dayView.availableBuffer}
                  className={`text-sm font-bold ${
                    D(dayView.availableBuffer).lt(0)
                      ? dayView.reserveCheckActive
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-400'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                />
              </div>
            </div>
          </div>

          <div key={dayView.date} className="animate-field-swap mt-3 divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {dayView.events.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-400">当日无现金流变动</div>
            ) : (
              dayView.events.map((ev) => {
                const fm = FLOW_TYPE_META[ev.flowType];
                return (
                  <div key={ev.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${fm.bgClass} ${fm.textClass}`}>
                          {fm.label}
                        </span>
                        <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                          {ev.title}
                        </span>
                        {ev.groupName && (
                          <span className="shrink-0 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                            {ev.groupName}
                          </span>
                        )}
                        {ev.confirmedStatus === 'assumed' && <AssumedBadge compact />}
                      </div>
                      {ev.notes && (
                        <div className="mt-0.5 truncate text-[11px] text-zinc-400">{ev.notes}</div>
                      )}
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <div className={`text-sm font-bold ${fm.textClass}`}>
                        {fmtDelta(ev.signedCashDelta)}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {`余 ${fmtMoney(ev.balanceAfter)}${D(ev.debtAfter).gt(0) ? ` · 欠 ${fmtMoney(ev.debtAfter)}` : ''}`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Selected Date's Daily Spending Logs + Quick-Log Inline Form */}
          {(selectedDayDailyItems.length > 0 || (!readOnly && onAddDailyExpense)) && (
            <div className="mt-4 space-y-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                  <Wallet className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>当日日常花销</span>
                </span>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {selectedDayDailyItems.length > 0
                    ? `共 ${selectedDayDailyItems.length} 笔 · 合计 -${fmtMoney(selectedDayDailyTotal.toFixed(2))}（归入月度生活费预算）`
                    : '归入当月生活费预算池，预算内不重复扣款'}
                </span>
              </div>

              {selectedDayDailyItems.length > 0 && (
                <div className="divide-y divide-zinc-100 rounded-xl bg-zinc-50/80 px-3 dark:divide-zinc-800/80 dark:bg-zinc-900/60">
                  {selectedDayDailyItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs tabular-nums"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                          {DAILY_EXPENSE_CATEGORY_LABEL[item.category]}
                        </span>
                        {item.payMethod === 'credit_card' && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                            刷卡
                          </span>
                        )}
                        <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                          {item.note || DAILY_EXPENSE_CATEGORY_LABEL[item.category]}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {`-${fmtMoney(item.amount)}`}
                        </span>
                        {!readOnly && onDeleteDailyExpense && (
                          <button
                            type="button"
                            onClick={() => onDeleteDailyExpense(item.id)}
                            title="删除"
                            className="btn-icon rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!readOnly && onAddDailyExpense && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!parsedDaySpend) return;
                    onAddDailyExpense({
                      date: selectedDate,
                      amount: parsedDaySpend.amount,
                      category: parsedDaySpend.category,
                      payMethod: parsedDaySpend.payMethod,
                      note: parsedDaySpend.note || DAILY_EXPENSE_CATEGORY_LABEL[parsedDaySpend.category],
                    });
                    setDaySpendInput('');
                    setDayCatTouched(false);
                    setDayPayTouched(false);
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={daySpendInput}
                    onChange={(e) => setDaySpendInput(e.target.value)}
                    placeholder="如：午饭 18+12 或 260 刷卡"
                    className="h-9 min-w-[160px] flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs sm:h-8 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {DAILY_EXPENSE_CATEGORY_OPTIONS.map((opt) => {
                      const active = (parsedDaySpend?.category ?? daySpendCat) === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setDaySpendCat(opt.value);
                            setDayCatTouched(true);
                          }}
                          className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                            active
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-zinc-100 text-zinc-500 hover:text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="inline-flex shrink-0 items-center rounded-lg bg-zinc-100 p-0.5 text-[11px] dark:bg-zinc-800">
                    <button
                      type="button"
                      onClick={() => {
                        setDayPayMethod('cash');
                        setDayPayTouched(true);
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        effectiveDayPay === 'cash'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <Banknote className="h-3 w-3" />
                      <span>现金</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDayPayMethod('credit_card');
                        setDayPayTouched(true);
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        effectiveDayPay === 'credit_card'
                          ? 'bg-amber-500 text-white shadow-2xs'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <CreditCard className="h-3 w-3" />
                      <span>刷卡</span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={!parsedDaySpend}
                    className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {parsedDaySpend?.hadExpression
                        ? `= ${fmtMoney(parsedDaySpend.amount)}`
                        : '记当日花销'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

        <section className="surface-card rounded-2xl p-4 lg:col-span-4">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">事件日</span>
            <span className="text-[11px] text-zinc-400 tabular-nums">{`${eventDates.length} 天`}</span>
          </div>
          <div className="max-h-[430px] space-y-1 overflow-y-auto pr-1">
            {eventDates.map((d) => {
              const evs = eventsByDate.get(d)!;
              const lastEv = evs[evs.length - 1];
              const isSel = d === selectedDate;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    onSelectDate(d);
                    const mv = monthlyViews.find((m) => d >= m.startDate && d <= m.endDate);
                    if (mv) setSelectedMonth(mv.monthKey);
                  }}
                  className={`btn-press flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs ${
                    isSel
                      ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                      : 'hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold tabular-nums">{d}</div>
                    <div className={`truncate text-[11px] ${isSel ? 'opacity-70' : 'text-zinc-400'}`}>
                      {`${evs[0].title}${evs.length > 1 ? ` 等 ${evs.length} 笔` : ''}`}
                    </div>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {fmtMoney(lastEv.balanceAfter)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
