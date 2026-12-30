import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDownLeft,
  CalendarClock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  GitBranch,
  Landmark,
  Plus,
  Repeat,
  Trash2,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import {
  D,
  Decimal,
  addMonths,
  analyzeLoanTruthMirror,
  computeAgeFromBirthDate,
  compareMortgagePrepaymentModes,
  computeFinancingEffectiveAprPct,
  computeFinancingMonthlyPayment,
  computeInvestmentRates,
  diffDays,
  evaluateSalaryShiftImpact,
  monthKeyToPeriodIndex,
  normalizeAmountStages,
  periodIndexToMonthKey,
  resolveEntryBranchMode,
  resolveInvestmentCategory,
  type AmountStage,
  type ConfirmedStatus,
  type EarlySettlementQuote,
  type Entry,
  type EntryBranchMode,
  type EntryKind,
  type FinancingPayload,
  type IncomePayload,
  type InvestmentAssetCategory,
  type InvestmentContributionMode,
  type InvestmentOneoffEvent,
  type InvestmentPayload,
  type Ledger,
  type LiabilityPayload,
  type LiabilityPrepayment,
  type OneoffMilestone,
  type OneoffPayload,
  type PlanGroup,
  type PrePeriod,
  type RateStage,
  type RecurringPayload,
  type ReservePayload,
  type RunSummary,
  type SensitivityResult,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences } from '../../lib/preferences.js';
import {
  ENTRY_KIND_META,
  INCOME_SUBKIND_OPTIONS,
  ONEOFF_SUBKIND_OPTIONS,
  RECURRING_SUBKIND_OPTIONS,
  fmtCompactMoney,
  fmtDelta,
  fmtMoney,
  formatFluctuationSummary,
} from '../../lib/format.js';
import { DatePicker, MonthPicker } from '../common/DatePicker.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { ProbabilitySlider } from '../common/ProbabilitySlider.js';
import { RateStagesEditor } from '../common/RateStagesEditor.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { Select } from '../common/Select.js';
import {
  AdvancedPlanSection,
  AmountStagesEditor,
  EntryMiniSparkline,
  INCOME_STAGE_PRESETS,
  INVESTMENT_CONTRIB_PRESETS,
  InvestmentEventsEditor,
  LIABILITY_STAGE_PRESETS,
  LiabilityPrepaymentsEditor,
  OneoffMilestonesEditor,
  RECURRING_STAGE_PRESETS,
} from './StageTimelineEditor.js';

/**
 * Intuitive YYYY-MM Permanent Salary Shift / Policy Deduction panel right inside Income editing:
 * lets users record e.g. "2027-07 社保基数上调 -¥500" or "+20% 跳槽涨薪" with live chain-reaction impact preview!
 */
