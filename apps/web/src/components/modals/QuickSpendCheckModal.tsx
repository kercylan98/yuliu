import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  GitBranch,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Umbrella,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  D,
  addDays,
  addMonths,
  applyUnexpectedBufferToEntries,
  evaluateQuickSpendCheck,
  makeMonthDate,
  toChartNumber,
  type Entry,
  type Ledger,
  type PrePeriod,
  type QuickSpendPayMethod,
  type UnexpectedBufferConfig,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import { todayIso } from '../../lib/localStore.js';
import { fastHash, getLedgerFingerprint, useDeferredCompute } from '../../lib/perfCache.js';
import { usePreferences } from '../../lib/preferences.js';
import { DatePicker, MonthPicker } from '../common/DatePicker.js';
import { ModalComputeSkeleton } from '../common/ModalLoadingState.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';

interface QuickSpendCheckModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  unexpectedBuffer?: UnexpectedBufferConfig | null;
  readOnly?: boolean;
  onSaveEntry?: (
    input: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
    mode: 'commit' | 'choice',
  ) => void;
  onJumpToDate?: (date: string) => void;
  onSwitchToDecisionSandbox?: () => void;
  onClose: () => void;
}

const AMOUNT_PRESETS = ['500', '1000', '3000', '5000', '10000'];
const INSTALLMENT_PRESETS = [3, 6, 12];

