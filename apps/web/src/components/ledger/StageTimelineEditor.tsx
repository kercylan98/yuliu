import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  D,
  addMonths,
  computeEntryPreviewSeries,
  type AmountStage,
  type Entry,
  type InvestmentOneoffEvent,
  type Ledger,
  type LiabilityPrepayment,
  type OneoffMilestone,
  type PrePeriod,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';
import { DatePicker, MonthPicker } from '../common/DatePicker.js';

function mkId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ==================== 1. Collapsible Progressive Disclosure Accordion ====================

export function AdvancedPlanSection({
  title = '进阶规划（分阶段 / 调价 / 特殊规则）',
  badge,
  defaultOpen = false,
  children,
}: {
  title?: string;
  badge?: string | null;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/70 transition-colors dark:border-zinc-800 dark:bg-zinc-900/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
          <span className="truncate text-xs font-semibold text-zinc-700 dark:text-zinc-200">
            {title}
          </span>
          {badge && (
            <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
              {badge}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && (
        <div className="space-y-3 border-t border-zinc-200/70 px-3.5 py-3 dark:border-zinc-800/80">
          {children}
        </div>
      )}
    </div>
  );
}

// ==================== 2. Pure SVG In-Drawer Mini Sparkline Preview ====================

export function EntryMiniSparkline({
  entry,
  ledger,
  prePeriod,
  allEntries,
}: {
  entry: Entry;
  ledger: Ledger;
  prePeriod: PrePeriod;
  allEntries?: Entry[];
}) {
  const isInv = entry.kind === 'investment';
  const [invMode, setInvMode] = useState<'portfolio' | 'flow'>('portfolio');

  const points = useMemo(
    () => computeEntryPreviewSeries(entry, ledger, prePeriod, allEntries),
    [entry, ledger, prePeriod, allEntries],
  );

  const values = useMemo(
    () =>
      points.map((pt) =>
        isInv && invMode === 'portfolio'
          ? D(pt.portfolioValue ?? '0').toNumber()
          : D(pt.amount).toNumber(),
      ),
    [points, isInv, invMode],
  );

  if (values.length < 2) return null;

  const maxV = Math.max(...values, 1);
  const minV = Math.min(...values, 0);
  const span = Math.max(maxV - minV, 1);
  const W = 280;
  const H = 54;
  const padY = 6;

  // Downsample visually to <= 80 points for ultra-crisp rendering even on 360-month horizons
  const stride = Math.max(1, Math.floor(values.length / 80));
  const sampled: Array<{ x: number; y: number; v: number }> = [];
  for (let i = 0; i < values.length; i += stride) {
    const x = (i / (values.length - 1)) * W;
    const y = H - padY - ((values[i] - minV) / span) * (H - padY * 2);
    sampled.push({ x, y, v: values[i] });
  }
  if ((values.length - 1) % stride !== 0) {
    const lastIdx = values.length - 1;
    sampled.push({
      x: W,
      y: H - padY - ((values[lastIdx] - minV) / span) * (H - padY * 2),
      v: values[lastIdx],
    });
  }

  const linePath = sampled
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${W},${H} L0,${H} Z`;

  const firstVal = values[0];
  const lastVal = values[values.length - 1];
  const peakVal = Math.max(...values);

  const strokeColor =
    entry.kind === 'income'
      ? '#0d9488'
      : entry.kind === 'investment'
        ? '#7c3aed'
        : '#f59e0b';

  return (
    <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          <TrendingUp className="h-3.5 w-3.5" style={{ color: strokeColor }} />
          <span>
            {isInv
              ? invMode === 'portfolio'
                ? '预期市值走势'
                : '每期现金投入/提取'
              : '未来走势预览'}
          </span>
          <span className="text-[10px] text-zinc-400 tabular-nums">
            {`(${points.length}个月)`}
          </span>
        </div>
        {isInv && (
          <div className="flex rounded-md bg-zinc-100 p-0.5 text-[10px] dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setInvMode('portfolio')}
              className={`rounded px-1.5 py-0.5 font-medium transition ${
                invMode === 'portfolio'
                  ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-700 dark:text-violet-300'
                  : 'text-zinc-500'
              }`}
            >
              市值
            </button>
            <button
              type="button"
              onClick={() => setInvMode('flow')}
              className={`rounded px-1.5 py-0.5 font-medium transition ${
                invMode === 'flow'
                  ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-700 dark:text-violet-300'
                  : 'text-zinc-500'
              }`}
            >
              投入
            </button>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-[54px] w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`spark-${entry.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#spark-${entry.id})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-400 tabular-nums">
        <span>
          首期 <strong className="text-zinc-700 dark:text-zinc-200">{fmtCompactMoney(firstVal)}</strong>
        </span>
        <span>
          峰值 <strong className="text-zinc-700 dark:text-zinc-200">{fmtCompactMoney(peakVal)}</strong>
        </span>
        <span>
          末期 <strong className="text-zinc-700 dark:text-zinc-200">{fmtCompactMoney(lastVal)}</strong>
        </span>
      </div>
    </div>
  );
}

// ==================== 3. Unified AmountStagesEditor (Fixed Tier + Rate Growth + Presets) ====================

export interface StagePreset {
  label: string;
  build: (baseAmount: string) => AmountStage[];
}

export function AmountStagesEditor({
  stages,
  baseAmount,
  firstMonthKey,
  disabled,
  title = '分阶段金额 / 涨跌幅',
  emptyHint = '支持按阶段设固定金额（填 0 即暂停）或按年/月比例涨跌',
  presets = [],
  onChange,
}: {
  stages: AmountStage[];
  baseAmount: string;
  firstMonthKey?: string;
  disabled?: boolean;
  title?: string;
  emptyHint?: string;
  presets?: StagePreset[];
  onChange: (next: AmountStage[]) => void;
}) {
  const addStage = (mode: 'fixed' | 'rate' = 'fixed') => {
    const last = stages[stages.length - 1];
    let fromMonth = 1;
    let updated = [...stages];
    if (last) {
      if (last.toMonth === null) {
        const splitAt = last.fromMonth + 35;
        updated = [
          ...stages.slice(0, -1),
          { ...last, toMonth: splitAt },
        ];
        fromMonth = splitAt + 1;
      } else {
        fromMonth = last.toMonth + 1;
      }
    }
    const baseNum = Math.max(0, D(baseAmount || '0').toNumber());
    const nextStage: AmountStage =
      mode === 'fixed'
        ? {
            id: mkId('ast'),
            fromMonth,
            toMonth: null,
            mode: 'fixed',
            amount: String(Math.round(baseNum > 0 ? baseNum : 2000)),
          }
        : {
            id: mkId('ast'),
            fromMonth,
            toMonth: null,
            mode: 'rate',
            rate: '5',
            period: 'annual',
          };
    onChange([...updated, nextStage]);
  };

  const patchStage = (id: string, patch: Partial<AmountStage>) => {
    onChange(stages.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeStage = (id: string) => {
    onChange(stages.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
          {title}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => addStage('fixed')}
            className="btn-press inline-flex items-center gap-0.5 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 disabled:opacity-40 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-800"
          >
            <Plus className="h-3 w-3" />
            <span>金额阶段</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => addStage('rate')}
            className="btn-press inline-flex items-center gap-0.5 rounded-md bg-white px-2 py-1 text-[11px] font-medium text-teal-700 ring-1 ring-teal-200 hover:bg-teal-50/70 disabled:opacity-40 dark:bg-zinc-900 dark:text-teal-300 dark:ring-teal-500/30 dark:hover:bg-teal-500/10"
          >
            <Plus className="h-3 w-3" />
            <span>比例涨跌</span>
          </button>
        </div>
      </div>

      {/* One-tap smart presets */}
      {presets.length > 0 && !disabled && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((pr) => (
            <button
              key={pr.label}
              type="button"
              onClick={() => onChange(pr.build(baseAmount))}
              className="btn-press inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-zinc-600 ring-1 ring-zinc-200/90 hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
            >
              <Zap className="h-2.5 w-2.5 text-teal-500" />
              <span>{pr.label}</span>
            </button>
          ))}
        </div>
      )}

      {stages.length === 0 ? (
        <p className="text-[11px] text-zinc-400">{emptyHint}</p>
      ) : (
        <div className="space-y-2">
          {stages.map((st, idx) => (
            <div
              key={st.id}
              className="rounded-lg border border-zinc-200/80 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-400 tabular-nums">
                    {`阶段 ${idx + 1}`}
                  </span>
                  {firstMonthKey && (
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
                      {st.toMonth
                        ? `${addMonths(firstMonthKey, Math.max(0, st.fromMonth - 1))} ~ ${addMonths(firstMonthKey, Math.max(0, st.toMonth - 1))}`
                        : `${addMonths(firstMonthKey, Math.max(0, st.fromMonth - 1))} 起`}
                    </span>
                  )}
                  <div className="flex rounded-md bg-zinc-100 p-0.5 text-[10px] dark:bg-zinc-800">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        patchStage(st.id, {
                          mode: 'fixed',
                          amount: st.amount ?? (baseAmount || '0'),
                        })
                      }
                      className={`rounded px-1.5 py-0.5 font-medium transition ${
                        st.mode === 'fixed'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-zinc-500'
                      }`}
                    >
                      固定金额
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        patchStage(st.id, {
                          mode: 'rate',
                          rate: st.rate ?? '5',
                          period: st.period ?? 'annual',
                        })
                      }
                      className={`rounded px-1.5 py-0.5 font-medium transition ${
                        st.mode === 'rate'
                          ? 'bg-white text-teal-700 shadow-2xs dark:bg-zinc-700 dark:text-teal-300'
                          : 'text-zinc-500'
                      }`}
                    >
                      按比例涨跌
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeStage(st.id)}
                  className="btn-icon rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  title="删除阶段"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-12 items-center gap-1.5">
                <div className="col-span-3">
                  <span className="block text-[10px] text-zinc-400">起始月</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={1200}
                    disabled={disabled}
                    value={st.fromMonth}
                    onChange={(e) =>
                      patchStage(st.id, { fromMonth: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="mt-0.5 w-full rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div className="col-span-3">
                  <span className="block text-[10px] text-zinc-400">结束月(空=长期)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={st.fromMonth}
                    max={1200}
                    placeholder="长期"
                    disabled={disabled}
                    value={st.toMonth ?? ''}
                    onChange={(e) =>
                      patchStage(st.id, {
                        toMonth: e.target.value === '' ? null : Math.max(st.fromMonth, Number(e.target.value) || st.fromMonth),
                      })
                    }
                    className="mt-0.5 w-full rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>

                {st.mode === 'fixed' ? (
                  <div className="col-span-6">
                    <span className="block text-[10px] text-zinc-400">阶段金额（0=暂停）</span>
                    <div className="relative mt-0.5">
                      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-zinc-400">
                        ¥
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min={0}
                        disabled={disabled}
                        value={st.amount ?? ''}
                        onChange={(e) => patchStage(st.id, { amount: e.target.value })}
                        className="w-full rounded-md border border-zinc-200 bg-white py-1 pl-5 pr-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="col-span-3">
                      <span className="block text-[10px] text-zinc-400">涨跌幅 %</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        disabled={disabled}
                        value={st.rate ?? '0'}
                        onChange={(e) => patchStage(st.id, { rate: e.target.value })}
                        className="mt-0.5 w-full rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </div>
                    <div className="col-span-3">
                      <span className="block text-[10px] text-zinc-400">口径</span>
                      <div className="mt-0.5 flex rounded-md bg-zinc-100 p-0.5 text-[10px] dark:bg-zinc-800">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => patchStage(st.id, { period: 'annual' })}
                          className={`flex-1 rounded py-1 font-medium ${
                            (st.period ?? 'annual') === 'annual'
                              ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                              : 'text-zinc-500'
                          }`}
                        >
                          年
                        </button>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => patchStage(st.id, { period: 'monthly' })}
                          className={`flex-1 rounded py-1 font-medium ${
                            st.period === 'monthly'
                              ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                              : 'text-zinc-500'
                          }`}
                        >
                          月
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== 4. Investment Special Events (Top-up / Redeem / Market Shock) ====================

export function InvestmentEventsEditor({
  events,
  firstMonthKey,
  disabled,
  onChange,
}: {
  events: InvestmentOneoffEvent[];
  firstMonthKey: string;
  disabled?: boolean;
  onChange: (next: InvestmentOneoffEvent[]) => void;
}) {
  const { tr } = usePreferences();
  const addEvent = (kind: InvestmentOneoffEvent['kind']) => {
    const defaultMonth = addMonths(firstMonthKey, kind === 'shock' ? 36 : 12);
    onChange([
      ...events,
      kind === 'shock'
        ? { id: mkId('ie'), month: defaultMonth, kind: 'shock', shockPct: '-25', label: tr('市场回撤压测') }
        : kind === 'topup'
          ? { id: mkId('ie'), month: defaultMonth, kind: 'topup', amount: '20000', label: tr('奖金加仓') }
          : { id: mkId('ie'), month: defaultMonth, kind: 'redeem', amount: '50000', label: tr('部分止盈赎回') },
    ]);
  };

  return (
    <div className="space-y-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/80">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
          单次加仓 / 赎回 / 市场波动事件
        </span>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => addEvent('topup')}
            className="btn-press rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 dark:bg-zinc-900 dark:text-violet-300 dark:ring-violet-500/30"
          >
            + 加仓
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => addEvent('redeem')}
            className="btn-press rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-teal-700 ring-1 ring-teal-200 hover:bg-teal-50 dark:bg-zinc-900 dark:text-teal-300 dark:ring-teal-500/30"
          >
            + 赎回
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => addEvent('shock')}
            className="btn-press rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 dark:bg-zinc-900 dark:text-rose-300 dark:ring-rose-500/30"
          >
            + 价格冲击%
          </button>
        </div>
      </div>

      {events.length === 0 ? (
        <p className="text-[11px] text-zinc-400">
          可模拟某月追加一笔奖金、临时赎回用钱，或测试熊市突然回撤 -25% 时的资产抗压度
        </p>
      ) : (
        <div className="space-y-1.5">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="grid grid-cols-12 items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <span
                className={`col-span-3 rounded px-1.5 py-0.5 text-center text-[10px] font-semibold ${
                  ev.kind === 'shock'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                    : ev.kind === 'redeem'
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                      : 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                }`}
              >
                {ev.kind === 'shock' ? '价格波动' : ev.kind === 'redeem' ? '部分赎回' : '单次加仓'}
              </span>
              <MonthPicker
                size="xs"
                disabled={disabled}
                value={ev.month}
                onChange={(v) =>
                  onChange(events.map((x) => (x.id === ev.id ? { ...x, month: v } : x)))
                }
                className="col-span-4"
              />
              {ev.kind === 'shock' ? (
                <div className="relative col-span-4">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="1"
                    disabled={disabled}
                    value={ev.shockPct ?? '-20'}
                    onChange={(e) =>
                      onChange(
                        events.map((x) => (x.id === ev.id ? { ...x, shockPct: e.target.value } : x)),
                      )
                    }
                    className="w-full rounded border border-zinc-200 bg-white py-1 pl-2 pr-5 text-[11px] font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400">
                    %
                  </span>
                </div>
              ) : (
                <input
                  type="number"
                  inputMode="decimal"
                  step="100"
                  disabled={disabled}
                  value={ev.amount ?? '0'}
                  onChange={(e) =>
                    onChange(
                      events.map((x) => (x.id === ev.id ? { ...x, amount: e.target.value } : x)),
                    )
                  }
                  className="col-span-4 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(events.filter((x) => x.id !== ev.id))}
                className="btn-icon col-span-1 flex justify-center text-zinc-400 hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== 5. Liability Prepayments Editor ====================

export function LiabilityPrepaymentsEditor({
  prepayments,
  firstMonthKey,
  disabled,
  onChange,
}: {
  prepayments: LiabilityPrepayment[];
  firstMonthKey: string;
  disabled?: boolean;
  onChange: (next: LiabilityPrepayment[]) => void;
}) {
  const { tr } = usePreferences();
  const addPrep = () => {
    onChange([
      ...prepayments,
      {
        id: mkId('prep'),
        month: addMonths(firstMonthKey, 12),
        amount: '50000',
        mode: 'shorten_term',
        label: tr('提前还本'),
      },
    ]);
  };

  return (
    <div className="space-y-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/80">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
          计划提前还本（缩期数 / 降月供）
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={addPrep}
          className="btn-press inline-flex items-center gap-0.5 rounded-md bg-white px-2 py-1 text-[10px] font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-700"
        >
          <Plus className="h-3 w-3" />
          <span>添加提前还本</span>
        </button>
      </div>

      {prepayments.length === 0 ? (
        <p className="text-[11px] text-zinc-400">
          指定某月额外偿还一笔本金，自动计算缩短剩余期数或降低后续月供
        </p>
      ) : (
        <div className="space-y-1.5">
          {prepayments.map((pr) => (
            <div
              key={pr.id}
              className="space-y-1.5 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <div className="grid grid-cols-12 items-center gap-1.5">
                <MonthPicker
                  size="xs"
                  disabled={disabled}
                  value={pr.month}
                  onChange={(v) =>
                    onChange(
                      prepayments.map((x) => (x.id === pr.id ? { ...x, month: v } : x)),
                    )
                  }
                  className="col-span-5"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="100"
                  disabled={disabled}
                  value={pr.amount}
                  onChange={(e) =>
                    onChange(
                      prepayments.map((x) => (x.id === pr.id ? { ...x, amount: e.target.value } : x)),
                    )
                  }
                  className="col-span-6 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(prepayments.filter((x) => x.id !== pr.id))}
                  className="btn-icon col-span-1 flex justify-center text-zinc-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex rounded-md bg-zinc-100 p-0.5 text-[10px] dark:bg-zinc-800">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange(
                      prepayments.map((x) =>
                        x.id === pr.id ? { ...x, mode: 'shorten_term' } : x,
                      ),
                    )
                  }
                  className={`flex-1 rounded py-1 font-medium ${
                    pr.mode === 'shorten_term'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-zinc-500'
                  }`}
                >
                  月供不变 · 缩短剩余期数
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange(
                      prepayments.map((x) =>
                        x.id === pr.id ? { ...x, mode: 'reduce_payment' } : x,
                      ),
                    )
                  }
                  className={`flex-1 rounded py-1 font-medium ${
                    pr.mode === 'reduce_payment'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-zinc-500'
                  }`}
                >
                  期数不变 · 降低后续月供
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== 6. Oneoff Split Milestones + Future Price Growth Editor ====================

export function OneoffMilestonesEditor({
  milestones,
  baseAmount,
  baseDate,
  priceGrowthAnnual,
  disabled,
  onChangeMilestones,
  onChangePriceGrowth,
}: {
  milestones: OneoffMilestone[];
  baseAmount: string;
  baseDate: string;
  priceGrowthAnnual?: string | null;
  disabled?: boolean;
  onChangeMilestones: (next: OneoffMilestone[]) => void;
  onChangePriceGrowth: (next: string | null) => void;
}) {
  const { tr } = usePreferences();
  const split3070 = () => {
    const tot = Math.max(0, D(baseAmount || '10000').toNumber());
    const d1 = baseDate || '2027-01-15';
    const d2 = `${addMonths(d1.slice(0, 7), 2)}-${d1.slice(8, 10) || '15'}`;
    onChangeMilestones([
      { id: mkId('ms'), date: d1, amount: String(Math.round(tot * 0.3)), label: tr('定金 30%') },
      { id: mkId('ms'), date: d2, amount: String(Math.round(tot * 0.7)), label: tr('尾款 70%') },
    ]);
  };

  const addMilestone = () => {
    const lastDate = milestones[milestones.length - 1]?.date || baseDate || '2027-01-15';
    const nextDate = `${addMonths(lastDate.slice(0, 7), 1)}-${lastDate.slice(8, 10) || '15'}`;
    onChangeMilestones([
      ...milestones,
      { id: mkId('ms'), date: nextDate, amount: '5000', label: tr(`第${milestones.length + 1}笔`) },
    ]);
  };

  const milestoneSum = milestones.reduce((s, m) => s.plus(D(m.amount)), D(0));

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
            分笔付款节点（定金 / 中期 / 尾款）
          </span>
          <div className="flex gap-1">
            {milestones.length === 0 && !disabled && (
              <button
                type="button"
                onClick={split3070}
                className="btn-press inline-flex items-center gap-0.5 rounded-md bg-white px-2 py-1 text-[10px] font-medium text-teal-700 ring-1 ring-teal-200 hover:bg-teal-50 dark:bg-zinc-900 dark:text-teal-300 dark:ring-teal-500/30"
              >
                <Zap className="h-2.5 w-2.5" />
                <span>拆 30%+70%</span>
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={addMilestone}
              className="btn-press inline-flex items-center gap-0.5 rounded-md bg-white px-2 py-1 text-[10px] font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-700"
            >
              <Plus className="h-3 w-3" />
              <span>加一笔</span>
            </button>
          </div>
        </div>

        {milestones.length === 0 ? (
          <p className="text-[11px] text-zinc-400">
            装修、购车、婚礼等大额支出可拆为多笔按日期扣款，仍归在同一条目下管理
          </p>
        ) : (
          <div className="space-y-1.5">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="grid grid-cols-12 items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                <input
                  type="text"
                  placeholder="阶段名"
                  disabled={disabled}
                  value={m.label ?? ''}
                  onChange={(e) =>
                    onChangeMilestones(
                      milestones.map((x) => (x.id === m.id ? { ...x, label: e.target.value } : x)),
                    )
                  }
                  className="col-span-3 rounded border border-zinc-200 bg-white px-1.5 py-1 text-[11px] dark:border-zinc-700 dark:bg-zinc-900"
                />
                <DatePicker
                  size="xs"
                  disabled={disabled}
                  value={m.date}
                  onChange={(v) =>
                    onChangeMilestones(
                      milestones.map((x) => (x.id === m.id ? { ...x, date: v } : x)),
                    )
                  }
                  className="col-span-4"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  disabled={disabled}
                  value={m.amount}
                  onChange={(e) =>
                    onChangeMilestones(
                      milestones.map((x) => (x.id === m.id ? { ...x, amount: e.target.value } : x)),
                    )
                  }
                  className="col-span-4 rounded border border-zinc-200 bg-white px-1.5 py-1 text-[11px] font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeMilestones(milestones.filter((x) => x.id !== m.id))}
                  className="btn-icon col-span-1 flex justify-center text-zinc-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="flex justify-between px-1 text-[11px] text-zinc-500 tabular-nums">
              <span>分笔合计（覆盖单笔总额）</span>
              <strong className="text-zinc-800 dark:text-zinc-200">{fmtMoney(milestoneSum.toFixed(2))}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Future price escalation / depreciation */}
      <label className="block border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-zinc-600 dark:text-zinc-300">
            远期价格年化变动 %（选填）
          </span>
          <span className="text-[10px] text-zinc-400">正数=涨价/通胀 · 负数=降价</span>
        </div>
        <input
          type="number"
          inputMode="decimal"
          step="0.5"
          placeholder="例如 2.5（默认 0 不变）"
          disabled={disabled}
          value={priceGrowthAnnual ?? ''}
          onChange={(e) => onChangePriceGrowth(e.target.value === '' ? null : e.target.value)}
          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
        />
      </label>
    </div>
  );
}

// ==================== Category Quick Presets Library ====================

export const INCOME_STAGE_PRESETS: StagePreset[] = [
  {
    label: '每年稳涨 5%',
    build: () => [
      { id: mkId('ip'), fromMonth: 1, toMonth: null, mode: 'rate', rate: '5', period: 'annual' },
    ],
  },
  {
    label: '前10年+10% → 后降档',
    build: () => [
      { id: mkId('ip'), fromMonth: 1, toMonth: 120, mode: 'rate', rate: '10', period: 'annual' },
      { id: mkId('ip'), fromMonth: 121, toMonth: 180, mode: 'rate', rate: '0', period: 'annual' },
      { id: mkId('ip'), fromMonth: 181, toMonth: null, mode: 'rate', rate: '-10', period: 'annual' },
    ],
  },
  {
    label: '3年后涨薪30%',
    build: (base) => {
      const b = Math.max(0, D(base || '10000').toNumber());
      return [
        { id: mkId('ip'), fromMonth: 1, toMonth: 36, mode: 'fixed', amount: String(Math.round(b)) },
        { id: mkId('ip'), fromMonth: 37, toMonth: null, mode: 'fixed', amount: String(Math.round(b * 1.3)) },
      ];
    },
  },
];

export const RECURRING_STAGE_PRESETS: StagePreset[] = [
  {
    label: '通胀 +2.5%/年',
    build: () => [
      { id: mkId('rp'), fromMonth: 1, toMonth: null, mode: 'rate', rate: '2.5', period: 'annual' },
    ],
  },
  {
    label: '2年后涨 10%',
    build: (base) => {
      const b = Math.max(0, D(base || '2000').toNumber());
      return [
        { id: mkId('rp'), fromMonth: 1, toMonth: 24, mode: 'fixed', amount: String(Math.round(b)) },
        { id: mkId('rp'), fromMonth: 25, toMonth: null, mode: 'fixed', amount: String(Math.round(b * 1.1)) },
      ];
    },
  },
  {
    label: '3年后归零',
    build: (base) => {
      const b = Math.max(0, D(base || '2000').toNumber());
      return [
        { id: mkId('rp'), fromMonth: 1, toMonth: 36, mode: 'fixed', amount: String(Math.round(b)) },
        { id: mkId('rp'), fromMonth: 37, toMonth: null, mode: 'fixed', amount: '0' },
      ];
    },
  },
];

export const INVESTMENT_CONTRIB_PRESETS: StagePreset[] = [
  {
    label: '阶梯加仓 (3年翻倍)',
    build: (base) => {
      const b = Math.max(500, D(base || '2000').toNumber());
      return [
        { id: mkId('cp'), fromMonth: 1, toMonth: 36, mode: 'fixed', amount: String(Math.round(b)) },
        { id: mkId('cp'), fromMonth: 37, toMonth: 120, mode: 'fixed', amount: String(Math.round(b * 2)) },
        { id: mkId('cp'), fromMonth: 121, toMonth: null, mode: 'fixed', amount: String(Math.round(b * 2.5)) },
      ];
    },
  },
  {
    label: '投入每年+5%',
    build: () => [
      { id: mkId('cp'), fromMonth: 1, toMonth: null, mode: 'rate', rate: '5', period: 'annual' },
    ],
  },
  {
    label: '10年后停止投入',
    build: (base) => {
      const b = Math.max(500, D(base || '2000').toNumber());
      return [
        { id: mkId('cp'), fromMonth: 1, toMonth: 120, mode: 'fixed', amount: String(Math.round(b)) },
        { id: mkId('cp'), fromMonth: 121, toMonth: null, mode: 'fixed', amount: '0' },
      ];
    },
  },
];

export const LIABILITY_STAGE_PRESETS: StagePreset[] = [
  {
    label: '第2年起月供降 8%',
    build: (base) => {
      const b = Math.max(0, D(base || '3000').toNumber());
      return [
        { id: mkId('lp'), fromMonth: 1, toMonth: 12, mode: 'fixed', amount: String(Math.round(b)) },
        { id: mkId('lp'), fromMonth: 13, toMonth: null, mode: 'fixed', amount: String(Math.round(b * 0.92)) },
      ];
    },
  },
];