function SalaryShiftQuickPanel({
  entry,
  allEntries,
  ledger,
  prePeriod,
  firstMonthKey,
  baseAmount,
  stages,
  disabled,
  onChangeStages,
}: {
  entry: Entry;
  allEntries?: Entry[];
  ledger?: Ledger;
  prePeriod?: PrePeriod;
  firstMonthKey?: string;
  baseAmount: string;
  stages: AmountStage[];
  disabled?: boolean;
  onChangeStages: (next: AmountStage[]) => void;
}) {
  const { tr } = usePreferences();
  const effectiveFirstMonth =
    firstMonthKey ?? (prePeriod?.endDate ? prePeriod.endDate.slice(0, 7) : '2027-01');
  const [open, setOpen] = useState(false);
  const [effMonth, setEffMonth] = useState(() => addMonths(effectiveFirstMonth, 2));
  const [endMonth, setEndMonth] = useState<string>('');
  const [deltaDraft, setDeltaDraft] = useState('-500');
  const [reasonDraft, setReasonDraft] = useState(() => tr('社保/政策调整'));

  const impact =
    open && ledger && prePeriod && allEntries
      ? evaluateSalaryShiftImpact(
          ledger,
          prePeriod,
          allEntries,
          entry.id,
          deltaDraft || '0',
          effMonth || effectiveFirstMonth,
        )
      : null;

  const baseDec = D(baseAmount || '0');

  const handleApplyShift = () => {
    const delta = D(deltaDraft || '0');
    if (delta.isZero()) return;
    const fm = monthKeyToPeriodIndex(effectiveFirstMonth, effMonth || effectiveFirstMonth);
    const tm = endMonth
      ? Math.max(fm, monthKeyToPeriodIndex(effectiveFirstMonth, endMonth))
      : null;
    const nextAmt = Decimal.max(new Decimal(0), baseDec.plus(delta));
    const filtered = stages.filter((s) => s.fromMonth !== fm);
    const newStage: AmountStage = {
      id: `shift_${Date.now().toString(36)}`,
      fromMonth: fm,
      toMonth: tm,
      mode: 'fixed',
      amount: nextAmt.toFixed(2),
      label: reasonDraft.trim() || (delta.lt(0) ? '政策/降薪变动' : '调薪变动'),
    };
    const next: AmountStage[] = [...filtered, newStage].sort((a, b) => a.fromMonth - b.fromMonth);
    onChangeStages(next);
    setEndMonth('');
    setOpen(false);
  };

  const applyRatePreset = (ratePct: string, label: string) => {
    const fm = monthKeyToPeriodIndex(effectiveFirstMonth, effMonth || effectiveFirstMonth);
    const tm = endMonth
      ? Math.max(fm, monthKeyToPeriodIndex(effectiveFirstMonth, endMonth))
      : null;
    const filtered = stages.filter((s) => s.fromMonth !== fm);
    const newStage: AmountStage = {
      id: `shift_rate_${Date.now().toString(36)}`,
      fromMonth: fm,
      toMonth: tm,
      mode: 'rate',
      rate: ratePct,
      period: 'annual',
      label,
    };
    const next: AmountStage[] = [...filtered, newStage].sort((a, b) => a.fromMonth - b.fromMonth);
    onChangeStages(next);
    setEndMonth('');
    setOpen(false);
  };

  return (
    <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-white/85 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
          <span>薪资变动与调薪计划</span>
          {stages.length > 0 && (
            <span className="rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 tabular-nums dark:bg-teal-500/15 dark:text-teal-300">
              {`${stages.length} 阶段`}
            </span>
          )}
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="btn-press inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <Plus className="h-3 w-3" />
            <span>{open ? '收起' : '添加调薪 / 断档'}</span>
          </button>
        )}
      </div>

      {stages.length > 0 && (
        <div className="space-y-1 text-[11px] tabular-nums">
          {stages.map((st) => {
            const mk = periodIndexToMonthKey(effectiveFirstMonth, st.fromMonth);
            const endMk = st.toMonth ? periodIndexToMonthKey(effectiveFirstMonth, st.toMonth) : null;
            const rangeText = endMk ? `${mk} ~ ${endMk}` : `${mk} 起`;
            const desc =
              st.mode === 'fixed'
                ? D(st.amount ?? '0').isZero()
                  ? '停薪 ¥0'
                  : `月入 → ${fmtMoney(st.amount ?? '0')}`
                : `${D(st.rate ?? '0').gte(0) ? '+' : ''}${st.rate ?? '0'}%/${st.period === 'monthly' ? '月' : '年'}`;
            return (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-900"
              >
                <span className="truncate text-zinc-700 dark:text-zinc-200">
                  {`${rangeText} · ${st.label || '阶段变动'} · ${desc}`}
                </span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => onChangeStages(stages.filter((s) => s.id !== st.id))}
                    className="shrink-0 text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {open && !disabled && (
        <div className="space-y-2.5 border-t border-zinc-100 pt-2.5 text-[11px] dark:border-zinc-800">
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => {
                setDeltaDraft('-500');
                setReasonDraft(tr('社保/个税上调'));
              }}
              className="btn-press rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
            >
              社保上调 -¥500
            </button>
            <button
              type="button"
              onClick={() => {
                const cut = baseDec.mul('-0.15').div(50).round().mul(50).toFixed(0);
                setDeltaDraft(cut);
                setReasonDraft(tr('行业降薪 -15%'));
              }}
              className="btn-press rounded-md bg-rose-50 px-2 py-0.5 font-medium text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
            >
              降薪 -15%
            </button>
            <button
              type="button"
              onClick={() => {
                const bump = baseDec.mul('0.20').div(50).round().mul(50).toFixed(0);
                setDeltaDraft(`+${bump}`);
                setReasonDraft(tr('跳槽涨薪 +20%'));
              }}
              className="btn-press rounded-md bg-teal-50 px-2 py-0.5 font-medium text-teal-800 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30"
            >
              跳槽 +20%
            </button>
            <button
              type="button"
              onClick={() => {
                setDeltaDraft(`-${baseDec.toFixed(0)}`);
                setReasonDraft(tr('停薪/退休断档'));
              }}
              className="btn-press rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700"
            >
              停薪断档 ¥0
            </button>
            <button
              type="button"
              onClick={() => applyRatePreset('5', tr('年度普调 +5%/年'))}
              className="btn-press rounded-md bg-sky-50 px-2 py-0.5 font-medium text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30"
            >
              每年普调 +5%
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] text-zinc-400">生效月份（保留历史月）</span>
              <MonthPicker
                size="sm"
                value={effMonth}
                onChange={setEffMonth}
                className="mt-1 w-full"
              />
            </div>
            <div>
              <span className="text-[10px] text-zinc-400">结束月份（留空=长期）</span>
              <MonthPicker
                size="sm"
                clearable
                value={endMonth}
                onChange={setEndMonth}
                className="mt-1 w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10px] text-zinc-400">每月变动额（负=减少）</span>
              <input
                type="text"
                inputMode="decimal"
                value={deltaDraft}
                onChange={(e) => setDeltaDraft(e.target.value)}
                placeholder="-500 或 +1500"
                className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold tabular-nums focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-zinc-400">变动说明</span>
              <input
                type="text"
                value={reasonDraft}
                onChange={(e) => setReasonDraft(e.target.value)}
                placeholder="如：社保上调 / 调薪"
                className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>

          {impact && (
            <div
              className={`rounded-lg px-2.5 py-2 text-[11px] tabular-nums ${
                impact.triggersNewCashGap
                  ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/30'
                  : 'bg-zinc-50 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
              }`}
            >
              <div>
                {`${impact.effectiveMonthKey} 起月薪 → ${fmtMoney(impact.newMonthlyAmount)} · 最紧日 ${fmtDelta(impact.minAvailDelta)} · 期末净资产 ${fmtDelta(impact.finalNetWorthDelta)}`}
              </div>
              {impact.triggersNewCashGap && impact.firstNegativeDateAfter && (
                <div className="mt-0.5 font-semibold text-rose-600 dark:text-rose-300">
                  {`预警：此变动将导致 ${impact.firstNegativeDateAfter} 首次出现资金断层`}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleApplyShift}
            className="btn-press w-full rounded-lg bg-zinc-900 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            应用此薪资变动
          </button>
        </div>
      )}
    </div>
  );
}

/** Compact monthly fluctuation range picker (feeds directly into Monte Carlo cash volatility bands!) */
function FluctuationRangeControl({
  baseAmount,
  fluctuationPct,
  fluctuationMin,
  fluctuationMax,
  disabled,
  onChange,
}: {
  baseAmount?: string | null;
  fluctuationPct?: string | null;
  fluctuationMin?: string | null;
  fluctuationMax?: string | null;
  disabled?: boolean;
  onChange: (patch: {
    fluctuationPct: string | null;
    fluctuationMin: string | null;
    fluctuationMax: string | null;
  }) => void;
}) {
  const hasExplicitRange = Boolean(
    fluctuationMin && fluctuationMax && D(fluctuationMax).gt(D(fluctuationMin)),
  );
  const pctVal = !hasExplicitRange && fluctuationPct && D(fluctuationPct).gt(0) ? fluctuationPct : '';
  const summaryLabel = formatFluctuationSummary(fluctuationPct, fluctuationMin, fluctuationMax);

  const previewRange = (() => {
    if (hasExplicitRange) {
      return `${fmtMoney(fluctuationMin)} – ${fmtMoney(fluctuationMax)}`;
    }
    if (pctVal && baseAmount && D(baseAmount).gt(0)) {
      const base = D(baseAmount);
      const delta = base.mul(D(pctVal)).div(100);
      const lo = Decimal.max(new Decimal(0), base.minus(delta));
      const hi = base.plus(delta);
      return `${fmtMoney(lo.toFixed(2))} – ${fmtMoney(hi.toFixed(2))}`;
    }
    return null;
  })();

  return (
    <div className="space-y-2 rounded-xl border border-zinc-200/75 bg-white/80 p-3 dark:border-zinc-800 dark:bg-zinc-950/50">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-xs font-semibold text-zinc-700 sm:text-[11px] dark:text-zinc-200">
          月度波动范围（选填）
        </span>
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
            summaryLabel
              ? 'bg-violet-50 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300'
              : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
          }`}
        >
          {summaryLabel ?? '固定无波动'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 tabular-nums">
        {[
          { val: '', label: '固定' },
          { val: '5', label: '±5%' },
          { val: '10', label: '±10%' },
          { val: '15', label: '±15%' },
          { val: '20', label: '±20%' },
          { val: '30', label: '±30%' },
        ].map((chip) => {
          const active = !hasExplicitRange && pctVal === chip.val;
          return (
            <button
              key={chip.label}
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({
                  fluctuationPct: chip.val || null,
                  fluctuationMin: null,
                  fluctuationMax: null,
                })
              }
              className={`btn-press rounded-lg px-2 py-1 text-[11px] font-semibold ${
                active
                  ? 'bg-violet-600 text-white dark:bg-violet-500'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <label className="block">
          <span className="text-[10px] text-zinc-400">或自定义最低额</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            disabled={disabled}
            placeholder="最低"
            value={fluctuationMin ?? ''}
            onChange={(e) => {
              const v = e.target.value.trim();
              onChange({
                fluctuationPct: v || fluctuationMax ? null : fluctuationPct ?? null,
                fluctuationMin: v || null,
                fluctuationMax: fluctuationMax ?? null,
              });
            }}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-violet-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        <label className="block">
          <span className="text-[10px] text-zinc-400">自定义最高额</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            disabled={disabled}
            placeholder="最高"
            value={fluctuationMax ?? ''}
            onChange={(e) => {
              const v = e.target.value.trim();
              onChange({
                fluctuationPct: v || fluctuationMin ? null : fluctuationPct ?? null,
                fluctuationMin: fluctuationMin ?? null,
                fluctuationMax: v || null,
              });
            }}
            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-violet-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
      </div>

      <div className="text-[10px] leading-relaxed text-zinc-400 tabular-nums">
        {previewRange
          ? `预计波动区间 ${previewRange} · 自动联动主图「抗压」带`
          : '工资绩效/提成或浮动开支可设区间，自动接入主图「抗压」波动模拟'}
      </div>
    </div>
  );
}

/** Smoothly animates vertical height changes via ResizeObserver (zero first-frame flash) */
function SmoothHeightPanel({ children }: { children: ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  const [animated, setAnimated] = useState(false);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    setHeight(el.scrollHeight);
    const raf = requestAnimationFrame(() => setAnimated(true));
    if (typeof ResizeObserver === 'undefined') {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => {
      if (innerRef.current) {
        setHeight(innerRef.current.scrollHeight);
      }
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      style={{
        height: height === 'auto' ? 'auto' : `${height}px`,
        transition: animated
          ? 'height 240ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'none',
      }}
      className="overflow-hidden"
    >
      <div ref={innerRef}>{children}</div>
    </div>
  );
}

interface PrePeriodEditorProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  reserveEntry?: Entry | null;
  saving: boolean;
  disabled?: boolean;
  onUpdateLedger: (patch: Partial<Ledger>) => void;
  onUpdatePrePeriod: (patch: Partial<PrePeriod>) => void;
  onUpdateReserve?: (amount: string, checkFrom: string) => void;
  onClose: () => void;
}

export function PrePeriodEditor({
  ledger,
  prePeriod,
  reserveEntry,
  disabled,
  onUpdateLedger,
  onUpdatePrePeriod,
  onUpdateReserve,
  onClose,
}: PrePeriodEditorProps) {
  const { tr } = usePreferences();
  const reservePayload = reserveEntry?.payload as ReservePayload | undefined;
  const [startingCash, setStartingCash] = useState(ledger.startingCash);
  const [startDate, setStartDate] = useState(ledger.startDate);
  const [birthDate, setBirthDate] = useState(ledger.birthDate ?? '');
  const [horizonMonths, setHorizonMonths] = useState(String(ledger.horizonMonths));
  const [preEndDate, setPreEndDate] = useState(prePeriod.endDate);
  const [actualSpent, setActualSpent] = useState(prePeriod.actualSpent ?? '');
  const [reserveAmt, setReserveAmt] = useState(reservePayload?.amount ?? '');
  const [reserveCheckFrom, setReserveCheckFrom] = useState(
    reservePayload?.checkFrom ?? ledger.startDate,
  );
  const [notes, setNotes] = useState(prePeriod.notes);

  useEffect(() => {
    setStartingCash(ledger.startingCash);
    setStartDate(ledger.startDate);
    setBirthDate(ledger.birthDate ?? '');
    setHorizonMonths(String(ledger.horizonMonths));
  }, [ledger]);

  const birthAge = computeAgeFromBirthDate(birthDate);
  const todayIsoStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  useEffect(() => {
    setPreEndDate(prePeriod.endDate);
    setActualSpent(prePeriod.actualSpent ?? '');
    setNotes(prePeriod.notes);
  }, [prePeriod]);

  useEffect(() => {
    setReserveAmt(reservePayload?.amount ?? '');
    setReserveCheckFrom(reservePayload?.checkFrom ?? ledger.startDate);
  }, [reservePayload?.amount, reservePayload?.checkFrom, ledger.startDate]);

  const days = Math.max(1, diffDays(startDate, preEndDate));

  return (
    <div className="flex h-full flex-col bg-[var(--surface)]">
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
        <h3 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
          账本基准与备用金
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-5 w-5 sm:h-4 sm:w-4" />
        </button>
      </div>

      <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 pb-12 text-sm sm:pb-5 sm:text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div className="block">
            <span className="text-zinc-500">起算日期</span>
            <DatePicker
              disabled={disabled}
              value={startDate}
              onChange={(v) => {
                setStartDate(v);
                onUpdateLedger({ startDate: v });
                onUpdatePrePeriod({ startDate: v });
              }}
              className="mt-1.5 w-full"
            />
          </div>
          <label className="block">
            <span className="text-zinc-500">起算现金</span>
            <MoneyMathInput
              disabled={disabled}
              value={startingCash}
              onValueChange={setStartingCash}
              onCommit={(v) => {
                if (v !== ledger.startingCash && v !== '') {
                  onUpdateLedger({ startingCash: v });
                }
              }}
              wrapperClassName="mt-1.5"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base font-semibold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
        </div>

        {/* Owner Birth Date (Optional — automatically drives age & retirement milestones) */}
        <div className="rounded-xl bg-sky-50/55 p-3.5 space-y-2 dark:bg-sky-500/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              出生年月日（选填）
            </span>
            {birthAge !== null ? (
              <span className="rounded-full bg-sky-100/90 px-2 py-0.5 text-[11px] font-semibold text-sky-800 tabular-nums dark:bg-sky-500/20 dark:text-sky-300">
                {`当前 ${birthAge} 岁 · 自动同步退休节点`}
              </span>
            ) : (
              <span className="text-[11px] text-zinc-400">
                未设置（默认按 28 岁推算退休）
              </span>
            )}
          </div>
          <DatePicker
            disabled={disabled}
            clearable
            defaultViewYear={1998}
            maxDate={todayIsoStr}
            placeholder={tr('选择出生年月日（如 1998-06-15）')}
            value={birthDate}
            onChange={(v) => {
              setBirthDate(v);
              onUpdateLedger({ birthDate: v || null });
            }}
            className="w-full"
          />
        </div>

        <div className="rounded-xl bg-zinc-50 p-4 space-y-3 dark:bg-zinc-900/70">
          <div className="font-semibold text-zinc-800 dark:text-zinc-200">
            {`过渡期（起算至首薪日，共 ${days} 天）`}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="block">
              <span className="text-zinc-500">首个发薪日</span>
              <DatePicker
                disabled={disabled}
                value={preEndDate}
                onChange={(v) => {
                  setPreEndDate(v);
                  onUpdatePrePeriod({ endDate: v });
                }}
                className="mt-1.5 w-full"
              />
            </div>
            <label className="block">
              <span className="text-zinc-500">过渡期日常花费</span>
              <MoneyMathInput
                disabled={disabled}
                placeholder="0"
                value={actualSpent}
                onValueChange={setActualSpent}
                onCommit={(v) => {
                  const next = v.trim() === '' ? null : v.trim();
                  if (next !== prePeriod.actualSpent) onUpdatePrePeriod({ actualSpent: next });
                }}
                wrapperClassName="mt-1.5"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base font-semibold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>
        </div>

        {onUpdateReserve && (
          <div className="rounded-xl bg-amber-50/60 p-4 space-y-3 dark:bg-amber-500/10">
            <div className="font-semibold text-zinc-800 dark:text-zinc-200">
              应急备用金（账户安全底线）
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-zinc-500">锁定金额</span>
                <MoneyMathInput
                  placeholder="0"
                  disabled={disabled}
                  value={reserveAmt}
                  onValueChange={setReserveAmt}
                  onCommit={(v) => onUpdateReserve(v.trim() || '0', reserveCheckFrom)}
                  wrapperClassName="mt-1.5"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base font-semibold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
              <div className="block">
                <span className="text-zinc-500">底线起始日</span>
                <DatePicker
                  disabled={disabled}
                  value={reserveCheckFrom}
                  onChange={(v) => {
                    setReserveCheckFrom(v);
                    onUpdateReserve(reserveAmt.trim() || '0', v);
                  }}
                  className="mt-1.5 w-full"
                />
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2.5 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              推演周期（6–1200 个月）
            </span>
            <span className="text-xs text-zinc-400 tabular-nums">
              {Number(horizonMonths) >= 12 && Number(horizonMonths) % 12 === 0
                ? `${Number(horizonMonths) / 12} 年`
                : `${horizonMonths} 个月`}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[6, 12, 24, 36, 60, 120, 180, 240, 360, 600, 1200].map((m) => (
              <button
                key={m}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setHorizonMonths(String(m));
                  onUpdateLedger({ horizonMonths: m });
                }}
                className={`btn-press rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums ${
                  Number(horizonMonths) === m
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800'
                }`}
              >
                {m >= 12 && m % 12 === 0 ? `${m / 12}年` : `${m}月`}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="block">
              <span className="text-zinc-500">自定义月数</span>
              <input
                type="number"
                min={6}
                max={1200}
                disabled={disabled}
                value={horizonMonths}
                onChange={(e) => setHorizonMonths(e.target.value)}
                onBlur={() => {
                  const n = Math.max(6, Math.min(1200, Math.round(Number(horizonMonths) || 24)));
                  setHorizonMonths(String(n));
                  if (n !== ledger.horizonMonths) {
                    onUpdateLedger({ horizonMonths: n });
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                  disabled={disabled}
                  checked={ledger.cashAdvanceConfig.enabled}
                  onChange={(e) =>
                    onUpdateLedger({
                      cashAdvanceConfig: {
                        ...ledger.cashAdvanceConfig,
                        enabled: e.target.checked,
                      },
                    })
                  }
                />
                <span>缺口自动取现</span>
              </label>
            </div>
          </div>
        </div>

        <label className="block">
          <span className="text-zinc-500">备注</span>
          <textarea
            rows={2}
            disabled={disabled}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => {
              if (notes !== prePeriod.notes) onUpdatePrePeriod({ notes });
            }}
            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
      </div>
    </div>
  );
}

interface EntryEditorProps {
  entry: Entry;
  allEntries?: Entry[];
  firstMonthKey?: string;
  monthKeys?: string[];
  ledger?: Ledger;
  prePeriod?: PrePeriod;
  runSummary?: RunSummary | null;
  saving: boolean;
  disabled?: boolean;
  getEntrySensitivity?: (entryId: string) => SensitivityResult | null;
  getEarlySettlement?: (
    financingEntryId: string,
    targetMonthKey: string,
  ) => EarlySettlementQuote | null;
  onUpdateEntry: (
    entryId: string,
    patch: Partial<Omit<Entry, 'payload'>> & { payload?: Record<string, unknown> },
    immediate?: boolean,
  ) => void;
  onCloneEntry: (entry: Entry) => void;
  onDeleteEntry?: (entry: Entry) => void;
  onClose: () => void;
}

export function EntryEditor({
  entry,
  allEntries,
  firstMonthKey,
  monthKeys = [],
  ledger,
  prePeriod,
  runSummary,
  disabled,
  getEntrySensitivity,
  getEarlySettlement,
  onUpdateEntry,
  onCloneEntry,
  onDeleteEntry,
  onClose,
}: EntryEditorProps) {
  const [name, setName] = useState(entry.name);
  const [source, setSource] = useState(entry.source);
  const [notes, setNotes] = useState(entry.notes);
  const [effectiveDate, setEffectiveDate] = useState(entry.effectiveDate ?? '');
  const [endDate, setEndDate] = useState(entry.endDate ?? '');
  const [altAmount, setAltAmount] = useState(entry.altAmount ?? '');
  const [payload, setPayload] = useState<Record<string, unknown>>(
    structuredClone(entry.payload as unknown as Record<string, unknown>),
  );
  const [newOverrideMonth, setNewOverrideMonth] = useState(firstMonthKey || '2027-02');
  const [newOverrideVal, setNewOverrideVal] = useState('');
  const [settleTestMonth, setSettleTestMonth] = useState(
    monthKeys[Math.min(5, Math.max(0, monthKeys.length - 1))] || firstMonthKey || '2027-06',
  );
  const [mortPrepayTestAmt, setMortPrepayTestAmt] = useState('100000');
  const [showInsightPanel, setShowInsightPanel] = useState(false);

  // Capture opening-time baseline summary for sticky bottom Live Impact Preview Bar
  const baselineRef = useRef<{
    entryId: string;
    minAvail: string;
    finalNetWorth: string;
  } | null>(null);
  if (runSummary && (!baselineRef.current || baselineRef.current.entryId !== entry.id)) {
    baselineRef.current = {
      entryId: entry.id,
      minAvail: runSummary.globalMinAvailableBuffer,
      finalNetWorth: runSummary.finalNetWorth ?? runSummary.finalBalance,
    };
  }

  useEffect(() => {
    setName(entry.name);
    setSource(entry.source);
    setNotes(entry.notes);
    setEffectiveDate(entry.effectiveDate ?? '');
    setEndDate(entry.endDate ?? '');
    setAltAmount(entry.altAmount ?? '');
    setPayload(structuredClone(entry.payload as unknown as Record<string, unknown>));
  }, [entry]);

  const patchPayload = (delta: Record<string, unknown>) => {
    const next = { ...payload, ...delta };
    setPayload(next);
    onUpdateEntry(entry.id, { payload: next }, true);
  };

  const meta = ENTRY_KIND_META[entry.kind];
  const branchMode: EntryBranchMode = resolveEntryBranchMode(entry);
  const prob = entry.probability ?? 100;
  const fallbackMonth = firstMonthKey || new Date().toISOString().slice(0, 7);

  const previewEntry: Entry = {
    ...entry,
    payload: payload as unknown as Entry['payload'],
  };

  const liveDelta = (() => {
    if (!runSummary || !baselineRef.current) return null;
    const minDelta = D(runSummary.globalMinAvailableBuffer).minus(D(baselineRef.current.minAvail));
    const nwNow = runSummary.finalNetWorth ?? runSummary.finalBalance;
    const nwDelta = D(nwNow).minus(D(baselineRef.current.finalNetWorth));
    if (minDelta.abs().lt(0.01) && nwDelta.abs().lt(0.01)) return null;
    return {
      minNow: runSummary.globalMinAvailableBuffer,
      minDelta,
      nwNow,
      nwDelta,
    };
  })();

  return (
    <div className="flex h-full flex-col bg-[var(--surface)]">
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 sm:text-[10px] dark:bg-zinc-800 dark:text-zinc-300">
            {meta.short}
          </span>
          <h3 className="truncate text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
            {entry.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-5 w-5 sm:h-4 sm:w-4" />
        </button>
      </div>

      <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 pb-12 text-sm sm:pb-5 sm:text-xs">
        {/* Quick Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onCloneEntry(entry)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-100 sm:text-[11px] dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <Copy className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> 复制
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onUpdateEntry(entry.id, { isActive: !entry.isActive }, true)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs sm:text-[11px] ${
                entry.isActive
                  ? 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  : 'bg-teal-600 text-white font-semibold hover:bg-teal-700'
              }`}
            >
              {entry.isActive ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> 停用
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> 恢复启用
                </>
              )}
            </button>
          </div>
          {onDeleteEntry && !disabled && (
            <button
              type="button"
              onClick={() => onDeleteEntry(entry)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 sm:text-[11px] dark:hover:bg-rose-950/50"
            >
              <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> 删除
            </button>
          )}
        </div>

        {/* Optional Plan Group Assignment (visible whenever ledger has planGroups) */}
        {(ledger?.planGroups ?? []).length > 0 && entry.kind !== 'reserve' && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-900/65">
            <span className="shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              归属规划组
            </span>
            <Select
              size="sm"
              variant="bordered"
              disabled={disabled}
              className="w-[196px]"
              value={entry.groupId ?? ''}
              onChange={(v) => onUpdateEntry(entry.id, { groupId: v || null }, true)}
              options={[
                { value: '', label: '基础生活（不分组）' },
                ...(ledger?.planGroups ?? []).map((g) => ({
                  value: g.id,
                  label: g.enabled ? g.name : `${g.name}（已暂停）`,
                })),
              ]}
            />
          </div>
        )}

        {/* 3-Way Branch Mode Card: Certain / Choice (Do vs Skip) / Probability */}
        {entry.kind !== 'reserve' && (
          <div className="rounded-xl bg-zinc-50 p-4 space-y-2.5 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                <GitBranch className="h-4 w-4 text-teal-700 sm:h-3.5 sm:w-3.5 dark:text-teal-400" />
                <span>分支模式</span>
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                  branchMode === 'choice'
                    ? 'bg-violet-50 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300'
                    : branchMode === 'probability'
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                      : 'bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {branchMode === 'choice'
                  ? '做与不做 · 抉择'
                  : branchMode === 'probability'
                    ? `${prob}% 概率分支`
                    : '100% 确定'}
              </span>
            </div>

            <SegmentedTabs
              variant="grid"
              value={branchMode}
              onChange={(nextMode) => {
                if (disabled) return;
                if (nextMode === 'certain') {
                  onUpdateEntry(
                    entry.id,
                    { branchMode: 'certain', probability: 100, confirmedStatus: 'confirmed' },
                    true,
                  );
                } else if (nextMode === 'choice') {
                  onUpdateEntry(
                    entry.id,
                    { branchMode: 'choice', probability: 50, confirmedStatus: 'assumed' },
                    true,
                  );
                } else {
                  const nextP = prob >= 100 || prob <= 0 ? 50 : prob;
                  onUpdateEntry(
                    entry.id,
                    { branchMode: 'probability', probability: nextP, confirmedStatus: 'assumed' },
                    true,
                  );
                }
              }}
              items={[
                {
                  id: 'certain',
                  label: '确定发生',
                  activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                  activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                },
                {
                  id: 'choice',
                  label: '做 / 不做',
                  activeClass: 'bg-violet-600 shadow-2xs dark:bg-violet-500',
                  activeTextClass: 'text-white',
                },
                {
                  id: 'probability',
                  label: '概率事件',
                  activeClass: 'bg-teal-600 shadow-2xs dark:bg-teal-500',
                  activeTextClass: 'text-white',
                },
              ]}
            />

            {branchMode === 'choice' && (
              <div className="rounded-lg bg-violet-50/75 px-3 py-2 text-[11px] leading-relaxed text-violet-900 dark:bg-violet-500/15 dark:text-violet-200">
                适合自主决定的选项（如买不买车、接不接项目）。系统将并行算出「做」与「不做」两条完整轨迹与差额，不做 50% 混合平均。
              </div>
            )}

            {branchMode === 'probability' && (
              <ProbabilitySlider
                value={prob}
                disabled={disabled}
                onChange={(next) =>
                  onUpdateEntry(
                    entry.id,
                    {
                      branchMode: next >= 100 ? 'certain' : 'probability',
                      probability: next,
                      confirmedStatus: next >= 100 ? 'confirmed' : 'assumed',
                    },
                    true,
                  )
                }
              />
            )}

            {branchMode !== 'certain' && (
              <label className="block pt-1">
                <span className="text-xs text-zinc-500 sm:text-[11px]">
                  {branchMode === 'choice'
                    ? '不做时的替代金额（默认 ¥0）'
                    : '未发生时的备选金额（默认 ¥0）'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0"
                  disabled={disabled}
                  value={altAmount}
                  onChange={(e) => setAltAmount(e.target.value)}
                  onBlur={() =>
                    onUpdateEntry(
                      entry.id,
                      { altAmount: altAmount.trim() === '' ? null : altAmount.trim() },
                      true,
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
            )}
          </div>
        )}

        {/* Live In-Drawer Trajectory Mini Sparkline */}
        {ledger && prePeriod && entry.kind !== 'reserve' && (
          <EntryMiniSparkline
            entry={previewEntry}
            ledger={ledger}
            prePeriod={prePeriod}
            allEntries={allEntries}
          />
        )}

        {/* Kind-specific Core Fields */}
        {entry.kind === 'income' && (() => {
          const p = payload as unknown as IncomePayload;
          const overrides = p.monthlyOverrides ?? {};
          const unifiedStages = normalizeAmountStages(p.amountStages, p.growthStages);
          const hasAdvanced =
            Object.keys(overrides).length > 0 ||
            Boolean(p.startMonth || p.endMonth);
          return (
            <div className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <div>
                <div className="mb-1.5 text-zinc-500">收入类型</div>
                <Select
                  size="md"
                  variant="bordered"
                  className="w-full"
                  disabled={disabled}
                  value={p.subKind || 'salary'}
                  onChange={(v) => patchPayload({ subKind: v })}
                  options={INCOME_SUBKIND_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">基础金额</span>
                  <MoneyMathInput
                    disabled={disabled}
                    value={p.amount ?? ''}
                    onValueChange={(v) => patchPayload({ amount: v === '' ? null : v })}
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div>
                  <div className="mb-1.5 text-zinc-500">入账周期</div>
                  <Select
                    size="md"
                    variant="bordered"
                    className="w-full"
                    disabled={disabled}
                    value={p.frequency}
                    onChange={(v) => patchPayload({ frequency: v })}
                    options={[
                      { value: 'monthly', label: '每月入账' },
                      { value: 'quarterly', label: '每季入账' },
                      { value: 'yearly', label: '每年入账' },
                      { value: 'once', label: '单次入账' },
                    ]}
                  />
                </div>
              </div>

              {p.frequency !== 'once' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {p.frequency === 'yearly' ? (
                      <label className="block">
                        <span className="text-zinc-500">每年几月发放 (1–12)</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={12}
                          disabled={disabled}
                          value={p.payMonth ?? 12}
                          onChange={(e) =>
                            patchPayload({
                              payMonth: Math.max(1, Math.min(12, Number(e.target.value) || 12)),
                            })
                          }
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    ) : p.frequency === 'quarterly' ? (
                      <label className="block">
                        <span className="text-zinc-500">季度首月 (1=1/4/7/10月, 3=3/6/9/12月)</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={3}
                          disabled={disabled}
                          value={p.payMonth ?? 3}
                          onChange={(e) =>
                            patchPayload({
                              payMonth: Math.max(1, Math.min(3, Number(e.target.value) || 3)),
                            })
                          }
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    ) : null}
                    <label className="block">
                      <span className="text-zinc-500">入账日</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={31}
                        disabled={disabled}
                        value={p.dayOfMonth ?? 5}
                        onChange={(e) =>
                          patchPayload({ dayOfMonth: Number(e.target.value) || 5 })
                        }
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>

                  <FluctuationRangeControl
                    baseAmount={p.amount}
                    fluctuationPct={p.fluctuationPct}
                    fluctuationMin={p.fluctuationMin}
                    fluctuationMax={p.fluctuationMax}
                    disabled={disabled}
                    onChange={(patch) => patchPayload(patch)}
                  />

                  <SalaryShiftQuickPanel
                    entry={entry}
                    allEntries={allEntries}
                    ledger={ledger}
                    prePeriod={prePeriod}
                    firstMonthKey={firstMonthKey}
                    baseAmount={p.amount ?? '0'}
                    stages={unifiedStages}
                    disabled={disabled}
                    onChangeStages={(next) =>
                      patchPayload({ amountStages: next, growthStages: undefined })
                    }
                  />

                  <AdvancedPlanSection
                    title="进阶规划（起止月份 / 单月覆写）"
                    badge={
                      Object.keys(overrides).length > 0
                        ? `${Object.keys(overrides).length} 覆写`
                        : p.startMonth || p.endMonth
                          ? '已设区间'
                          : null
                    }
                    defaultOpen={hasAdvanced}
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="block">
                        <span className="text-[11px] text-zinc-500">起效月份（选填）</span>
                        <MonthPicker
                          size="sm"
                          clearable
                          disabled={disabled}
                          value={p.startMonth ?? ''}
                          onChange={(v) => patchPayload({ startMonth: v || null })}
                          className="mt-1 w-full"
                        />
                      </div>
                      <div className="block">
                        <span className="text-[11px] text-zinc-500">终止月份（选填）</span>
                        <MonthPicker
                          size="sm"
                          clearable
                          disabled={disabled}
                          value={p.endMonth ?? ''}
                          onChange={(v) => patchPayload({ endMonth: v || null })}
                          className="mt-1 w-full"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800">
                      <div className="text-[11px] font-semibold text-zinc-500">
                        指定单月金额覆写
                      </div>
                      {Object.entries(overrides).map(([mk, val]) => (
                        <div key={mk} className="flex items-center gap-2">
                          <span className="w-18 font-mono text-zinc-500">{mk}</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            disabled={disabled}
                            value={val}
                            onChange={(e) =>
                              patchPayload({
                                monthlyOverrides: { ...overrides, [mk]: e.target.value },
                              })
                            }
                            className="w-24 rounded-lg border border-zinc-200 bg-white px-2 py-1 tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                          />
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              const copy = { ...overrides };
                              delete copy[mk];
                              patchPayload({ monthlyOverrides: copy });
                            }}
                            className="rounded p-1 text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <div className="flex items-center gap-1.5 pt-1">
                        <MonthPicker
                          size="xs"
                          disabled={disabled}
                          value={newOverrideMonth}
                          onChange={setNewOverrideMonth}
                          className="w-28"
                        />
                        <input
                          type="number"
                          inputMode="decimal"
                          placeholder="金额"
                          disabled={disabled}
                          value={newOverrideVal}
                          onChange={(e) => setNewOverrideVal(e.target.value)}
                          className="w-20 rounded-lg border border-zinc-200 bg-white px-2 py-1 tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            if (!newOverrideMonth || !newOverrideVal) return;
                            patchPayload({
                              monthlyOverrides: {
                                ...overrides,
                                [newOverrideMonth]: newOverrideVal,
                              },
                            });
                            setNewOverrideVal('');
                          }}
                          className="inline-flex items-center gap-0.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] text-white dark:bg-zinc-100 dark:text-zinc-900"
                        >
                          <Plus className="h-3 w-3" /> 添加
                        </button>
                      </div>
                    </div>
                  </AdvancedPlanSection>
                </>
              ) : (
                <div className="block">
                  <span className="text-zinc-500">到账日期</span>
                  <DatePicker
                    disabled={disabled}
                    value={p.date ?? `${fallbackMonth}-05`}
                    onChange={(v) => patchPayload({ date: v })}
                    className="mt-1.5 w-full"
                  />
                </div>
              )}
            </div>
          );
        })()}

        {entry.kind === 'liability' && (() => {
          const p = payload as unknown as LiabilityPayload;
          const payStages = p.paymentStages ?? [];
          const preps = p.prepayments ?? [];
          const totalRemaining =
            p.monthly && p.remainingPeriods
              ? D(p.monthly).mul(Math.max(0, p.remainingPeriods)).toFixed(2)
              : null;
          return (
            <div className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">每期月供</span>
                  <MoneyMathInput
                    disabled={disabled}
                    value={p.monthly ?? ''}
                    onValueChange={(v) => patchPayload({ monthly: v === '' ? null : v })}
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-zinc-500">剩余期数</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={360}
                    disabled={disabled}
                    value={p.remainingPeriods ?? ''}
                    onChange={(e) =>
                      patchPayload({
                        remainingPeriods:
                          e.target.value === '' ? null : Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>
              {totalRemaining && (
                <div className="flex items-center justify-between rounded-lg bg-rose-50/75 px-3 py-2 text-[11px] tabular-nums text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">
                  <span>剩余总待还估算</span>
                  <span className="font-bold">{fmtMoney(totalRemaining)}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="block">
                  <span className="text-zinc-500">首期扣款月</span>
                  <MonthPicker
                    disabled={disabled}
                    value={p.startMonth}
                    onChange={(v) => patchPayload({ startMonth: v })}
                    className="mt-1.5 w-full"
                  />
                </div>
                <label className="block">
                  <span className="text-zinc-500">每月扣款日</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={31}
                    disabled={disabled}
                    value={p.dayOfMonth ?? 5}
                    onChange={(e) =>
                      patchPayload({ dayOfMonth: Number(e.target.value) || 5 })
                    }
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-zinc-500">机构 / 信用卡（选填）</span>
                <input
                  type="text"
                  placeholder="如：招行信用卡 / 房贷 / 花呗"
                  disabled={disabled}
                  value={p.institution ?? ''}
                  onChange={(e) => patchPayload({ institution: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>

              <AdvancedPlanSection
                title="进阶规划（专业房贷本息 / LPR / 提前还本 / 阶段月供）"
                badge={
                  [
                    p.principalBalance && D(p.principalBalance).gt(0) ? '本息精算' : '',
                    (p.rateStages?.length ?? 0) > 0 ? 'LPR分段' : '',
                    preps.length > 0 ? `${preps.length} 次还本` : '',
                    payStages.length > 0 ? `${payStages.length} 阶段` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || null
                }
                defaultOpen={
                  preps.length > 0 ||
                  payStages.length > 0 ||
                  Boolean(p.principalBalance && D(p.principalBalance).gt(0))
                }
              >
                {/* Pro Mortgage Amortization Block (Optional: Principal + APR + Equal Principal/Installment + Housing Fund Offset + LPR!) */}
                <div className="space-y-2.5 rounded-lg border border-indigo-200/70 bg-indigo-50/35 p-3 dark:border-indigo-500/25 dark:bg-indigo-500/8">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
                      房贷 / 贷款本息精算（选填 · 填剩余本金即启用）
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10px] text-zinc-500">剩余本金 (¥)</span>
                      <MoneyMathInput
                        showMathBar={false}
                        disabled={disabled}
                        placeholder="留空=按上方固定月供"
                        value={p.principalBalance ?? ''}
                        onValueChange={(v) => patchPayload({ principalBalance: v === '' ? null : v })}
                        wrapperClassName="mt-1"
                        className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-zinc-500">年化利率 APR (%)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.05"
                        disabled={disabled}
                        placeholder="如 3.6"
                        value={p.annualRatePct ?? ''}
                        onChange={(e) => patchPayload({ annualRatePct: e.target.value || null })}
                        className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>

                  {p.principalBalance && D(p.principalBalance).gt(0) && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-zinc-500">还款方式</span>
                          <Select
                            size="sm"
                            variant="bordered"
                            disabled={disabled}
                            className="mt-1 w-full"
                            value={p.repaymentMethod ?? 'equal_installment'}
                            onChange={(v) => patchPayload({ repaymentMethod: v })}
                            options={[
                              { value: 'equal_installment', label: '等额本息' },
                              { value: 'equal_principal', label: '等额本金（月供递减）' },
                            ]}
                          />
                        </div>
                        <label className="block">
                          <span className="text-[10px] text-zinc-500">公积金月冲抵 (¥)</span>
                          <MoneyMathInput
                            showMathBar={false}
                            disabled={disabled}
                            placeholder="0"
                            value={p.housingFundOffsetMonthly ?? ''}
                            onValueChange={(v) =>
                              patchPayload({ housingFundOffsetMonthly: v === '' ? null : v })
                            }
                            wrapperClassName="mt-1"
                            className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      </div>

                      <RateStagesEditor
                        stages={p.rateStages ?? []}
                        disabled={disabled}
                        defaultRate={p.annualRatePct || '3.1'}
                        title="LPR 利率分段调整（选填）"
                        emptyHint="默认按上方单一利率；如预计 LPR 下调可添加新阶段利率"
                        onChange={(next) => patchPayload({ rateStages: next })}
                      />

                      {/* Live Shorten-Term vs Reduce-Payment Prepayment Comparator */}
                      {(() => {
                        const cmp = compareMortgagePrepaymentModes(p, mortPrepayTestAmt);
                        return (
                          <div className="space-y-2 rounded-lg bg-white/85 p-2.5 text-[11px] tabular-nums dark:bg-zinc-950/60">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                                提前还本「缩期 vs 减月供」对比
                              </span>
                              <input
                                type="number"
                                step="10000"
                                value={mortPrepayTestAmt}
                                onChange={(e) => setMortPrepayTestAmt(e.target.value)}
                                className="h-6 w-24 rounded border border-zinc-200 bg-white px-1.5 text-right text-[11px] font-bold dark:border-zinc-700 dark:bg-zinc-900"
                              />
                            </div>
                            {cmp && (
                              <div className="grid grid-cols-2 gap-2 text-[10px]">
                                <div className="rounded-lg bg-teal-50/75 p-2 dark:bg-teal-500/12">
                                  <div className="font-bold text-teal-800 dark:text-teal-300">缩短年限（更省息）</div>
                                  <div className="mt-0.5 text-zinc-600 dark:text-zinc-300">
                                    {`省息 ${fmtCompactMoney(cmp.shortenTerm.interestSaved)} · 少还 ${cmp.shortenTerm.monthsSaved} 期`}
                                  </div>
                                </div>
                                <div className="rounded-lg bg-sky-50/75 p-2 dark:bg-sky-500/12">
                                  <div className="font-bold text-sky-800 dark:text-sky-300">减少月供（现金流更松）</div>
                                  <div className="mt-0.5 text-zinc-600 dark:text-zinc-300">
                                    {`月供 -${fmtMoney(cmp.reducePayment.monthlyReduction)} · 省息 ${fmtCompactMoney(cmp.reducePayment.interestSaved)}`}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>

                <AmountStagesEditor
                  stages={payStages}
                  baseAmount={p.monthly ?? '3000'}
                  firstMonthKey={p.startMonth || fallbackMonth}
                  disabled={disabled}
                  title="阶段月供变化（如 LPR 重定价 / 宽限期）"
                  emptyHint="默认各期月供一致；房贷/车贷利率调整时可设阶段月供"
                  presets={LIABILITY_STAGE_PRESETS}
                  onChange={(next) => patchPayload({ paymentStages: next })}
                />
                <LiabilityPrepaymentsEditor
                  prepayments={preps}
                  firstMonthKey={fallbackMonth}
                  disabled={disabled}
                  onChange={(next) => patchPayload({ prepayments: next })}
                />
              </AdvancedPlanSection>
            </div>
          );
        })()}

        {entry.kind === 'recurring' && (() => {
          const p = payload as unknown as RecurringPayload;
          const freq = p.frequency ?? 'monthly';
          const unifiedStages = normalizeAmountStages(p.amountStages, p.growthStages);
          const hasAdvanced =
            unifiedStages.length > 0 ||
            Boolean(p.adjustWithInflation) ||
            Boolean(p.startMonth || p.endMonth);
          return (
            <div className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <div>
                <div className="mb-1.5 text-zinc-500">支出分类</div>
                <Select
                  size="md"
                  variant="bordered"
                  className="w-full"
                  disabled={disabled}
                  value={p.subKind ?? 'other'}
                  onChange={(v) => patchPayload({ subKind: v })}
                  options={RECURRING_SUBKIND_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
              </div>
              {p.subKind === 'living' && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      patchPayload({ tierMode: 'low', amount: p.lowTierAmount ?? '1400' })
                    }
                    className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
                      p.tierMode === 'low'
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                    }`}
                  >
                    低档 {fmtMoney(p.lowTierAmount ?? '1400')}
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      patchPayload({ tierMode: 'high', amount: p.highTierAmount ?? '2100' })
                    }
                    className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
                      p.tierMode === 'high'
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                    }`}
                  >
                    高档 {fmtMoney(p.highTierAmount ?? '2100')}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">
                    {freq === 'yearly' ? '每年金额' : freq === 'quarterly' ? '每季金额' : '每月金额'}
                  </span>
                  <MoneyMathInput
                    disabled={disabled}
                    value={p.amount ?? ''}
                    onValueChange={(v) => {
                      const val = v === '' ? null : v;
                      patchPayload({
                        amount: val,
                        ...(p.tierMode === 'low' ? { lowTierAmount: val } : {}),
                        ...(p.tierMode === 'high' ? { highTierAmount: val } : {}),
                      });
                    }}
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div>
                  <div className="mb-1.5 text-zinc-500">扣款周期</div>
                  <Select
                    size="md"
                    variant="bordered"
                    className="w-full"
                    disabled={disabled}
                    value={freq}
                    onChange={(v) => patchPayload({ frequency: v })}
                    options={[
                      { value: 'monthly', label: '每月扣款' },
                      { value: 'quarterly', label: '每季扣款' },
                      { value: 'yearly', label: '每年扣款' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {freq === 'yearly' ? (
                  <label className="block">
                    <span className="text-zinc-500">每年几月扣款 (1–12)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={12}
                      disabled={disabled}
                      value={p.chargeMonth ?? 1}
                      onChange={(e) =>
                        patchPayload({
                          chargeMonth: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                ) : freq === 'quarterly' ? (
                  <label className="block">
                    <span className="text-zinc-500">季度首月 (1–3)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={3}
                      disabled={disabled}
                      value={p.chargeMonth ?? 1}
                      onChange={(e) =>
                        patchPayload({
                          chargeMonth: Math.max(1, Math.min(3, Number(e.target.value) || 1)),
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                ) : null}
                <label className="block">
                  <span className="text-zinc-500">扣款日</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={31}
                    disabled={disabled}
                    value={p.dayOfMonth ?? 5}
                    onChange={(e) =>
                      patchPayload({ dayOfMonth: Number(e.target.value) || 5 })
                    }
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>

              <FluctuationRangeControl
                baseAmount={p.amount}
                fluctuationPct={p.fluctuationPct}
                fluctuationMin={p.fluctuationMin}
                fluctuationMax={p.fluctuationMax}
                disabled={disabled}
                onChange={(patch) => patchPayload(patch)}
              />

              <AdvancedPlanSection
                title="进阶规划（阶段调价 / 通胀联动 / 起止月）"
                badge={
                  unifiedStages.length > 0
                    ? `${unifiedStages.length} 阶段`
                    : p.adjustWithInflation
                      ? `通胀 +${p.inflationRateAnnual ?? '2.5'}%`
                      : null
                }
                defaultOpen={hasAdvanced}
              >
                <AmountStagesEditor
                  stages={unifiedStages}
                  baseAmount={p.amount ?? '2000'}
                  firstMonthKey={p.startMonth || fallbackMonth}
                  disabled={disabled}
                  title="分阶段金额 / 涨跌幅（如房租续约、育儿阶段）"
                  emptyHint="可设固定阶梯金额（0 即归零停付）或按比例随通胀增长"
                  presets={RECURRING_STAGE_PRESETS}
                  onChange={(next) =>
                    patchPayload({
                      amountStages: next,
                      growthStages: undefined,
                      adjustWithInflation: next.length > 0 ? false : p.adjustWithInflation,
                    })
                  }
                />

                {unifiedStages.length === 0 && (
                  <div className="flex items-center justify-between gap-2 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-teal-600"
                        disabled={disabled}
                        checked={Boolean(p.adjustWithInflation)}
                        onChange={(e) =>
                          patchPayload({
                            adjustWithInflation: e.target.checked,
                            inflationRateAnnual: p.inflationRateAnnual || '2.5',
                          })
                        }
                      />
                      <span>每年按通胀自动上调</span>
                    </label>
                    {p.adjustWithInflation && (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          disabled={disabled}
                          value={p.inflationRateAnnual ?? '2.5'}
                          onChange={(e) =>
                            patchPayload({ inflationRateAnnual: e.target.value || '2.5' })
                          }
                          className="w-16 rounded-md border border-zinc-200 bg-white px-2 py-1 text-right text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <span className="text-[11px] text-zinc-400">%/年</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
                  <div className="block">
                    <span className="text-[11px] text-zinc-500">起效月份（选填）</span>
                    <MonthPicker
                      size="sm"
                      clearable
                      disabled={disabled}
                      value={p.startMonth ?? ''}
                      onChange={(v) => patchPayload({ startMonth: v || null })}
                      className="mt-1 w-full"
                    />
                  </div>
                  <div className="block">
                    <span className="text-[11px] text-zinc-500">终止月份（选填）</span>
                    <MonthPicker
                      size="sm"
                      clearable
                      disabled={disabled}
                      value={p.endMonth ?? ''}
                      onChange={(v) => patchPayload({ endMonth: v || null })}
                      className="mt-1 w-full"
                    />
                  </div>
                </div>
              </AdvancedPlanSection>
            </div>
          );
        })()}

        {entry.kind === 'oneoff' && (() => {
          const p = payload as unknown as OneoffPayload;
          const milestones = p.milestones ?? [];
          const computedDefaultRepay = (() => {
            const base = p.date ? addMonths(p.date.slice(0, 7), 1) : fallbackMonth;
            return base < fallbackMonth ? fallbackMonth : base;
          })();
          return (
            <div className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <div>
                <div className="mb-1.5 text-zinc-500">支出分类</div>
                <Select
                  size="md"
                  variant="bordered"
                  className="w-full"
                  disabled={disabled}
                  value={
                    ONEOFF_SUBKIND_OPTIONS.some((o) => o.value === p.subKind)
                      ? p.subKind
                      : 'other'
                  }
                  onChange={(v) => patchPayload({ subKind: v })}
                  options={ONEOFF_SUBKIND_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">金额</span>
                  <MoneyMathInput
                    disabled={disabled}
                    value={p.amount ?? ''}
                    onValueChange={(v) => patchPayload({ amount: v === '' ? null : v })}
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div className="block">
                  <span className="text-zinc-500">发生日期</span>
                  <DatePicker
                    disabled={disabled}
                    value={p.date ?? `${fallbackMonth}-05`}
                    onChange={(v) => patchPayload({ date: v })}
                    className="mt-1.5 w-full"
                  />
                </div>
              </div>
              <div className="flex gap-5 pt-1 text-zinc-600 dark:text-zinc-300">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                    disabled={disabled}
                    checked={Boolean(p.useCreditCard)}
                    onChange={(e) =>
                      patchPayload({
                        canUseCreditCard: e.target.checked || p.canUseCreditCard,
                        useCreditCard: e.target.checked,
                        creditCardRepayMonth: e.target.checked
                          ? p.creditCardRepayMonth || computedDefaultRepay
                          : null,
                      })
                    }
                  />
                  <span>刷卡支付</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                    disabled={disabled}
                    checked={Boolean(p.refundable)}
                    onChange={(e) => patchPayload({ refundable: e.target.checked })}
                  />
                  <span>可退</span>
                </label>
              </div>
              {p.useCreditCard && (
                <div className="space-y-2.5 animate-field-swap">
                  {(ledger?.creditCards ?? []).filter((c) => c.enabled).length > 0 && (
                    <div>
                      <span className="text-zinc-500">选择信用卡（自动按账单日/还款日算免息期）</span>
                      <Select
                        size="sm"
                        variant="bordered"
                        disabled={disabled}
                        className="mt-1 w-full"
                        value={p.creditCardId ?? ''}
                        onChange={(v) => patchPayload({ creditCardId: v || null })}
                        options={[
                          { value: '', label: '手动指定还卡月份/日期' },
                          ...(ledger?.creditCards ?? [])
                            .filter((c) => c.enabled)
                            .map((c) => ({
                              value: c.id,
                              label: `${c.name}（账单 ${c.statementDay} 号 / 还款 ${c.repayDay} 号）`,
                            })),
                        ]}
                      />
                    </div>
                  )}
                  {!p.creditCardId && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="block">
                        <span className="text-zinc-500">还卡月份</span>
                        <MonthPicker
                          disabled={disabled}
                          value={p.creditCardRepayMonth ?? computedDefaultRepay}
                          onChange={(v) => patchPayload({ creditCardRepayMonth: v })}
                          className="mt-1.5 w-full"
                        />
                      </div>
                      <label className="block">
                        <span className="text-zinc-500">还卡日</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={31}
                          disabled={disabled}
                          value={p.creditCardRepayDay ?? 5}
                          onChange={(e) =>
                            patchPayload({ creditCardRepayDay: Number(e.target.value) || 5 })
                          }
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              <AdvancedPlanSection
                title="进阶规划（分笔节点付款 / 远期价格浮幅）"
                badge={
                  milestones.length > 0
                    ? `${milestones.length} 笔节点`
                    : p.priceGrowthAnnual
                      ? `调价 ${p.priceGrowthAnnual}%/年`
                      : null
                }
                defaultOpen={milestones.length > 0 || Boolean(p.priceGrowthAnnual)}
              >
                <OneoffMilestonesEditor
                  milestones={milestones}
                  baseAmount={p.amount ?? '10000'}
                  baseDate={p.date ?? `${fallbackMonth}-15`}
                  priceGrowthAnnual={p.priceGrowthAnnual}
                  disabled={disabled}
                  onChangeMilestones={(next) => patchPayload({ milestones: next })}
                  onChangePriceGrowth={(next) => patchPayload({ priceGrowthAnnual: next })}
                />
              </AdvancedPlanSection>
            </div>
          );
        })()}

        {entry.kind === 'financing' && (() => {
          const p = payload as unknown as FinancingPayload;
          const computedMp = computeFinancingMonthlyPayment(p);
          const hasOverride = Boolean(p.monthlyPaymentOverride && p.monthlyPaymentOverride.trim() !== '');
          const hasPerYuan = Boolean(
            !hasOverride &&
              p.ratePerYuanNumerator &&
              p.ratePerYuanDenominator &&
              D(p.ratePerYuanDenominator).gt(0),
          );
          const perYuanRateStr = hasPerYuan
            ? D(p.ratePerYuanNumerator!).div(D(p.ratePerYuanDenominator!)).toDecimalPlaces(6).toFixed(6)
            : null;
          const effAprPct = computeFinancingEffectiveAprPct(p);
          const totalRepayEst =
            p.periods && computedMp.gt(0)
              ? p.repaymentMethod === 'interest_only'
                ? computedMp.mul(p.periods).plus(D(p.principal || '0'))
                : computedMp.mul(p.periods)
              : null;
          const totalInterestEst =
            totalRepayEst && p.principal
              ? Decimal.max(0, totalRepayEst.minus(D(p.principal)))
              : null;
          const userMonthlySalaryEst = (allEntries ?? [])
            .filter((e) => e.isActive && e.kind === 'income' && (e.payload as IncomePayload).frequency === 'monthly')
            .reduce((s, e) => s.plus(D((e.payload as IncomePayload).amount ?? '0')), new Decimal(0));
          const financingTruth =
            p.principal && D(p.principal).gt(0) && p.periods && computedMp.gt(0)
              ? analyzeLoanTruthMirror({
                  principal: p.principal,
                  periods: p.periods,
                  quoteMode: 'monthly_payment',
                  monthlyPayment: computedMp.toFixed(2),
                  userMonthlyIncome: userMonthlySalaryEst.gt(0) ? userMonthlySalaryEst.toFixed(2) : null,
                })
              : null;
          const hasAdvanced = Boolean(
            (p.interestFreeMonths && p.interestFreeMonths > 0) ||
              p.plannedSettlementMonth ||
              (p.earlySettlement?.penaltyRate && D(p.earlySettlement.penaltyRate).gt(0)),
          );
          return (
            <div className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">提款本金</span>
                  <MoneyMathInput
                    disabled={disabled}
                    value={p.principal ?? ''}
                    onValueChange={(v) => patchPayload({ principal: v === '' ? null : v })}
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-zinc-500">还款期数</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={360}
                    disabled={disabled}
                    value={p.periods ?? ''}
                    onChange={(e) =>
                      patchPayload({
                        periods: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>

              {/* Primary Rate, Repayment Method & Override (Promoted directly to main panel!) */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">年化利率 APR (%)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    placeholder={
                      hasPerYuan && effAprPct
                        ? `费率折算约 ${effAprPct}%`
                        : hasOverride && effAprPct
                          ? `覆写折算约 ${effAprPct}%`
                          : '0 表示免息'
                    }
                    disabled={disabled}
                    value={p.annualInterestRate ?? ''}
                    onChange={(e) =>
                      patchPayload({
                        annualInterestRate: e.target.value === '' ? null : e.target.value,
                        monthlyPaymentOverride: null,
                        ratePerYuanNumerator: null,
                        ratePerYuanDenominator: null,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div>
                  <div className="mb-1.5 text-zinc-500">还款方式</div>
                  <Select
                    size="md"
                    variant="bordered"
                    className="w-full"
                    disabled={disabled}
                    value={p.repaymentMethod ?? 'equal_installment'}
                    onChange={(v) => patchPayload({ repaymentMethod: v })}
                    options={[
                      { value: 'equal_installment', label: '等额本息' },
                      { value: 'equal_principal', label: '等额本金' },
                      { value: 'interest_only', label: '先息后本' },
                    ]}
                  />
                </div>
              </div>

              <div className="rounded-lg bg-white px-3 py-2.5 tabular-nums ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-700 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">
                    {p.repaymentMethod === 'interest_only'
                      ? '前期月息'
                      : p.repaymentMethod === 'equal_principal'
                        ? '首期月供(递减)'
                        : '配对月供'}
                  </span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {fmtMoney(computedMp.toFixed(2))}/月
                  </span>
                </div>
                {totalInterestEst !== null && (
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>预计总利息参考</span>
                    <span>{fmtMoney(totalInterestEst.toFixed(2))}</span>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-zinc-100 pt-1.5 text-[11px] dark:border-zinc-800">
                  <span className="text-zinc-500">
                    {hasOverride
                      ? `计息依据：固定月供覆写${effAprPct ? ` · 折算年化约 ${effAprPct}%` : ''}`
                      : hasPerYuan
                        ? `计息依据：每元费率 ${perYuanRateStr}${effAprPct ? ` · 折算实际年化 ${effAprPct}%` : ''}`
                        : D(p.annualInterestRate || '0').gt(0)
                          ? `计息依据：年化利率 ${p.annualInterestRate}%`
                          : '计息依据：0% 免息分摊'}
                  </span>
                  {hasPerYuan && effAprPct && !disabled && (
                    <button
                      type="button"
                      onClick={() =>
                        patchPayload({
                          annualInterestRate: effAprPct,
                          ratePerYuanNumerator: null,
                          ratePerYuanDenominator: null,
                          monthlyPaymentOverride: null,
                        })
                      }
                      className="btn-press rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
                    >
                      转为 APR 计息
                    </button>
                  )}
                </div>
              </div>

              {totalInterestEst && totalInterestEst.gt(0) && financingTruth && (
                <div
                  className={`rounded-xl px-3 py-2 text-[11px] tabular-nums ${
                    financingTruth.riskTier === 'trap'
                      ? 'bg-rose-50/90 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/35'
                      : financingTruth.riskTier === 'high'
                        ? 'bg-amber-50/90 text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/35'
                        : 'bg-zinc-100/80 text-zinc-600 dark:bg-zinc-800/70 dark:text-zinc-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 font-semibold">
                    <span>{`利率照妖镜：真实年化 IRR ${financingTruth.trueEffectiveAprPct}%`}</span>
                    {financingTruth.extraWorkDaysForInterest !== null && (
                      <span>{`利息约白干 ${financingTruth.extraWorkDaysForInterest} 天`}</span>
                    )}
                  </div>
                  {financingTruth.exceedsJudicialWarning && (
                    <div className="mt-0.5 text-[10px] font-medium">
                      已接近高息警戒线，建议避免借新还旧并优先规划提前结清。
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div className="block">
                  <span className="text-zinc-500">提款日</span>
                  <DatePicker
                    disabled={disabled}
                    value={p.drawdownDate}
                    onChange={(v) => patchPayload({ drawdownDate: v })}
                    className="mt-1.5 w-full"
                  />
                </div>
                <div className="block">
                  <span className="text-zinc-500">首期还款月</span>
                  <MonthPicker
                    disabled={disabled}
                    value={p.firstPaymentMonth}
                    onChange={(v) => patchPayload({ firstPaymentMonth: v })}
                    className="mt-1.5 w-full"
                  />
                </div>
                <label className="block">
                  <span className="text-zinc-500">每月还款日</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={31}
                    disabled={disabled}
                    value={p.paymentDayOfMonth ?? 5}
                    onChange={(e) =>
                      patchPayload({
                        paymentDayOfMonth: Math.max(1, Math.min(31, Number(e.target.value) || 5)),
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] text-zinc-500">
                  银行固定月供覆写（选填 · 若按固定月供/费率报价可直接填此项）
                </span>
                <MoneyMathInput
                  placeholder="留空则按上方 APR 自动计算"
                  disabled={disabled}
                  value={p.monthlyPaymentOverride ?? ''}
                  onValueChange={(v) =>
                    patchPayload({
                      monthlyPaymentOverride: v === '' ? null : v,
                    })
                  }
                  wrapperClassName="mt-1"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>

              <AdvancedPlanSection
                title="进阶规划（免息期 / 计划提前结清 / 违约金）"
                badge={
                  p.plannedSettlementMonth
                    ? `${p.plannedSettlementMonth} 结清`
                    : p.interestFreeMonths
                      ? `免息${p.interestFreeMonths}期`
                      : null
                }
                defaultOpen={hasAdvanced}
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">前期免息月数</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={60}
                      placeholder="0"
                      disabled={disabled}
                      value={p.interestFreeMonths ?? ''}
                      onChange={(e) =>
                        patchPayload({
                          interestFreeMonths:
                            e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">提前结清违约金 (%)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min={0}
                      placeholder="0"
                      disabled={disabled}
                      value={
                        p.earlySettlement?.penaltyRate
                          ? String(Number(D(p.earlySettlement.penaltyRate).mul(100).toFixed(2)))
                          : ''
                      }
                      onChange={(e) =>
                        patchPayload({
                          earlySettlement: {
                            ...(p.earlySettlement ?? { mode: 'linear_principal_waive_interest' }),
                            penaltyRate:
                              e.target.value === ''
                                ? '0'
                                : D(e.target.value).div(100).toString(),
                          },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                </div>
                <div className="block">
                  <span className="text-[11px] text-zinc-500">
                    计划提前结清月份（选填 · 到月一次性清本并停后续月供）
                  </span>
                  <MonthPicker
                    size="sm"
                    clearable
                    disabled={disabled}
                    value={p.plannedSettlementMonth ?? ''}
                    onChange={(v) => patchPayload({ plannedSettlementMonth: v || null })}
                    className="mt-1 w-full"
                  />
                </div>
                <div>
                  <div className="mb-1 text-[11px] text-zinc-500">提前结清测算条款</div>
                  <Select
                    size="sm"
                    variant="bordered"
                    className="w-full"
                    disabled={disabled}
                    value={p.earlySettlement?.mode ?? 'linear_principal_waive_interest'}
                    onChange={(v) =>
                      patchPayload({
                        earlySettlement: {
                          ...(p.earlySettlement ?? { penaltyRate: '0' }),
                          mode: v,
                        },
                      })
                    }
                    options={[
                      { value: 'linear_principal_waive_interest', label: '还剩余本金、免未发生利息' },
                      { value: 'equal_installment_irr', label: '等额本息摊销' },
                      { value: 'full_remaining', label: '全额付清剩余本息' },
                    ]}
                  />
                </div>
              </AdvancedPlanSection>
            </div>
          );
        })()}

        {entry.kind === 'investment' && (() => {
          const p = payload as unknown as InvestmentPayload;
          const contribMode: InvestmentContributionMode = p.contributionMode ?? 'fixed';
          const isPctMode = contribMode === 'surplus_pct' || contribMode === 'excess_cash_pct';
          const rates = computeInvestmentRates(p.returnRate, p.returnRatePeriod ?? 'annual');
          const contribStages = p.contributionStages ?? [];
          const retStages = p.returnStages ?? [];
          const invEvents = p.oneoffEvents ?? [];
          const advParts: string[] = [];
          if (!isPctMode && contribStages.length > 0) advParts.push(`投入${contribStages.length}阶段`);
          if (isPctMode && (p.monthlyCap || p.monthlyMinThreshold)) advParts.push('含上下限');
          if (retStages.length > 0) advParts.push(`收益${retStages.length}阶段`);
          if (invEvents.length > 0) advParts.push(`${invEvents.length}事件`);
          if (p.withdrawalMode && p.withdrawalMode !== 'none') advParts.push('含提取');
          const currentCategory = resolveInvestmentCategory(name || entry.name, p);
          const sameModePctTotal = isPctMode && allEntries
            ? allEntries
                .filter((e) => e.isActive && e.kind === 'investment')
                .reduce((sum, e) => {
                  const ep = e.id === entry.id ? p : (e.payload as InvestmentPayload);
                  if ((ep.contributionMode ?? 'fixed') !== contribMode) return sum;
                  return sum + Math.max(0, Math.min(100, Number(ep.surplusPct ?? 0) || 0));
                }, 0)
            : 0;
          return (
            <div className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <div>
                <div className="mb-1.5 text-zinc-500">资产归属（自动联动主图曲线）</div>
                <SegmentedTabs
                  variant="grid"
                  value={currentCategory}
                  onChange={(cat) => {
                    if (disabled) return;
                    patchPayload({ assetCategory: cat });
                  }}
                  items={[
                    { id: 'general', label: '普通定投' },
                    { id: 'pension', label: '养老保险' },
                    { id: 'provident_fund', label: '公积金储备' },
                  ]}
                />
                {currentCategory === 'pension' && (
                  <div className="mt-1.5 rounded-lg bg-sky-50/80 px-2.5 py-1.5 text-[11px] text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    已归入养老账户：主图「养老金」曲线与可安全停工维持点将自动实时联动
                  </div>
                )}
                {currentCategory === 'provident_fund' && (
                  <div className="mt-1.5 rounded-lg bg-indigo-50/80 px-2.5 py-1.5 text-[11px] text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    已归入公积金储备：可在主图与风险防线中单独追踪累积余额
                  </div>
                )}
              </div>

              {/* Contribution Mode Switch: Fixed Amount vs Monthly Surplus % vs Excess Cash Sweep % */}
              <div className="space-y-2">
                <div className="text-zinc-500">投入方式</div>
                <SegmentedTabs
                  variant="grid"
                  value={contribMode}
                  onChange={(nextMode) => {
                    if (disabled) return;
                    patchPayload({
                      contributionMode: nextMode,
                      ...(nextMode !== 'fixed' && !p.surplusPct ? { surplusPct: '50' } : {}),
                      ...(nextMode !== 'fixed' && p.pauseWhenBelowReserve === undefined
                        ? { pauseWhenBelowReserve: true }
                        : {}),
                    });
                  }}
                  items={[
                    { id: 'fixed', label: '固定金额' },
                    { id: 'surplus_pct', label: '月余比例' },
                    { id: 'excess_cash_pct', label: '超备用金归集' },
                  ]}
                />
                {isPctMode && (
                  <div className="rounded-lg bg-violet-50/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-violet-900 dark:bg-violet-500/12 dark:text-violet-200">
                    {contribMode === 'surplus_pct'
                      ? '月末自动结算：按当月净结余（自有进账 − 全部支出/分期/固定定投/超支核销）的对应比例投入；结余 ≤ 0 自动投 ¥0'
                      : '月末自动归集：账面余额超出应急备用金的闲钱，按比例自动扫入投资账户，始终守住备用金'}
                  </div>
                )}
              </div>

              {isPctMode ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-zinc-500">
                        {contribMode === 'surplus_pct' ? '投入月余比例 (%)' : '归集闲钱比例 (%)'}
                      </span>
                      <div className="relative mt-1.5">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step="1"
                          disabled={disabled}
                          value={p.surplusPct ?? '50'}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              patchPayload({ surplusPct: '0' });
                              return;
                            }
                            const n = Math.max(0, Math.min(100, Number(raw)));
                            patchPayload({ surplusPct: Number.isFinite(n) ? String(n) : '0' });
                          }}
                          className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-8 pl-3 text-base font-bold tabular-nums sm:rounded-lg sm:py-1.5 sm:pr-7 sm:pl-2.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-zinc-400">
                          %
                        </span>
                      </div>
                    </label>
                    <div>
                      <div className="mb-1.5 text-zinc-500">结算周期</div>
                      <Select
                        size="md"
                        variant="bordered"
                        className="w-full"
                        disabled={disabled}
                        value={p.frequency ?? 'monthly'}
                        onChange={(v) => patchPayload({ frequency: v })}
                        options={[
                          { value: 'monthly', label: '每月末结算' },
                          { value: 'yearly', label: '每年指定月末' },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                    {['20', '30', '50', '70', '100'].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        disabled={disabled}
                        onClick={() => patchPayload({ surplusPct: pct })}
                        className={`btn-press rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          String(Number(p.surplusPct ?? '0')) === pct
                            ? 'bg-violet-600 text-white'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        {`${pct}%`}
                      </button>
                    ))}
                  </div>
                  {sameModePctTotal > 100 && (
                    <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 tabular-nums dark:bg-amber-500/15 dark:text-amber-300">
                      {`同口径多笔比例合计 ${Math.round(sameModePctTotal)}%，月末将按比例自动封顶至 100%`}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-zinc-500">
                      {p.frequency === 'yearly' ? '每年投入金额' : '每月定投金额'}
                    </span>
                    <MoneyMathInput
                      disabled={disabled}
                      value={p.amount ?? ''}
                      onValueChange={(v) => patchPayload({ amount: v === '' ? null : v })}
                      wrapperClassName="mt-1.5"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                  <div>
                    <div className="mb-1.5 text-zinc-500">投入周期</div>
                    <Select
                      size="md"
                      variant="bordered"
                      className="w-full"
                      disabled={disabled}
                      value={p.frequency ?? 'monthly'}
                      onChange={(v) => patchPayload({ frequency: v })}
                      options={[
                        { value: 'monthly', label: '每月定投' },
                        { value: 'yearly', label: '每年投入' },
                      ]}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">预期收益率 (%)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    disabled={disabled}
                    value={p.returnRate ?? '0'}
                    onChange={(e) => patchPayload({ returnRate: e.target.value || '0' })}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div>
                  <div className="mb-1.5 text-zinc-500">收益率口径</div>
                  <Select
                    size="md"
                    variant="bordered"
                    className="w-full"
                    disabled={disabled}
                    value={p.returnRatePeriod ?? 'annual'}
                    onChange={(v) => patchPayload({ returnRatePeriod: v })}
                    options={[
                      { value: 'annual', label: '年化 (%)' },
                      { value: 'monthly', label: '月化 (%)' },
                    ]}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-violet-50/75 px-3 py-2 text-[11px] text-violet-800 tabular-nums dark:bg-violet-500/15 dark:text-violet-300">
                <span>复利等效折算</span>
                <span className="font-semibold">
                  年化 {rates.effectiveAnnualRatePct}% · 月化 {rates.effectiveMonthlyRatePct}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-zinc-500">已有持仓本金 (选填)</span>
                  <MoneyMathInput
                    placeholder="0"
                    disabled={disabled}
                    value={p.initialPrincipal ?? ''}
                    onValueChange={(v) =>
                      patchPayload({
                        initialPrincipal: v === '' ? null : v,
                      })
                    }
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-zinc-500">投资目标金额 (选填)</span>
                  <MoneyMathInput
                    placeholder="如 200000"
                    disabled={disabled}
                    value={p.targetAmount ?? ''}
                    onValueChange={(v) =>
                      patchPayload({
                        targetAmount: v === '' ? null : v,
                      })
                    }
                    wrapperClassName="mt-1.5"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {p.frequency === 'yearly' ? (
                  <label className="block">
                    <span className="text-zinc-500">每年几月投入 (1-12)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={12}
                      disabled={disabled}
                      value={p.investMonth ?? 1}
                      onChange={(e) =>
                        patchPayload({
                          investMonth: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                ) : (
                  <div className="block">
                    <span className="text-zinc-500">开始定投月</span>
                    <MonthPicker
                      disabled={disabled}
                      value={p.startMonth ?? fallbackMonth}
                      onChange={(v) => patchPayload({ startMonth: v || null })}
                      className="mt-1.5 w-full"
                    />
                  </div>
                )}
                {isPctMode ? (
                  <div className="flex flex-col justify-end">
                    <span className="text-zinc-500">扣款时机</span>
                    <div className="mt-1.5 flex h-[38px] items-center rounded-xl border border-zinc-200/80 bg-zinc-100/70 px-3 text-xs font-medium text-zinc-500 sm:h-[30px] sm:rounded-lg dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                      月末自动结算
                    </div>
                  </div>
                ) : (
                  <label className="block">
                    <span className="text-zinc-500">每月扣款日</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={31}
                      disabled={disabled}
                      value={p.dayOfMonth ?? 10}
                      onChange={(e) =>
                        patchPayload({ dayOfMonth: Math.max(1, Math.min(31, Number(e.target.value) || 10)) })
                      }
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                )}
              </div>

              <AdvancedPlanSection
                title={
                  isPctMode
                    ? '进阶规划（单月上限 / 起投门槛 / 多阶段收益 / 提取）'
                    : '进阶规划（阶梯定投 / 多阶段收益 / 冲击与提取）'
                }
                badge={advParts.length > 0 ? advParts.join(' · ') : null}
                defaultOpen={advParts.length > 0 || Boolean(p.pauseWhenBelowReserve)}
              >
                {isPctMode ? (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-[11px] text-zinc-500">单月投入上限 (选填)</span>
                      <MoneyMathInput
                        placeholder="不限"
                        disabled={disabled}
                        value={p.monthlyCap ?? ''}
                        onValueChange={(v) => patchPayload({ monthlyCap: v === '' ? null : v })}
                        wrapperClassName="mt-1"
                        className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-500">起投门槛 (选填)</span>
                      <MoneyMathInput
                        placeholder="如 500"
                        disabled={disabled}
                        value={p.monthlyMinThreshold ?? ''}
                        onValueChange={(v) =>
                          patchPayload({ monthlyMinThreshold: v === '' ? null : v })
                        }
                        wrapperClassName="mt-1"
                        className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>
                ) : (
                  <AmountStagesEditor
                    stages={contribStages}
                    baseAmount={p.amount ?? '2000'}
                    firstMonthKey={p.startMonth || fallbackMonth}
                    disabled={disabled}
                    title="定投投入额分阶段（阶梯加仓 / 暂停 / 递增）"
                    emptyHint="可设置如：前 3 年每月 ¥2000 → 第 4 年起 ¥5000 → 第 11 年暂停(¥0)"
                    presets={INVESTMENT_CONTRIB_PRESETS}
                    onChange={(next) => patchPayload({ contributionStages: next })}
                  />
                )}

                <div className="border-t border-zinc-200/70 pt-3 dark:border-zinc-800/80">
                  <RateStagesEditor
                    stages={retStages}
                    disabled={disabled}
                    defaultRate={p.returnRate || '8'}
                    title="多阶段收益率（优先于上方单一收益率）"
                    emptyHint="未配置阶段时按上方单一收益率复利；可添加多阶段应对不同市场周期"
                    onChange={(next) => patchPayload({ returnStages: next })}
                  />
                </div>

                <InvestmentEventsEditor
                  events={invEvents}
                  firstMonthKey={fallbackMonth}
                  disabled={disabled}
                  onChange={(next) => patchPayload({ oneoffEvents: next })}
                />

                {/* Cash-Reserve Safety Guard */}
                {contribMode !== 'excess_cash_pct' && (
                  <div className="border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-violet-600 dark:accent-violet-400"
                        disabled={disabled}
                        checked={Boolean(p.pauseWhenBelowReserve)}
                        onChange={(e) => patchPayload({ pauseWhenBelowReserve: e.target.checked })}
                      />
                      <span>
                        {contribMode === 'surplus_pct'
                          ? '扣款后若跌破备用金，自动缩减至守住备用金的额度'
                          : '遇备用金缺口时自动暂停当月定投'}
                      </span>
                    </label>
                  </div>
                )}

                {/* Withdrawal / Drawdown Phase */}
                <div className="space-y-2.5 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-700 sm:text-[11px] dark:text-zinc-200">
                      后期提取回流现金（可选）
                    </span>
                    <Select
                      size="sm"
                      variant="bordered"
                      className="w-[126px]"
                      align="right"
                      disabled={disabled}
                      value={p.withdrawalMode ?? 'none'}
                      onChange={(v) =>
                        patchPayload({
                          withdrawalMode: v,
                          withdrawalStartMonth:
                            v !== 'none' && !p.withdrawalStartMonth
                              ? addMonths(fallbackMonth, 120)
                              : p.withdrawalStartMonth,
                          withdrawalRateAnnual:
                            v === 'annual_pct' && !p.withdrawalRateAnnual
                              ? '4'
                              : p.withdrawalRateAnnual,
                        })
                      }
                      options={[
                        { value: 'none', label: '不提取' },
                        { value: 'fixed', label: '每月固定提取' },
                        { value: 'annual_pct', label: '按年化比例提取' },
                      ]}
                    />
                  </div>
                  {p.withdrawalMode && p.withdrawalMode !== 'none' && (
                    <div className="animate-field-swap grid grid-cols-2 gap-3">
                      <div className="block">
                        <span className="text-zinc-500">提取起始月</span>
                        <MonthPicker
                          disabled={disabled}
                          value={p.withdrawalStartMonth ?? addMonths(fallbackMonth, 120)}
                          onChange={(v) => patchPayload({ withdrawalStartMonth: v })}
                          className="mt-1.5 w-full"
                        />
                      </div>
                      {p.withdrawalMode === 'fixed' ? (
                        <label className="block">
                          <span className="text-zinc-500">每月提取金额 (¥)</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="100"
                            placeholder="如 3000"
                            disabled={disabled}
                            value={p.withdrawalAmount ?? ''}
                            onChange={(e) =>
                              patchPayload({
                                withdrawalAmount: e.target.value === '' ? null : e.target.value,
                              })
                            }
                            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      ) : (
                        <label className="block">
                          <span className="text-zinc-500">年化提取比例 (%)</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            placeholder="如 4"
                            disabled={disabled}
                            value={p.withdrawalRateAnnual ?? '4'}
                            onChange={(e) =>
                              patchPayload({
                                withdrawalRateAnnual: e.target.value === '' ? '4' : e.target.value,
                              })
                            }
                            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>
              </AdvancedPlanSection>
            </div>
          );
        })()}

        {entry.kind === 'reserve' && (() => {
          const p = payload as unknown as ReservePayload;
          return (
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70">
              <label className="block">
                <span className="text-zinc-500">锁定金额</span>
                <input
                  type="number"
                  step="100"
                  disabled={disabled}
                  value={p.amount ?? ''}
                  onChange={(e) =>
                    patchPayload({ amount: e.target.value === '' ? null : e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
              <div className="block">
                <span className="text-zinc-500">底线起始日</span>
                <DatePicker
                  disabled={disabled}
                  value={p.checkFrom}
                  onChange={(v) => patchPayload({ checkFrom: v })}
                  className="mt-1.5 w-full"
                />
              </div>
            </div>
          );
        })()}

        {/* Collapsible Secondary Metadata */}
        <details className="group border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <summary className="cursor-pointer list-none text-xs font-medium text-zinc-400 transition hover:text-zinc-700 sm:text-[11px] dark:hover:text-zinc-200">
            更多设置（名称、生效区间、备注）
          </summary>
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-zinc-500">名称</span>
                <input
                  type="text"
                  disabled={disabled}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => {
                    if (name.trim() && name !== entry.name) {
                      onUpdateEntry(entry.id, { name: name.trim() }, true);
                    }
                  }}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
              <label className="block">
                <span className="text-zinc-500">来源</span>
                <input
                  type="text"
                  disabled={disabled}
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  onBlur={() => {
                    if (source !== entry.source) onUpdateEntry(entry.id, { source }, true);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="block">
                <span className="text-zinc-500">生效日</span>
                <DatePicker
                  clearable
                  disabled={disabled}
                  value={effectiveDate}
                  onChange={(v) => {
                    setEffectiveDate(v);
                    onUpdateEntry(entry.id, { effectiveDate: v || null }, true);
                  }}
                  className="mt-1.5 w-full"
                />
              </div>
              <div className="block">
                <span className="text-zinc-500">结束日</span>
                <DatePicker
                  clearable
                  disabled={disabled}
                  value={endDate}
                  onChange={(v) => {
                    setEndDate(v);
                    onUpdateEntry(entry.id, { endDate: v || null }, true);
                  }}
                  className="mt-1.5 w-full"
                />
              </div>
            </div>
            <label className="block">
              <span className="text-zinc-500">备注</span>
              <textarea
                rows={2}
                disabled={disabled}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => {
                  if (notes !== entry.notes) onUpdateEntry(entry.id, { notes }, true);
                }}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>
        </details>

        {/* Inline Contextual Analysis (Replaces old standalone Sensitivity & Early Settlement tools!) */}
        {((entry.kind === 'financing' && getEarlySettlement && monthKeys.length > 0) ||
          (entry.kind !== 'reserve' && getEntrySensitivity)) && (
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
            <button
              type="button"
              onClick={() => setShowInsightPanel((v) => !v)}
              className="flex w-full items-center justify-between text-left font-semibold text-zinc-700 dark:text-zinc-200"
            >
              <span>
                {entry.kind === 'financing'
                  ? '提前结清省息测算（当前条目）'
                  : '金额变动敏感度影响（当前条目）'}
              </span>
              <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                {showInsightPanel ? '收起' : '展开测算'}
              </span>
            </button>

            {showInsightPanel && (
              <div className="mt-3 space-y-2.5 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                {entry.kind === 'financing' && getEarlySettlement && monthKeys.length > 0 && (() => {
                  const quote = getEarlySettlement(entry.id, settleTestMonth);
                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-zinc-500">测试结清月份</span>
                        <Select
                          size="sm"
                          variant="bordered"
                          className="w-[128px]"
                          value={settleTestMonth}
                          onChange={setSettleTestMonth}
                          options={monthKeys.slice(0, 60).map((mk) => ({ value: mk, label: mk }))}
                        />
                      </div>
                      {quote ? (
                        <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                          <div className="rounded-lg bg-white p-2 dark:bg-zinc-950/70">
                            <div className="text-zinc-400">一次性结清金额</div>
                            <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
                              {fmtMoney(quote.totalPayoffNeeded)}
                            </div>
                          </div>
                          <div className="rounded-lg bg-white p-2 dark:bg-zinc-950/70">
                            <div className="text-zinc-400">可省利息</div>
                            <div className="mt-0.5 font-bold text-teal-700 dark:text-teal-400">
                              {fmtMoney(quote.savedInterest)}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-zinc-400">该月份无剩余未还本金</div>
                      )}
                    </div>
                  );
                })()}

                {entry.kind !== 'financing' && getEntrySensitivity && (() => {
                  const res = getEntrySensitivity(entry.id);
                  if (!res || res.points.length === 0) {
                    return <div className="text-[11px] text-zinc-400">当前条目暂无金额敏感度曲线</div>;
                  }
                  return (
                    <div className="space-y-1.5 tabular-nums">
                      {res.points.slice(0, 5).map((pt) => (
                        <div
                          key={pt.value}
                          className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11px] dark:bg-zinc-950/70"
                        >
                          <span className="font-medium text-zinc-600 dark:text-zinc-300">
                            {fmtMoney(pt.value)}
                          </span>
                          <span
                            className={`font-semibold ${
                              D(pt.globalMinAvailableBuffer).lt(0)
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {`最低可花 ${fmtMoney(pt.globalMinAvailableBuffer)}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky Bottom Live Impact Preview Bar */}
      {liveDelta && (
        <div className="shrink-0 border-t border-zinc-200/80 bg-zinc-50/95 px-4 py-2.5 backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-900/95">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-zinc-500 dark:text-zinc-400">
              本次调整实时影响
            </span>
            <div className="flex flex-wrap items-center justify-end gap-1.5 tabular-nums">
              {liveDelta.minDelta.abs().gte(0.01) && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-semibold ${
                    liveDelta.minDelta.gt(0)
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  }`}
                >
                  {`最低可花 ${liveDelta.minDelta.gt(0) ? '+' : ''}${fmtCompactMoney(liveDelta.minDelta.toNumber())}`}
                </span>
              )}
              {liveDelta.nwDelta.abs().gte(0.01) && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-semibold ${
                    liveDelta.nwDelta.gt(0)
                      ? 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                  }`}
                >
                  {`期末净资产 ${liveDelta.nwDelta.gt(0) ? '+' : ''}${fmtCompactMoney(liveDelta.nwDelta.toNumber())}`}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const MODAL_CATEGORIES: Array<{
  kind: Exclude<EntryKind, 'reserve'>;
  label: string;
  short: string;
  icon: typeof ArrowDownLeft;
  activeClass: string;
}> = [
  {
    kind: 'income',
    label: '收入入账',
    short: '收入',
    icon: ArrowDownLeft,
    activeClass: 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-zinc-950',
  },
  {
    kind: 'recurring',
    label: '日常固定',
    short: '固定',
    icon: Repeat,
    activeClass: 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900',
  },
  {
    kind: 'liability',
    label: '分期还款',
    short: '分期',
    icon: CreditCard,
    activeClass: 'bg-rose-600 text-white shadow-xs dark:bg-rose-500 dark:text-white',
  },
  {
    kind: 'oneoff',
    label: '单笔计划',
    short: '单笔',
    icon: CalendarClock,
    activeClass: 'bg-amber-600 text-white shadow-xs dark:bg-amber-500 dark:text-zinc-950',
  },
  {
    kind: 'financing',
    label: '借贷周转',
    short: '周转',
    icon: Landmark,
    activeClass: 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500 dark:text-white',
  },
  {
    kind: 'investment',
    label: '定投理财',
    short: '定投',
    icon: TrendingUp,
    activeClass: 'bg-violet-600 text-white shadow-xs dark:bg-violet-500 dark:text-white',
  },
];

export function NewEntryModal({
  initialKind,
  initialGroupId = null,
  planGroups = [],
  defaultDate,
  firstMonthKey,
  paydayDay = 5,
  onSwitchToQuickCommand,
  onCancel,
  onCreate,
}: {
  initialKind: EntryKind;
  initialGroupId?: string | null;
  planGroups?: PlanGroup[];
  defaultDate?: string;
  firstMonthKey?: string;
  paydayDay?: number;
  onSwitchToQuickCommand?: () => void;
  onCancel: () => void;
  onCreate: (input: {
    kind: EntryKind;
    name: string;
    source: string;
    isActive: boolean;
    groupId?: string | null;
    confirmedStatus: ConfirmedStatus;
    branchMode?: EntryBranchMode;
    probability?: number;
    altAmount?: string | null;
    effectiveDate: string | null;
    endDate: string | null;
    notes: string;
    payload: Entry['payload'];
  }) => Promise<void>;
}) {
  const safeInitial: Exclude<EntryKind, 'reserve'> =
    initialKind === 'reserve' ? 'oneoff' : initialKind;
  const baseDate = defaultDate || new Date().toISOString().slice(0, 10);
  const effectiveFirstMonth = firstMonthKey || addMonths(baseDate.slice(0, 7), 1);
  const defaultRepay = (() => {
    const next = addMonths(baseDate.slice(0, 7), 1);
    return next < effectiveFirstMonth ? effectiveFirstMonth : next;
  })();

  const [kind, setKind] = useState<Exclude<EntryKind, 'reserve'>>(safeInitial);
  const [groupId, setGroupId] = useState<string>(initialGroupId ?? '');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [incomeSubKind, setIncomeSubKind] = useState<IncomePayload['subKind']>('salary');
  const [incomeFreq, setIncomeFreq] = useState<'monthly' | 'quarterly' | 'yearly' | 'once'>('monthly');
  const [recurringSubKind, setRecurringSubKind] = useState<RecurringPayload['subKind']>('living');
  const [recurringFreq, setRecurringFreq] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [oneoffSubKind, setOneoffSubKind] = useState<OneoffPayload['subKind']>('other');
  const [liabilityInstitution, setLiabilityInstitution] = useState('');
  const [anchorMonth, setAnchorMonth] = useState('12');
  const [dayOfMonth, setDayOfMonth] = useState(String(paydayDay));
  const [date, setDate] = useState(baseDate);
  const [periods, setPeriods] = useState('12');
  const [startMonth, setStartMonth] = useState(effectiveFirstMonth);
  const [repayMonth, setRepayMonth] = useState(defaultRepay);
  const [repayDay, setRepayDay] = useState(String(paydayDay));
  const [oneoffRefundable, setOneoffRefundable] = useState(false);
  const [branchMode, setBranchMode] = useState<EntryBranchMode>('certain');
  const [probability, setProbability] = useState(50);
  const [altAmount, setAltAmount] = useState('');
  const [useCreditCard, setUseCreditCard] = useState(false);

  // Unified advanced planning state across all 6 types (collapsed by default for 3-second entry!)
  const [fluctPct, setFluctPct] = useState<string | null>(null);
  const [fluctMin, setFluctMin] = useState<string | null>(null);
  const [fluctMax, setFluctMax] = useState<string | null>(null);
  const [incomeStages, setIncomeStages] = useState<AmountStage[]>([]);
  const [recurringStages, setRecurringStages] = useState<AmountStage[]>([]);
  const [recurringInf, setRecurringInf] = useState(false);
  const [optStartMonth, setOptStartMonth] = useState('');
  const [optEndMonth, setOptEndMonth] = useState('');
  const [liabilityStages, setLiabilityStages] = useState<AmountStage[]>([]);
  const [liabilityPreps, setLiabilityPreps] = useState<LiabilityPrepayment[]>([]);
  const [oneoffMilestones, setOneoffMilestones] = useState<OneoffMilestone[]>([]);
  const [oneoffPriceGrowth, setOneoffPriceGrowth] = useState<string | null>(null);
  const [finMethod, setFinMethod] = useState<'equal_installment' | 'equal_principal' | 'interest_only'>('equal_installment');
  const [finApr, setFinApr] = useState('');
  const [finMonthlyOverride, setFinMonthlyOverride] = useState('');
  const [finPenaltyPct, setFinPenaltyPct] = useState('0');
  const [finFreeMonths, setFinFreeMonths] = useState('');
  const [finSettleMonth, setFinSettleMonth] = useState('');

  // Investment / DCA state
  const [invCategory, setInvCategory] = useState<InvestmentAssetCategory>('general');
  const [invContribMode, setInvContribMode] = useState<InvestmentContributionMode>('fixed');
  const [invSurplusPct, setInvSurplusPct] = useState('50');
  const [invMonthlyCap, setInvMonthlyCap] = useState('');
  const [invMonthlyMin, setInvMonthlyMin] = useState('');
  const [invFreq, setInvFreq] = useState<'monthly' | 'yearly'>('monthly');
  const [invMonth, setInvMonth] = useState('1');
  const [invRate, setInvRate] = useState('8');
  const [invRatePeriod, setInvRatePeriod] = useState<'annual' | 'monthly'>('annual');
  const [invInitialPrincipal, setInvInitialPrincipal] = useState('');
  const [invTargetAmount, setInvTargetAmount] = useState('');
  const [invContribStages, setInvContribStages] = useState<AmountStage[]>([]);
  const [invStages, setInvStages] = useState<RateStage[]>([]);
  const [invEvents, setInvEvents] = useState<InvestmentOneoffEvent[]>([]);
  const [invPauseGuard, setInvPauseGuard] = useState(true);
  const [invWithdrawMode, setInvWithdrawMode] = useState<'none' | 'fixed' | 'annual_pct'>('none');
  const [invWithdrawStart, setInvWithdrawStart] = useState(addMonths(effectiveFirstMonth, 120));
  const [invWithdrawVal, setInvWithdrawVal] = useState('');

  const invRatePreview = computeInvestmentRates(invRate || '0', invRatePeriod);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanAmt = amount.trim() === '' ? null : amount.trim();
    const dayNum = Math.max(1, Math.min(31, Number(dayOfMonth) || paydayDay));
    const ancNum = Math.max(1, Math.min(12, Number(anchorMonth) || 1));

    let payload: Entry['payload'];
    if (kind === 'income') {
      payload = {
        subKind: incomeSubKind,
        amount: cleanAmt,
        frequency: incomeFreq,
        dayOfMonth: dayNum,
        payMonth: incomeFreq === 'yearly' ? ancNum : incomeFreq === 'quarterly' ? Math.min(3, ancNum) : undefined,
        startMonth: optStartMonth || null,
        endMonth: optEndMonth || null,
        date,
        ...(incomeFreq !== 'once' && fluctPct ? { fluctuationPct: fluctPct } : {}),
        ...(incomeFreq !== 'once' && fluctMin ? { fluctuationMin: fluctMin } : {}),
        ...(incomeFreq !== 'once' && fluctMax ? { fluctuationMax: fluctMax } : {}),
        ...(incomeFreq !== 'once' && incomeStages.length > 0
          ? { amountStages: incomeStages }
          : {}),
      };
    } else if (kind === 'liability') {
      payload = {
        monthly: cleanAmt,
        remainingPeriods: periods.trim() === '' ? null : Number(periods),
        startMonth,
        dayOfMonth: dayNum,
        institution: liabilityInstitution.trim() || undefined,
        ...(liabilityStages.length > 0 ? { paymentStages: liabilityStages } : {}),
        ...(liabilityPreps.length > 0 ? { prepayments: liabilityPreps } : {}),
      };
    } else if (kind === 'recurring') {
      payload = {
        subKind: recurringSubKind,
        amount: cleanAmt,
        frequency: recurringFreq,
        chargeMonth: recurringFreq === 'yearly' ? ancNum : recurringFreq === 'quarterly' ? Math.min(3, ancNum) : undefined,
        startMonth: optStartMonth || null,
        endMonth: optEndMonth || null,
        dayOfMonth: dayNum,
        ...(fluctPct ? { fluctuationPct: fluctPct } : {}),
        ...(fluctMin ? { fluctuationMin: fluctMin } : {}),
        ...(fluctMax ? { fluctuationMax: fluctMax } : {}),
        ...(recurringStages.length > 0 ? { amountStages: recurringStages } : {}),
        ...(recurringStages.length === 0 && recurringInf
          ? { adjustWithInflation: true, inflationRateAnnual: '2.5' }
          : {}),
      };
    } else if (kind === 'oneoff') {
      const safeRepay =
        repayMonth && repayMonth >= effectiveFirstMonth ? repayMonth : effectiveFirstMonth;
      const repayDayNum = Math.max(1, Math.min(31, Number(repayDay) || paydayDay));
      payload = {
        subKind: oneoffSubKind,
        amount: cleanAmt,
        date,
        canUseCreditCard: useCreditCard,
        useCreditCard,
        creditCardRepayMonth: useCreditCard ? safeRepay : null,
        creditCardRepayDay: repayDayNum,
        refundable: oneoffRefundable,
        ...(oneoffMilestones.length > 0 ? { milestones: oneoffMilestones } : {}),
        ...(oneoffPriceGrowth ? { priceGrowthAnnual: oneoffPriceGrowth } : {}),
      };
    } else if (kind === 'investment') {
      const isPct = invContribMode !== 'fixed';
      const safePct = String(Math.max(0, Math.min(100, Number(invSurplusPct) || 0)));
      payload = {
        assetCategory: invCategory,
        contributionMode: invContribMode,
        ...(isPct ? { surplusPct: safePct } : {}),
        ...(isPct && invMonthlyCap.trim() ? { monthlyCap: invMonthlyCap.trim() } : {}),
        ...(isPct && invMonthlyMin.trim() ? { monthlyMinThreshold: invMonthlyMin.trim() } : {}),
        amount: isPct ? '0' : cleanAmt,
        frequency: invFreq,
        dayOfMonth: dayNum,
        investMonth: Math.max(1, Math.min(12, Number(invMonth) || 1)),
        startMonth: optStartMonth || startMonth,
        endMonth: optEndMonth || null,
        initialPrincipal: invInitialPrincipal.trim() === '' ? null : invInitialPrincipal.trim(),
        returnRate: invRate.trim() === '' ? '0' : invRate.trim(),
        returnRatePeriod: invRatePeriod,
        ...(!isPct && invContribStages.length > 0 ? { contributionStages: invContribStages } : {}),
        ...(invStages.length > 0 ? { returnStages: invStages } : {}),
        ...(invEvents.length > 0 ? { oneoffEvents: invEvents } : {}),
        targetAmount: invTargetAmount.trim() === '' ? null : invTargetAmount.trim(),
        pauseWhenBelowReserve: invPauseGuard,
        withdrawalMode: invWithdrawMode,
        withdrawalStartMonth: invWithdrawMode !== 'none' ? invWithdrawStart : null,
        withdrawalAmount: invWithdrawMode === 'fixed' ? invWithdrawVal.trim() || null : null,
        withdrawalRateAnnual:
          invWithdrawMode === 'annual_pct' ? invWithdrawVal.trim() || '4' : null,
      };
    } else {
      const cleanOverride = finMonthlyOverride.trim();
      const cleanApr = finApr.trim();
      payload = {
        principal: cleanAmt,
        periods: periods.trim() === '' ? null : Number(periods),
        repaymentMethod: finMethod,
        annualInterestRate: cleanOverride ? null : cleanApr === '' ? '0' : cleanApr,
        interestFreeMonths: finFreeMonths.trim() ? Math.max(0, Number(finFreeMonths)) : 0,
        plannedSettlementMonth: finSettleMonth || null,
        ratePerYuanNumerator: null,
        ratePerYuanDenominator: null,
        monthlyPaymentOverride: cleanOverride || null,
        drawdownDate: date,
        firstPaymentMonth: startMonth,
        paymentDayOfMonth: dayNum,
        earlySettlement: {
          mode: 'linear_principal_waive_interest',
          penaltyRate: finPenaltyPct.trim() ? D(finPenaltyPct).div(100).toString() : '0',
        },
      };
    }

    const effectiveProb =
      branchMode === 'certain' ? 100 : branchMode === 'choice' ? 50 : probability;
    await onCreate({
      kind,
      name: name.trim(),
      source: '',
      isActive: true,
      groupId: groupId || null,
      confirmedStatus: branchMode !== 'certain' || cleanAmt === null ? 'assumed' : 'confirmed',
      branchMode,
      probability: effectiveProb,
      altAmount: branchMode !== 'certain' ? (altAmount.trim() || '0') : null,
      effectiveDate: null,
      endDate: null,
      notes: '',
      payload,
    });
  };

  const namePlaceholder =
    kind === 'income'
      ? '如：月薪 / 项目奖金 / 年终奖 / 中奖 / 副业'
      : kind === 'recurring'
        ? '如：房租 / 餐饮交通 / 宽带'
        : kind === 'liability'
          ? '如：工行信用卡分期 / 车贷'
          : kind === 'oneoff'
            ? '如：春节红包 / 车险 / 旅游'
            : kind === 'investment'
              ? invCategory === 'pension'
                ? '如：职工社保养老 / 个人养老金'
                : invCategory === 'provident_fund'
                  ? '如：住房公积金账户'
                  : '如：沪深300定投 / 纳指ETF / 储蓄国债'
              : '如：信用周转借款';

  const amountLabel =
    kind === 'financing'
      ? '提款本金 (¥)'
      : kind === 'liability'
        ? '每期月供 (¥)'
        : kind === 'investment'
          ? invContribMode === 'surplus_pct'
            ? '投入月余比例 (%)'
            : invContribMode === 'excess_cash_pct'
              ? '归集闲钱比例 (%)'
              : invFreq === 'yearly'
                ? '每年投入 (¥)'
                : '每月定投 (¥)'
          : kind === 'recurring' || (kind === 'income' && incomeFreq === 'monthly')
            ? '每月金额 (¥)'
            : '金额 (¥)';

  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onCancel);
  const isDesktopFocus = typeof window !== 'undefined' && window.innerWidth >= 768;

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <form
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[460px] sm:rounded-2xl`}
      >
        {/* Mobile grab bar & header (pull down anytime to dismiss) */}
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-5 pt-3.5 pb-3 sm:pt-4">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
                记一笔
              </h3>
              {onSwitchToQuickCommand && (
                <button
                  type="button"
                  onClick={() => {
                    onCancel();
                    onSwitchToQuickCommand();
                  }}
                  className="btn-press inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  <Zap className="h-3 w-3" />
                  <span>一句话快记 / CSV</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-5 w-5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto px-5 pb-4 text-sm sm:text-xs">
          {/* Smooth Sliding 5-Category Segmented Selector */}
          <div className="space-y-1.5">
            <SegmentedTabs
              variant="grid"
              value={kind}
              onChange={setKind}
              items={MODAL_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return {
                  id: cat.kind,
                  label: cat.short,
                  icon: <Icon className="h-4 w-4 sm:h-3.5 sm:w-3.5" />,
                  activeClass: cat.activeClass,
                };
              })}
            />
            <p className="px-0.5 text-xs text-zinc-400 sm:text-[11px] transition-opacity duration-150">
              {ENTRY_KIND_META[kind].hint}
            </p>
          </div>

          {planGroups.length > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-900/70">
              <span className="shrink-0 text-xs text-zinc-500 sm:text-[11px]">归属规划组</span>
              <Select
                size="sm"
                variant="bordered"
                className="w-[200px]"
                value={groupId}
                onChange={setGroupId}
                options={[
                  { value: '', label: '基础生活（不分组）' },
                  ...planGroups.map((g) => ({ value: g.id, label: g.name })),
                ]}
              />
            </div>
          )}

          {/* Stable Core Fields (NEVER jump position across categories!) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-zinc-500">项目名称 *</span>
              <input
                type="text"
                required
                autoFocus={isDesktopFocus}
                placeholder={namePlaceholder}
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (kind === 'recurring') {
                    if (/房租|租金|物业|月供/.test(val)) setRecurringSubKind('rent');
                    else if (/通勤|交通|地铁|公交|油费|停车/.test(val)) setRecurringSubKind('commute');
                    else if (/生活|餐饮|吃饭|买菜|日常/.test(val)) setRecurringSubKind('living');
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base focus:border-zinc-400 focus:outline-none sm:rounded-lg sm:px-2.5 sm:py-2 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <label className="block">
              <span className="text-zinc-500">{amountLabel}</span>
              {kind === 'investment' && invContribMode !== 'fixed' ? (
                <div className="relative mt-1.5">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step="1"
                    placeholder="如 50"
                    value={invSurplusPct}
                    onChange={(e) => setInvSurplusPct(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pr-8 pl-3 text-base font-bold tabular-nums focus:border-zinc-400 focus:outline-none sm:rounded-lg sm:py-2 sm:pr-7 sm:pl-2.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-zinc-400">
                    %
                  </span>
                </div>
              ) : (
                <MoneyMathInput
                  placeholder="输入金额或算式，如 900+300"
                  value={amount}
                  onValueChange={setAmount}
                  wrapperClassName="mt-1.5"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base font-bold tabular-nums focus:border-zinc-400 focus:outline-none sm:rounded-lg sm:px-2.5 sm:py-2 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              )}
            </label>
          </div>

          {/* Smooth Height-Morphing Category-Specific Panel */}
          <SmoothHeightPanel>
            <div
              key={`${kind}-${incomeFreq}-${useCreditCard}-${invFreq}-${invRatePeriod}-${invContribMode}`}
              className="animate-field-swap space-y-3 rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70"
            >
              {kind === 'income' && (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 text-zinc-500">收入类型</div>
                    <Select
                      size="md"
                      variant="bordered"
                      className="w-full"
                      value={incomeSubKind}
                      onChange={(v) => {
                        const sub = v as IncomePayload['subKind'];
                        setIncomeSubKind(sub);
                        if (sub === 'windfall' || sub === 'rebate') setIncomeFreq('once');
                        else if (sub === 'bonus') setIncomeFreq('yearly');
                        else if (sub === 'salary') setIncomeFreq('monthly');
                      }}
                      options={INCOME_SUBKIND_OPTIONS.map((o) => ({
                        value: o.value,
                        label: o.label,
                      }))}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 text-zinc-500">入账频率</div>
                    <SegmentedTabs
                      variant="grid"
                      value={incomeFreq}
                      onChange={setIncomeFreq}
                      items={[
                        {
                          id: 'monthly',
                          label: '每月',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'quarterly',
                          label: '每季',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'yearly',
                          label: '每年',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'once',
                          label: '单次',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                      ]}
                    />
                  </div>

                  {incomeFreq === 'once' ? (
                    <div className="block">
                      <span className="text-zinc-500">到账日期</span>
                      <DatePicker
                        value={date}
                        onChange={setDate}
                        className="mt-1.5 w-full"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        {(incomeFreq === 'yearly' || incomeFreq === 'quarterly') && (
                          <label className="block">
                            <span className="text-zinc-500">
                              {incomeFreq === 'yearly' ? '每年几月发放 (1–12)' : '季度首月 (1–3)'}
                            </span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={incomeFreq === 'yearly' ? 12 : 3}
                              value={anchorMonth}
                              onChange={(e) => setAnchorMonth(e.target.value)}
                              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            />
                          </label>
                        )}
                        <label className="block">
                          <span className="text-zinc-500">每月几号到账</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={31}
                            value={dayOfMonth}
                            onChange={(e) => setDayOfMonth(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      </div>

                      <FluctuationRangeControl
                        baseAmount={amount}
                        fluctuationPct={fluctPct}
                        fluctuationMin={fluctMin}
                        fluctuationMax={fluctMax}
                        onChange={(patch) => {
                          setFluctPct(patch.fluctuationPct);
                          setFluctMin(patch.fluctuationMin);
                          setFluctMax(patch.fluctuationMax);
                        }}
                      />

                      <AdvancedPlanSection
                        title="进阶规划（分阶段调薪 / 起止月 · 可选）"
                        badge={
                          incomeStages.length > 0
                            ? `${incomeStages.length} 阶段`
                            : optStartMonth || optEndMonth
                              ? '含起止月'
                              : null
                        }
                      >
                        <AmountStagesEditor
                          stages={incomeStages}
                          baseAmount={amount || '10000'}
                          firstMonthKey={firstMonthKey}
                          presets={INCOME_STAGE_PRESETS}
                          onChange={setIncomeStages}
                        />
                        <div className="grid grid-cols-2 gap-2.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
                          <div className="block">
                            <span className="text-[11px] text-zinc-500">起效月份（选填）</span>
                            <MonthPicker
                              size="sm"
                              clearable
                              value={optStartMonth}
                              onChange={setOptStartMonth}
                              className="mt-1 w-full"
                            />
                          </div>
                          <div className="block">
                            <span className="text-[11px] text-zinc-500">终止月份（选填）</span>
                            <MonthPicker
                              size="sm"
                              clearable
                              value={optEndMonth}
                              onChange={setOptEndMonth}
                              className="mt-1 w-full"
                            />
                          </div>
                        </div>
                      </AdvancedPlanSection>
                    </>
                  )}
                </div>
              )}

              {kind === 'recurring' && (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 text-zinc-500">支出分类</div>
                    <Select
                      size="md"
                      variant="bordered"
                      className="w-full"
                      value={recurringSubKind}
                      onChange={(v) => setRecurringSubKind(v as RecurringPayload['subKind'])}
                      options={RECURRING_SUBKIND_OPTIONS.map((o) => ({
                        value: o.value,
                        label: o.label,
                      }))}
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 text-zinc-500">扣款周期</div>
                    <SegmentedTabs
                      variant="grid"
                      value={recurringFreq}
                      onChange={setRecurringFreq}
                      items={[
                        {
                          id: 'monthly',
                          label: '每月',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'quarterly',
                          label: '每季',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'yearly',
                          label: '每年',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                      ]}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {recurringFreq !== 'monthly' && (
                      <label className="block">
                        <span className="text-zinc-500">
                          {recurringFreq === 'yearly' ? '每年几月扣款 (1–12)' : '季度首月 (1–3)'}
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={recurringFreq === 'yearly' ? 12 : 3}
                          value={anchorMonth}
                          onChange={(e) => setAnchorMonth(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    )}
                    <label className="block">
                      <span className="text-zinc-500">几号扣款</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={31}
                        value={dayOfMonth}
                        onChange={(e) => setDayOfMonth(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>

                  <FluctuationRangeControl
                    baseAmount={amount}
                    fluctuationPct={fluctPct}
                    fluctuationMin={fluctMin}
                    fluctuationMax={fluctMax}
                    onChange={(patch) => {
                      setFluctPct(patch.fluctuationPct);
                      setFluctMin(patch.fluctuationMin);
                      setFluctMax(patch.fluctuationMax);
                    }}
                  />

                  <AdvancedPlanSection
                    title="进阶规划（阶段调价 / 通胀联动 / 起止月 · 可选）"
                    badge={
                      recurringStages.length > 0
                        ? `${recurringStages.length} 阶段`
                        : recurringInf
                          ? '通胀联动'
                          : optStartMonth || optEndMonth
                            ? '含起止月'
                            : null
                    }
                  >
                    <AmountStagesEditor
                      stages={recurringStages}
                      baseAmount={amount || '2000'}
                      presets={RECURRING_STAGE_PRESETS}
                      onChange={setRecurringStages}
                    />
                    {recurringStages.length === 0 && (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-teal-600"
                          checked={recurringInf}
                          onChange={(e) => setRecurringInf(e.target.checked)}
                        />
                        <span>每年按通胀 (+2.5%) 自动递增</span>
                      </label>
                    )}
                    <div className="grid grid-cols-2 gap-2.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
                      <div className="block">
                        <span className="text-[11px] text-zinc-500">起效月份（选填）</span>
                        <MonthPicker
                          size="sm"
                          clearable
                          value={optStartMonth}
                          onChange={setOptStartMonth}
                          className="mt-1 w-full"
                        />
                      </div>
                      <div className="block">
                        <span className="text-[11px] text-zinc-500">终止月份（选填）</span>
                        <MonthPicker
                          size="sm"
                          clearable
                          value={optEndMonth}
                          onChange={setOptEndMonth}
                          className="mt-1 w-full"
                        />
                      </div>
                    </div>
                  </AdvancedPlanSection>
                </div>
              )}

              {kind === 'liability' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="block">
                      <span className="text-zinc-500">剩余期数</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={periods}
                        onChange={(e) => setPeriods(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <div className="block">
                      <span className="text-zinc-500">首期扣款月</span>
                      <MonthPicker
                        value={startMonth}
                        onChange={setStartMonth}
                        className="mt-1.5 w-full"
                      />
                    </div>
                    <label className="block">
                      <span className="text-zinc-500">每月扣款日</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={31}
                        value={dayOfMonth}
                        onChange={(e) => setDayOfMonth(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 items-center gap-2.5">
                    <label className="block">
                      <span className="text-zinc-500">机构 / 信用卡（选填）</span>
                      <input
                        type="text"
                        placeholder="如：招行 / 花呗 / 房贷"
                        value={liabilityInstitution}
                        onChange={(e) => setLiabilityInstitution(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    {amount.trim() && periods.trim() && Number(amount) > 0 && Number(periods) > 0 && (
                      <div className="rounded-lg bg-rose-50/75 px-3 py-2 text-[11px] tabular-nums text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">
                        <div className="opacity-75">剩余总待还估算</div>
                        <div className="font-bold">
                          {fmtMoney(D(amount).mul(Number(periods)).toFixed(2))}
                        </div>
                      </div>
                    )}
                  </div>
                  <AdvancedPlanSection
                    title="进阶规划（提前还本 / 阶段月供 · 可选）"
                    badge={
                      liabilityPreps.length + liabilityStages.length > 0
                        ? `${liabilityPreps.length + liabilityStages.length} 项`
                        : null
                    }
                  >
                    <AmountStagesEditor
                      stages={liabilityStages}
                      baseAmount={amount || '3000'}
                      presets={LIABILITY_STAGE_PRESETS}
                      onChange={setLiabilityStages}
                    />
                    <LiabilityPrepaymentsEditor
                      prepayments={liabilityPreps}
                      firstMonthKey={effectiveFirstMonth}
                      onChange={setLiabilityPreps}
                    />
                  </AdvancedPlanSection>
                </div>
              )}

              {kind === 'oneoff' && (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 text-zinc-500">支出分类</div>
                    <Select
                      size="md"
                      variant="bordered"
                      className="w-full"
                      value={oneoffSubKind}
                      onChange={(v) => setOneoffSubKind(v as OneoffPayload['subKind'])}
                      options={ONEOFF_SUBKIND_OPTIONS.map((o) => ({
                        value: o.value,
                        label: o.label,
                      }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="block">
                      <span className="text-zinc-500">发生日期</span>
                      <DatePicker
                        value={date}
                        onChange={(nextDate) => {
                          setDate(nextDate);
                          const nextM = addMonths(nextDate.slice(0, 7), 1);
                          setRepayMonth(nextM < effectiveFirstMonth ? effectiveFirstMonth : nextM);
                        }}
                        className="mt-1.5 w-full"
                      />
                    </div>
                    <div className="flex flex-wrap items-end gap-4 pb-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                          checked={useCreditCard}
                          onChange={(e) => setUseCreditCard(e.target.checked)}
                        />
                        <span>刷卡（下月还）</span>
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                          checked={oneoffRefundable}
                          onChange={(e) => setOneoffRefundable(e.target.checked)}
                        />
                        <span>可退/报销</span>
                      </label>
                    </div>
                  </div>
                  {useCreditCard && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="block">
                        <span className="text-zinc-500">还卡月份</span>
                        <MonthPicker
                          value={repayMonth}
                          onChange={setRepayMonth}
                          className="mt-1.5 w-full"
                        />
                      </div>
                      <label className="block">
                        <span className="text-zinc-500">还卡日</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={31}
                          value={repayDay}
                          onChange={(e) => setRepayDay(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    </div>
                  )}
                  <AdvancedPlanSection
                    title="进阶规划（分笔付款 / 远期调价 · 可选）"
                    badge={oneoffMilestones.length > 0 ? `${oneoffMilestones.length} 笔` : null}
                  >
                    <OneoffMilestonesEditor
                      milestones={oneoffMilestones}
                      baseAmount={amount || '10000'}
                      baseDate={date}
                      priceGrowthAnnual={oneoffPriceGrowth}
                      onChangeMilestones={setOneoffMilestones}
                      onChangePriceGrowth={setOneoffPriceGrowth}
                    />
                  </AdvancedPlanSection>
                </div>
              )}

              {kind === 'financing' && (() => {
                const previewMp =
                  amount.trim() && periods.trim() && Number(amount) > 0 && Number(periods) > 0
                    ? computeFinancingMonthlyPayment({
                        principal: amount.trim(),
                        periods: Number(periods),
                        repaymentMethod: finMethod,
                        annualInterestRate: finMonthlyOverride.trim()
                          ? null
                          : finApr.trim() === ''
                            ? '0'
                            : finApr.trim(),
                        monthlyPaymentOverride: finMonthlyOverride.trim() || null,
                        drawdownDate: date,
                        firstPaymentMonth: startMonth,
                        paymentDayOfMonth: Number(dayOfMonth) || paydayDay,
                        earlySettlement: { mode: 'linear_principal_waive_interest', penaltyRate: '0' },
                      })
                    : null;
                return (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-zinc-500">年化利率 APR (%)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        placeholder="0 表示免息，如 4.5"
                        value={finApr}
                        onChange={(e) => {
                          setFinApr(e.target.value);
                          if (e.target.value) setFinMonthlyOverride('');
                        }}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <div>
                      <div className="mb-1.5 text-zinc-500">还款方式</div>
                      <Select
                        size="md"
                        variant="bordered"
                        className="w-full"
                        value={finMethod}
                        onChange={(v) =>
                          setFinMethod(v as 'equal_installment' | 'equal_principal' | 'interest_only')
                        }
                        options={[
                          { value: 'equal_installment', label: '等额本息' },
                          { value: 'equal_principal', label: '等额本金' },
                          { value: 'interest_only', label: '先息后本' },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="block">
                      <span className="text-zinc-500">提款日期</span>
                      <DatePicker
                        value={date}
                        onChange={setDate}
                        className="mt-1.5 w-full"
                      />
                    </div>
                    <label className="block">
                      <span className="text-zinc-500">还款期数</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={periods}
                        onChange={(e) => setPeriods(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-zinc-500">每月还款日</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={31}
                        value={dayOfMonth}
                        onChange={(e) => setDayOfMonth(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="block">
                      <span className="text-zinc-500">首期还款月</span>
                      <MonthPicker
                        value={startMonth}
                        onChange={setStartMonth}
                        className="mt-1.5 w-full"
                      />
                    </div>
                    <label className="block">
                      <span className="text-zinc-500">手动月供覆写（选填）</span>
                      <MoneyMathInput
                        placeholder="留空按 APR 算"
                        value={finMonthlyOverride}
                        onValueChange={setFinMonthlyOverride}
                        wrapperClassName="mt-1.5"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>

                  {previewMp && (
                    <div className="flex items-center justify-between rounded-lg bg-indigo-50/75 px-3 py-2 text-[11px] tabular-nums text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <span>预计月供</span>
                      <span className="font-bold">{`${fmtMoney(previewMp.toFixed(2))}/月`}</span>
                    </div>
                  )}

                  <AdvancedPlanSection
                    title="进阶规划（免息期 / 提前结清 / 违约金 · 可选）"
                    badge={
                      finSettleMonth
                        ? `${finSettleMonth} 结清`
                        : finFreeMonths
                          ? `免息${finFreeMonths}期`
                          : null
                    }
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] text-zinc-500">前期免息月数</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          placeholder="0"
                          value={finFreeMonths}
                          onChange={(e) => setFinFreeMonths(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-zinc-500">提前结清违约金 (%)</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          min={0}
                          placeholder="0"
                          value={finPenaltyPct}
                          onChange={(e) => setFinPenaltyPct(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    </div>
                    <div className="block">
                      <span className="text-[11px] text-zinc-500">计划提前结清月（选填）</span>
                      <MonthPicker
                        size="sm"
                        clearable
                        value={finSettleMonth}
                        onChange={setFinSettleMonth}
                        className="mt-1 w-full"
                      />
                    </div>
                  </AdvancedPlanSection>
                </div>
                );
              })()}

              {kind === 'investment' && (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 text-zinc-500">投入方式</div>
                    <SegmentedTabs
                      variant="grid"
                      value={invContribMode}
                      onChange={setInvContribMode}
                      items={[
                        {
                          id: 'fixed',
                          label: '固定金额',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'surplus_pct',
                          label: '月余比例',
                          activeClass: 'bg-violet-600 shadow-2xs dark:bg-violet-500',
                          activeTextClass: 'text-white',
                        },
                        {
                          id: 'excess_cash_pct',
                          label: '超备用金归集',
                          activeClass: 'bg-violet-600 shadow-2xs dark:bg-violet-500',
                          activeTextClass: 'text-white',
                        },
                      ]}
                    />
                    {invContribMode !== 'fixed' && (
                      <div className="mt-2 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                          {['20', '30', '50', '70', '100'].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => setInvSurplusPct(pct)}
                              className={`btn-press rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                invSurplusPct === pct
                                  ? 'bg-violet-600 text-white'
                                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                              }`}
                            >
                              {`${pct}%`}
                            </button>
                          ))}
                        </div>
                        <div className="rounded-lg bg-violet-50/75 px-2.5 py-1.5 text-[11px] leading-relaxed text-violet-900 dark:bg-violet-500/12 dark:text-violet-200">
                          {invContribMode === 'surplus_pct'
                            ? '月末自动按当月真实净结余比例投入；花超或结余 ≤ 0 自动少投/停投，不破底线'
                            : '月末自动把账面超出应急备用金的闲钱按比例扫入投资账户'}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 text-zinc-500">资产归属（自动联动曲线）</div>
                    <SegmentedTabs
                      variant="grid"
                      value={invCategory}
                      onChange={(cat) => {
                        setInvCategory(cat);
                        if (cat === 'pension' && invRate === '8') setInvRate('4');
                        else if (cat === 'provident_fund' && invRate === '8') setInvRate('1.5');
                        else if (cat === 'general' && (invRate === '4' || invRate === '1.5')) setInvRate('8');
                      }}
                      items={[
                        {
                          id: 'general',
                          label: '普通定投',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                        },
                        {
                          id: 'pension',
                          label: '养老保险',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-sky-700 dark:text-sky-300',
                        },
                        {
                          id: 'provident_fund',
                          label: '公积金储备',
                          activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                          activeTextClass: 'text-indigo-700 dark:text-indigo-300',
                        },
                      ]}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="mb-1.5 text-zinc-500">投入周期</div>
                      <SegmentedTabs
                        variant="grid"
                        value={invFreq}
                        onChange={setInvFreq}
                        items={[
                          {
                            id: 'monthly',
                            label: '每月定投',
                            activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                            activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                          },
                          {
                            id: 'yearly',
                            label: '每年投入',
                            activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                            activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                          },
                        ]}
                      />
                    </div>
                    {invFreq === 'yearly' ? (
                      <label className="block">
                        <span className="text-zinc-500">每年几月投入</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={12}
                          value={invMonth}
                          onChange={(e) => setInvMonth(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    ) : invContribMode !== 'fixed' ? (
                      <div className="flex flex-col justify-end">
                        <span className="text-zinc-500">扣款时机</span>
                        <div className="mt-1.5 flex h-[38px] items-center rounded-xl border border-zinc-200/80 bg-zinc-100/70 px-3 text-xs font-medium text-zinc-500 sm:h-[30px] sm:rounded-lg dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                          月末自动结算
                        </div>
                      </div>
                    ) : (
                      <label className="block">
                        <span className="text-zinc-500">每月几号扣款</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={31}
                          value={dayOfMonth}
                          onChange={(e) => setDayOfMonth(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-zinc-500">预期收益率 (%)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        placeholder="如 8"
                        value={invRate}
                        onChange={(e) => setInvRate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <div>
                      <div className="mb-1.5 text-zinc-500">收益率口径</div>
                      <SegmentedTabs
                        variant="grid"
                        value={invRatePeriod}
                        onChange={setInvRatePeriod}
                        items={[
                          {
                            id: 'annual',
                            label: '年化 %',
                            activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                            activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                          },
                          {
                            id: 'monthly',
                            label: '月化 %',
                            activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                            activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-violet-50/75 px-3 py-1.5 text-[11px] text-violet-800 tabular-nums dark:bg-violet-500/15 dark:text-violet-300">
                    <span>复利折算</span>
                    <span className="font-semibold">
                      {`年化 ${invRatePreview.effectiveAnnualRatePct}% · 月化 ${invRatePreview.effectiveMonthlyRatePct}%`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-zinc-500">已有持仓 (选填)</span>
                      <MoneyMathInput
                        placeholder="0"
                        value={invInitialPrincipal}
                        onValueChange={setInvInitialPrincipal}
                        wrapperClassName="mt-1.5"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-zinc-500">投资目标 (选填)</span>
                      <MoneyMathInput
                        placeholder="如 200000"
                        value={invTargetAmount}
                        onValueChange={setInvTargetAmount}
                        wrapperClassName="mt-1.5"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                  </div>

                  <AdvancedPlanSection
                    title={
                      invContribMode !== 'fixed'
                        ? '进阶规划（单月上限 / 起投门槛 / 多阶段收益 / 提取 · 可选）'
                        : '进阶规划（阶梯投入 / 多阶段收益 / 冲击与提取 · 可选）'
                    }
                    badge={
                      invContribStages.length + invStages.length + invEvents.length > 0 ||
                      (invContribMode !== 'fixed' && (invMonthlyCap || invMonthlyMin))
                        ? `${invContribStages.length + invStages.length + invEvents.length + (invContribMode !== 'fixed' && invMonthlyCap ? 1 : 0) + (invContribMode !== 'fixed' && invMonthlyMin ? 1 : 0)} 项`
                        : null
                    }
                  >
                    {invContribMode !== 'fixed' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="text-[11px] text-zinc-500">单月投入上限 (选填)</span>
                          <MoneyMathInput
                            placeholder="不限"
                            value={invMonthlyCap}
                            onValueChange={setInvMonthlyCap}
                            wrapperClassName="mt-1"
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-zinc-500">起投门槛 (选填)</span>
                          <MoneyMathInput
                            placeholder="如 500"
                            value={invMonthlyMin}
                            onValueChange={setInvMonthlyMin}
                            wrapperClassName="mt-1"
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      </div>
                    ) : (
                      <AmountStagesEditor
                        stages={invContribStages}
                        baseAmount={amount || '2000'}
                        title="定投投入额分阶段"
                        presets={INVESTMENT_CONTRIB_PRESETS}
                        onChange={setInvContribStages}
                      />
                    )}

                    <div className="border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                      <RateStagesEditor
                        stages={invStages}
                        defaultRate={invRate || '8'}
                        title="多阶段收益率"
                        emptyHint="按阶段模拟牛熊周期收益率"
                        onChange={setInvStages}
                      />
                    </div>

                    <InvestmentEventsEditor
                      events={invEvents}
                      firstMonthKey={effectiveFirstMonth}
                      onChange={setInvEvents}
                    />

                    <div className="space-y-2.5 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                      {invContribMode !== 'excess_cash_pct' && (
                        <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-700 dark:text-zinc-300">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-violet-600 dark:accent-violet-400"
                            checked={invPauseGuard}
                            onChange={(e) => setInvPauseGuard(e.target.checked)}
                          />
                          <span>
                            {invContribMode === 'surplus_pct'
                              ? '扣款后若跌破备用金，自动缩减至守住备用金的额度'
                              : '遇备用金缺口时自动暂停当月定投'}
                          </span>
                        </label>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500">后期提取回流（选填）</span>
                        <Select
                          size="sm"
                          variant="bordered"
                          className="w-[126px]"
                          align="right"
                          value={invWithdrawMode}
                          onChange={(v) => {
                            setInvWithdrawMode(v as 'none' | 'fixed' | 'annual_pct');
                            if (v === 'annual_pct' && !invWithdrawVal) setInvWithdrawVal('4');
                          }}
                          options={[
                            { value: 'none', label: '不提取' },
                            { value: 'fixed', label: '每月固定提取' },
                            { value: 'annual_pct', label: '按年化比例提取' },
                          ]}
                        />
                      </div>

                      {invWithdrawMode !== 'none' && (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="block">
                            <span className="text-zinc-500">提取起始月</span>
                            <MonthPicker
                              value={invWithdrawStart}
                              onChange={setInvWithdrawStart}
                              className="mt-1.5 w-full"
                            />
                          </div>
                          <label className="block">
                            <span className="text-zinc-500">
                              {invWithdrawMode === 'fixed' ? '每月提取金额 (¥)' : '年化提取比例 (%)'}
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              step={invWithdrawMode === 'fixed' ? '100' : '0.5'}
                              placeholder={invWithdrawMode === 'fixed' ? '如 3000' : '如 4'}
                              value={invWithdrawVal}
                              onChange={(e) => setInvWithdrawVal(e.target.value)}
                              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold tabular-nums sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </AdvancedPlanSection>
                </div>
              )}
            </div>
          </SmoothHeightPanel>

          {/* 3-Way Branch Mode: Certain / Choice (Do vs Skip) / Probability */}
          <div className="rounded-xl bg-zinc-50 p-3.5 space-y-2.5 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                <GitBranch className="h-4 w-4 text-teal-600 sm:h-3.5 sm:w-3.5 dark:text-teal-400" />
                <span>分支模式</span>
              </span>
              <span
                className={`font-bold tabular-nums ${
                  branchMode === 'choice'
                    ? 'text-violet-700 dark:text-violet-400'
                    : branchMode === 'probability'
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {branchMode === 'choice'
                  ? '做与不做 · 抉择'
                  : branchMode === 'probability'
                    ? `${probability}% 概率分支`
                    : '100% 确定'}
              </span>
            </div>

            <SegmentedTabs
              variant="grid"
              value={branchMode}
              onChange={(m) => {
                setBranchMode(m);
                if (m === 'probability' && (probability <= 0 || probability >= 100)) {
                  setProbability(50);
                }
              }}
              items={[
                {
                  id: 'certain',
                  label: '确定发生',
                  activeClass: 'bg-white shadow-2xs dark:bg-zinc-800',
                  activeTextClass: 'text-zinc-900 dark:text-zinc-50',
                },
                {
                  id: 'choice',
                  label: '做 / 不做',
                  activeClass: 'bg-violet-600 shadow-2xs dark:bg-violet-500',
                  activeTextClass: 'text-white',
                },
                {
                  id: 'probability',
                  label: '概率事件',
                  activeClass: 'bg-teal-600 shadow-2xs dark:bg-teal-500',
                  activeTextClass: 'text-white',
                },
              ]}
            />

            {branchMode === 'choice' && (
              <div className="rounded-lg bg-violet-50/75 px-2.5 py-1.5 text-[11px] text-violet-900 dark:bg-violet-500/15 dark:text-violet-200">
                并行对比「做」与「不做」两条轨迹及差额，不做 50% 混合平均
              </div>
            )}

            {branchMode === 'probability' && (
              <ProbabilitySlider
                value={probability}
                onChange={(next) => {
                  setProbability(next);
                  if (next >= 100) setBranchMode('certain');
                }}
              />
            )}

            {branchMode !== 'certain' && (
              <label className="block pt-0.5">
                <span className="text-[11px] text-zinc-500">
                  {branchMode === 'choice'
                    ? '不做时的替代金额（默认 ¥0）'
                    : '未发生时的备选金额（默认 ¥0）'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={altAmount}
                  onChange={(e) => setAltAmount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
            )}
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-zinc-100 px-5 py-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={requestClose}
            className="btn-press rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 sm:rounded-lg sm:px-3 sm:py-1.5 sm:text-xs dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            取消
          </button>
          <button
            type="submit"
            className="btn-press flex-1 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 sm:flex-none sm:rounded-lg sm:px-4 sm:py-1.5 sm:text-xs dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            保存条目
          </button>
        </div>
      </form>
    </div>
  );
}