export function QuickSpendCheckModal({
  ledger,
  prePeriod,
  entries,
  unexpectedBuffer,
  readOnly = false,
  onSaveEntry,
  onJumpToDate,
  onSwitchToDecisionSandbox,
  onClose,
}: QuickSpendCheckModalProps) {
  const { resolvedTheme, currencySymbol } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  const firstMonthKey = prePeriod.endDate.slice(0, 7);
  const lastMonthKey = addMonths(firstMonthKey, Math.max(1, ledger.horizonMonths) - 1);
  const lastLedgerDate = makeMonthDate(lastMonthKey, 28);

  const today = todayIso();
  const baseDefaultDate =
    today >= ledger.startDate && today <= lastLedgerDate ? today : ledger.startDate;
  const nextWeekDate = addDays(baseDefaultDate, 7);
  const nextPaydayDate = useMemo(() => {
    const baseYm = baseDefaultDate.slice(0, 7);
    const sameMoPay = makeMonthDate(baseYm, ledger.paydayDay);
    if (sameMoPay > baseDefaultDate) return sameMoPay;
    return makeMonthDate(addMonths(baseYm, 1), ledger.paydayDay);
  }, [baseDefaultDate, ledger.paydayDay]);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(baseDefaultDate);
  const [payMethod, setPayMethod] = useState<QuickSpendPayMethod>('cash');
  const [creditCardRepayMonth, setCreditCardRepayMonth] = useState(() => {
    const nextMo = addMonths(baseDefaultDate.slice(0, 7), 1);
    return nextMo < firstMonthKey ? firstMonthKey : nextMo;
  });
  const [installmentPeriods, setInstallmentPeriods] = useState(6);
  const [installmentAprPct, setInstallmentAprPct] = useState('0');
  const [includeUnexpected, setIncludeUnexpected] = useState(
    Boolean(unexpectedBuffer?.enabled),
  );

  // Sync default credit card repay month whenever date changes (keep user's future month if still >= spend month)
  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!nextDate) return;
    const nextDefaultRepay = addMonths(nextDate.slice(0, 7), 1);
    const clamped = nextDefaultRepay < firstMonthKey ? firstMonthKey : nextDefaultRepay;
    setCreditCardRepayMonth(clamped);
  };

  // Resolve effective unexpected buffer config if toggled on inside Quick Spend Check
  const bufferPreview = useMemo(() => {
    const baseCfg: UnexpectedBufferConfig =
      unexpectedBuffer && (D(unexpectedBuffer.fixedAmount || '0').gt(0) || D(unexpectedBuffer.pctOfLiving || '0').gt(0))
        ? { ...unexpectedBuffer, enabled: includeUnexpected }
        : {
            enabled: includeUnexpected,
            mode: 'pct_living',
            fixedAmount: '500',
            pctOfLiving: '15',
            dayOfMonth: 28,
          };
    const applied = applyUnexpectedBufferToEntries(ledger, entries, baseCfg);
    if (includeUnexpected && D(applied.monthlyAmount).lte(0)) {
      // Fallback to fixed 500 when ledger has no living expense yet
      const fallbackCfg: UnexpectedBufferConfig = {
        enabled: true,
        mode: 'fixed',
        fixedAmount: '500',
        pctOfLiving: '15',
        dayOfMonth: 28,
      };
      return {
        cfg: fallbackCfg,
        applied: applyUnexpectedBufferToEntries(ledger, entries, fallbackCfg),
      };
    }
    return { cfg: baseCfg, applied };
  }, [ledger, entries, unexpectedBuffer, includeUnexpected]);

  const parsedAmount = D(amount.trim() || '0');
  const hasAmount = parsedAmount.gt(0);

  const spendKey = useMemo(() => {
    const fp = getLedgerFingerprint(ledger, prePeriod, entries);
    const sig = fastHash(
      JSON.stringify({
        date: date || baseDefaultDate,
        amount: hasAmount ? parsedAmount.toFixed(2) : '0',
        payMethod,
        creditCardRepayMonth,
        installmentPeriods,
        installmentAprPct: installmentAprPct.trim() || '0',
        includeUnexpected,
        buf: includeUnexpected ? bufferPreview.cfg : null,
      }),
    );
    return `quick_spend:${fp}:${sig}`;
  }, [
    ledger,
    prePeriod,
    entries,
    date,
    baseDefaultDate,
    hasAmount,
    parsedAmount,
    payMethod,
    creditCardRepayMonth,
    installmentPeriods,
    installmentAprPct,
    includeUnexpected,
    bufferPreview.cfg,
  ]);

  const { data: result } = useDeferredCompute(spendKey, () =>
    evaluateQuickSpendCheck(
      ledger,
      prePeriod,
      entries,
      {
        title: title.trim() || undefined,
        date: date || baseDefaultDate,
        amount: hasAmount ? parsedAmount.toFixed(2) : '0',
        payMethod,
        creditCardRepayMonth,
        installmentPeriods,
        installmentAprPct: installmentAprPct.trim() || '0',
      },
      {
        unexpectedBuffer: includeUnexpected ? bufferPreview.cfg : null,
      },
    ),
  );

  // Reserve amount for chart line
  const reserveVal = useMemo(() => {
    const resEntry = entries.find((e) => e.kind === 'reserve' && e.isActive);
    return resEntry ? toChartNumber((resEntry.payload as { amount: string }).amount) : 0;
  }, [entries]);

  const chartData = useMemo(
    () =>
      (result?.overlaySeries ?? []).slice(0, Math.min(result?.overlaySeries.length ?? 0, 37)).map((pt) => ({
        shortLabel: pt.periodIndex === 0 ? '过渡' : `${pt.periodIndex}月`,
        label: pt.label,
        before: toChartNumber(pt.beforeClosing),
        after: toChartNumber(pt.afterClosing),
      })),
    [result],
  );

  const verdictStyle =
    !result || result.verdict === 'safe'
      ? {
          wrap: 'border-teal-200/90 bg-teal-50/75 text-teal-950 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-100',
          badge: 'bg-teal-600 text-white',
          lineColor: isDark ? '#2DD4BF' : '#0F766E',
          headline: '安全 · 全程守住备用金底线',
          sub: '按当前账本与日级流水测算，这笔支出不会击穿备用金安全线',
          Icon: ShieldCheck,
        }
      : result.verdict === 'caution'
        ? {
            wrap: 'border-amber-200/90 bg-amber-50/80 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-100',
            badge: 'bg-amber-600 text-white',
            lineColor: isDark ? '#FBBF24' : '#D97706',
            headline: '触及备用金 · 不断流但跌破安全线',
            sub: '账面余额仍为正，但会在部分日期动用锁定备用金',
            Icon: AlertTriangle,
          }
        : {
            wrap: 'border-rose-200/90 bg-rose-50/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-100',
            badge: 'bg-rose-600 text-white',
            lineColor: isDark ? '#FB7185' : '#E11D48',
            headline: '现金穿底风险 · 余额转负或触发取现',
            sub: '将在特定日期出现现金缺口，请重点核对下方风险日期与叠加账单',
            Icon: ShieldAlert,
          };

  const VerdictIcon = verdictStyle.Icon;

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const baseLineColor = isDark ? '#A1A1AA' : '#71717A';

  const handleSave = (mode: 'commit' | 'choice') => {
    if (!onSaveEntry || !hasAmount || readOnly || !result) return;
    if (mode === 'choice') {
      onSaveEntry(
        {
          ...result.entryInput,
          branchMode: 'choice',
          probability: 50,
          confirmedStatus: 'assumed',
          altAmount: '0',
        },
        'choice',
      );
    } else {
      onSaveEntry(
        {
          ...result.entryInput,
          branchMode: 'certain',
          probability: 100,
          confirmedStatus: 'confirmed',
          altAmount: null,
        },
        'commit',
      );
    }
    onClose();
  };

  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const isDesktopFocus = typeof window !== 'undefined' && window.innerWidth >= 768;

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[880px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  能花吗 · 快捷安全判断
                </h3>
                <p className="truncate text-[11px] text-zinc-400">
                  输入日期与金额，立即用当前账本日级流水精算是否安全与风险在哪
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
          {onSwitchToDecisionSandbox && (
            <div className="grid grid-cols-2 gap-1 border-b border-zinc-100 bg-zinc-50/75 px-4 py-1.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="truncate">刷卡/分期能花吗</span>
              </div>
              <button
                type="button"
                onClick={onSwitchToDecisionSandbox}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-white/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                <span className="truncate">买车/裸辞/大额沙盘</span>
              </button>
            </div>
          )}
        </div>

        {/* Body: 2-Column Responsive Split */}
        <div className="sheet-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left 5 cols: Minimal Fast Input Form */}
            <div className="space-y-4 lg:col-span-5">
              {/* Amount Input + Quick Presets */}
              <div className="rounded-xl border border-zinc-200/85 bg-zinc-50/75 p-3.5 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                    预期支出金额 *
                  </span>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-3.5 top-6 z-10 -translate-y-1/2 text-base font-bold text-zinc-400">
                      {currencySymbol}
                    </span>
                    <MoneyMathInput
                      autoFocus={isDesktopFocus}
                      placeholder="输入金额或算式，如 2800+650"
                      value={amount}
                      onValueChange={setAmount}
                      className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 pl-8 pr-3.5 text-xl font-bold tabular-nums text-zinc-900 focus:border-zinc-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {AMOUNT_PRESETS.map((preset) => {
                    const active = amount.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(preset)}
                        className={`btn-press rounded-lg px-2 py-1 text-[11px] font-medium tabular-nums transition ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {fmtMoney(preset)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date + Quick Date Chips */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                    计划消费日期
                  </span>
                  <div className="flex items-center gap-1">
                    {[
                      { label: '当前日', value: baseDefaultDate },
                      { label: '一周后', value: nextWeekDate },
                      { label: '下个发薪日', value: nextPaydayDate },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleDateChange(chip.value)}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium transition ${
                          date === chip.value
                            ? 'bg-teal-600 text-white'
                            : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
                <DatePicker size="md" value={date} onChange={handleDateChange} className="w-full" />
              </div>

              {/* Payment Method Switcher */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  支付方式
                </span>
                <SegmentedTabs
                  variant="grid"
                  value={payMethod}
                  onChange={setPayMethod}
                  className="grid-cols-3"
                  items={[
                    { id: 'cash', label: '现金直付' },
                    { id: 'credit_card', label: '刷卡下月还' },
                    { id: 'installment', label: '分期付款' },
                  ]}
                />

                {payMethod === 'credit_card' && (
                  <div className="animate-field-swap rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                    <span className="block text-[11px] text-zinc-500">还卡账单月份</span>
                    <MonthPicker
                      size="sm"
                      value={creditCardRepayMonth}
                      onChange={setCreditCardRepayMonth}
                      className="mt-1.5 w-full"
                    />
                  </div>
                )}

                {payMethod === 'installment' && (
                  <div className="animate-field-swap grid grid-cols-2 gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                    <div>
                      <span className="block text-[11px] text-zinc-500">分期期数</span>
                      <div className="mt-1.5 flex items-center gap-1">
                        {INSTALLMENT_PRESETS.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setInstallmentPeriods(p)}
                            className={`flex-1 rounded-lg py-1 text-xs font-semibold tabular-nums transition ${
                              installmentPeriods === p
                                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                            }`}
                          >
                            {`${p}期`}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="block">
                      <span className="block text-[11px] text-zinc-500">年化费率 %</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        value={installmentAprPct}
                        onChange={(e) => setInstallmentAprPct(e.target.value)}
                        className="mt-1.5 h-7 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Optional Name + Unexpected Buffer Overlay Switch */}
              <div className="space-y-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <label className="block">
                  <span className="text-[11px] text-zinc-500">消费名称（选填，保存时使用）</span>
                  <input
                    type="text"
                    placeholder="如：换手机 / 短途旅行 / 体检"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3 py-2.5 text-xs dark:border-amber-500/25 dark:bg-amber-500/10">
                  <div className="flex min-w-0 items-center gap-2">
                    <Umbrella className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                        叠加意外支出冗余
                      </div>
                      <div className="truncate text-[10px] text-zinc-500 tabular-nums dark:text-zinc-400">
                        {includeUnexpected
                          ? `已计入每月 -${fmtMoney(bufferPreview.applied.monthlyAmount)} 现实浮动`
                          : '开启后按更贴近现实的每月意外开销从严评估'}
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeUnexpected}
                    onChange={(e) => setIncludeUnexpected(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-amber-600"
                  />
                </label>
              </div>
            </div>

            {/* Right 7 cols: Instant Verdict, Risk Attribution, Reverse-Solved Limits & Method Compare */}
            <div className="space-y-3.5 lg:col-span-7">
              {!result ? (
                <ModalComputeSkeleton label="正在按当前账本日级流水精算消费安全额度..." />
              ) : !hasAmount ? (
                <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/60 p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>已同步当前账本日级流水</span>
                    </div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      在左侧输入金额，立即定位这笔支出是否安全与风险落点
                    </h4>

                    {/* Instant Pre-Check Limit Card before user even types! */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1 tabular-nums">
                      <button
                        type="button"
                        onClick={() =>
                          D(result.maxSafeAmountOnDate).gt(0) &&
                          setAmount(result.maxSafeAmountOnDate)
                        }
                        className="btn-press rounded-xl border border-teal-200/80 bg-white p-3.5 text-left transition hover:border-teal-400 dark:border-teal-500/30 dark:bg-zinc-900"
                      >
                        <div className="text-[11px] text-zinc-500">该日期最高安全额度</div>
                        <div className="mt-1 text-xl font-bold text-teal-700 dark:text-teal-400">
                          {fmtMoney(result.maxSafeAmountOnDate)}
                        </div>
                        <div className="mt-1 text-[10px] text-zinc-400">
                          {`不断流上限 ${fmtMoney(result.maxSolventAmountOnDate)}`}
                        </div>
                      </button>

                      <div className="rounded-xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="text-[11px] text-zinc-500">当日当前账面余额</div>
                        <div className="mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-100">
                          {fmtMoney(result.spendDayBalanceBefore)}
                        </div>
                        <div className="mt-1 text-[10px] text-zinc-400">
                          {`当前全程最低可花 ${fmtMoney(result.minAvailBefore)}`}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400">
                    仅做客观日级现金流精算与风险归因，绝不自动写入账本，也不做消费或借贷推荐。
                  </p>
                </div>
              ) : (
                <>
                  {/* 1. 3-Tier Objective Verdict Banner */}
                  <div className={`rounded-2xl border p-3.5 ${verdictStyle.wrap}`}>
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${verdictStyle.badge}`}
                      >
                        <VerdictIcon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold leading-snug">
                          {verdictStyle.headline}
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-80">{verdictStyle.sub}</div>
                      </div>
                    </div>
                  </div>

                  {/* 2. 2×2 Core Diagnostic Cards */}
                  <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                    {/* Spend-day snapshot */}
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                      <div className="text-[11px] text-zinc-400">消费当日账面余额</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        <span>{fmtMoney(result.spendDayBalanceBefore)}</span>
                        <ArrowRight className="h-3 w-3 text-zinc-400" />
                        <span
                          className={
                            D(result.spendDayBalanceAfter).lt(0)
                              ? 'text-rose-600 dark:text-rose-400'
                              : ''
                          }
                        >
                          {fmtMoney(result.spendDayBalanceAfter)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-zinc-400">
                        {payMethod === 'credit_card'
                          ? `延至 ${creditCardRepayMonth} 还卡`
                          : payMethod === 'installment'
                            ? `分 ${installmentPeriods} 期按月扣款`
                            : `消费日 ${date}`}
                      </div>
                    </div>

                    {/* New Global Min Available Buffer */}
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>新全程最低可花</span>
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {fmtDelta(result.minAvailDelta)}
                        </span>
                      </div>
                      <div
                        className={`mt-1 text-base font-bold ${
                          D(result.minAvailAfter).lt(0)
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-teal-700 dark:text-teal-400'
                        }`}
                      >
                        {fmtMoney(result.minAvailAfter)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (onJumpToDate) {
                            onJumpToDate(result.minDateAfter);
                            onClose();
                          }
                        }}
                        className="mt-0.5 text-[10px] text-zinc-400 hover:text-zinc-700 hover:underline dark:hover:text-zinc-200"
                      >
                        {`最低日 ${result.minDateAfter}`}
                      </button>
                    </div>

                    {/* Reverse-Solved Max Safe Amount */}
                    <button
                      type="button"
                      onClick={() =>
                        D(result.maxSafeAmountOnDate).gt(0) &&
                        setAmount(result.maxSafeAmountOnDate)
                      }
                      className="btn-press rounded-xl border border-zinc-200/80 bg-white p-3 text-left transition hover:border-teal-400 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-teal-500/50"
                    >
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>当日最高安全额度</span>
                        {D(result.maxSafeAmountOnDate).gt(0) && (
                          <span className="text-[10px] font-medium text-teal-600 dark:text-teal-400">
                            填入
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-100">
                        {fmtMoney(result.maxSafeAmountOnDate)}
                      </div>
                      <div className="mt-0.5 text-[10px] text-zinc-400">
                        {`不断流上限 ${fmtMoney(result.maxSolventAmountOnDate)}`}
                      </div>
                    </button>

                    {/* Reverse-Solved Earliest Safe Date */}
                    <button
                      type="button"
                      disabled={!result.earliestSafeDate || result.verdict === 'safe'}
                      onClick={() =>
                        result.earliestSafeDate && handleDateChange(result.earliestSafeDate)
                      }
                      className="btn-press rounded-xl border border-zinc-200/80 bg-white p-3 text-left transition hover:border-teal-400 disabled:cursor-default disabled:hover:border-zinc-200/80 dark:border-zinc-800 dark:bg-zinc-900/60 dark:disabled:hover:border-zinc-800"
                    >
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>最早安全日期</span>
                        {result.earliestSafeDate && result.verdict !== 'safe' && (
                          <span className="text-[10px] font-medium text-teal-600 dark:text-teal-400">
                            切换
                          </span>
                        )}
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        <CalendarClock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                        <span>
                          {result.verdict === 'safe'
                            ? '当日已安全'
                            : result.earliestSafeDate ?? '周期内仍偏紧'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-zinc-400">
                        {result.verdict === 'safe'
                          ? '无需延期消费'
                          : result.earliestSafeDate
                            ? '点击一键切至该日验证'
                            : '可尝试刷卡/分期或下调金额'}
                      </div>
                    </button>
                  </div>

                  {/* 3. Risk Attribution & Colliding Bills Box (shown when caution/danger OR conflicts exist) */}
                  {(result.verdict !== 'safe' || result.riskDayConflicts.length > 0) && (
                    <div className="rounded-xl border border-zinc-200/85 bg-zinc-50/75 p-3 space-y-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-zinc-800 dark:text-zinc-100">
                          风险落点与叠加账单
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                          {result.firstZeroBreachDate && (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                              {`首次穿底 ${result.firstZeroBreachDate}`}
                            </span>
                          )}
                          {result.belowReserveDays > 0 && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                              {`低于备用线 ${result.belowReserveDays} 天`}
                            </span>
                          )}
                          {result.recoveryDate && result.belowReserveDays > 0 && (
                            <span className="rounded bg-teal-50 px-1.5 py-0.5 font-medium text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                              {`恢复日 ${result.recoveryDate}`}
                            </span>
                          )}
                          {D(result.extraCashAdvance).gt(0) && (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                              {`触发取现 ${fmtMoney(result.extraCashAdvance)}`}
                            </span>
                          )}
                        </div>
                      </div>

                      {result.riskDayConflicts.length > 0 ? (
                        <div className="space-y-1">
                          <div className="text-[10px] text-zinc-400">
                            {`最低点 ${result.minDateAfter} 前后 5 天内叠加扣款`}
                          </div>
                          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                            {result.riskDayConflicts.map((c, idx) => (
                              <div
                                key={`${c.date}-${c.title}-${idx}`}
                                className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] tabular-nums dark:bg-zinc-950/70"
                              >
                                <span className="min-w-0 truncate text-zinc-700 dark:text-zinc-300">
                                  <span className="mr-1.5 font-mono text-[10px] text-zinc-400">
                                    {c.date.slice(5)}
                                  </span>
                                  <span>{c.title}</span>
                                </span>
                                <span className="shrink-0 font-semibold text-rose-600 dark:text-rose-400">
                                  {`-${fmtMoney(c.amount)}`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-zinc-400">
                          {`最低点位于 ${result.minDateAfter}，前后 5 天无其它大额叠加扣款`}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 4. Payment Method Comparison Strip (Click to Switch!) */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-zinc-500">
                      支付方式横向对比（点击切换）
                    </div>
                    <div className="grid grid-cols-3 gap-2 tabular-nums">
                      {result.methodComparison.map((opt) => {
                        const active = opt.method === payMethod;
                        const pillCls =
                          opt.verdict === 'safe'
                            ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300'
                            : opt.verdict === 'caution'
                              ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300';
                        const badgeText =
                          opt.verdict === 'safe'
                            ? '安全'
                            : opt.verdict === 'caution'
                              ? '触备用金'
                              : '穿底风险';
                        return (
                          <button
                            key={opt.method}
                            type="button"
                            onClick={() => setPayMethod(opt.method)}
                            className={`btn-press rounded-xl border p-2.5 text-left transition ${
                              active
                                ? 'border-zinc-900 bg-zinc-900/5 ring-1 ring-zinc-900/20 dark:border-zinc-100 dark:bg-zinc-100/10 dark:ring-zinc-100/20'
                                : 'border-zinc-200/80 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                                {opt.label}
                              </span>
                              <span className={`shrink-0 rounded px-1.5 py-0.2 text-[9.5px] font-semibold ${pillCls}`}>
                                {badgeText}
                              </span>
                            </div>
                            <div
                              className={`mt-1 text-xs font-bold ${
                                D(opt.minAvailAfter).lt(0)
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-teal-700 dark:text-teal-400'
                              }`}
                            >
                              {fmtMoney(opt.minAvailAfter)}
                            </div>
                            <div className="mt-0.5 truncate text-[10px] text-zinc-400">
                              {opt.subLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. Mini Before/After Trajectory Comparison Chart */}
                  <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                    <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-400">
                      <span>余额轨迹对比（原轨迹 vs 本笔支出后）</span>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <span className="h-[2px] w-3 border-t-2 border-dashed border-zinc-400" />
                          <span>原轨迹</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="h-[2px] w-3"
                            style={{ backgroundColor: verdictStyle.lineColor }}
                          />
                          <span>支出后</span>
                        </span>
                      </div>
                    </div>
                    <div style={{ width: '100%', height: 145 }}>
                      <ResponsiveContainer>
                        <ComposedChart
                          data={chartData}
                          margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
                          <XAxis
                            dataKey="shortLabel"
                            minTickGap={22}
                            tick={{ fontSize: 10, fill: axisColor }}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            tickFormatter={(v) => fmtCompactMoney(v)}
                            tick={{ fontSize: 10, fill: axisColor }}
                            tickLine={false}
                            axisLine={false}
                            width={52}
                          />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload || payload.length === 0) return null;
                              const row = payload[0].payload as {
                                label: string;
                                before: number;
                                after: number;
                              };
                              return (
                                <div className="surface-elevated rounded-lg p-2 text-[11px] tabular-nums">
                                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                                    {row.label}
                                  </div>
                                  <div className="mt-1 flex justify-between gap-4 text-zinc-500">
                                    <span>原余额</span>
                                    <span>{fmtMoney(row.before)}</span>
                                  </div>
                                  <div className="flex justify-between gap-4 font-semibold text-zinc-900 dark:text-zinc-100">
                                    <span>支出后</span>
                                    <span>{fmtMoney(row.after)}</span>
                                  </div>
                                </div>
                              );
                            }}
                          />
                          {reserveVal > 0 && (
                            <ReferenceLine
                              y={reserveVal}
                              stroke="#DC2626"
                              strokeOpacity={0.55}
                              strokeDasharray="3 3"
                              strokeWidth={1}
                            />
                          )}
                          <Line
                            type="monotone"
                            dataKey="before"
                            stroke={baseLineColor}
                            strokeWidth={1.5}
                            strokeDasharray="4 4"
                            dot={false}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="after"
                            stroke={verdictStyle.lineColor}
                            strokeWidth={2.2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <div className="inline-flex items-center gap-1.5 text-[11px]">
            <CheckCircle2
              className={`h-3.5 w-3.5 ${
                (result?.identityPassed ?? true)
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            />
            <span className="text-zinc-500 dark:text-zinc-400">
              {result ? (result.identityPassed ? '逐期恒等式校验通过' : '恒等式校验异常') : '正在校验恒等式...'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-press rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              无痕关闭
            </button>
            {!readOnly && onSaveEntry && hasAmount && (
              <>
                <button
                  type="button"
                  onClick={() => handleSave('choice')}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>加入「做/不做」抉择</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('commit')}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>直接记入账本</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
