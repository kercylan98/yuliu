import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  D,
  toChartNumber,
  type MonthlyColumnMeta,
  type MonthlyView,
  type RunSummary,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
import { usePreferences } from '../../lib/preferences.js';

// ================= 1. Net Worth & Compounding Wealth Chart =================

export function NetWorthWealthChart({
  monthlyViews,
  summary,
  height = 345,
  onSelectPeriod,
}: {
  monthlyViews: MonthlyView[];
  summary: RunSummary;
  height?: number | string;
  onSelectPeriod?: (mv: MonthlyView) => void;
}) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [pinnedPeriod, setPinnedPeriod] = useState<number | null>(null);

  const hasInv = Boolean(summary.investmentSummary?.hasInvestments);
  const overallTarget = summary.investmentSummary?.overallTargetAmount
    ? toChartNumber(summary.investmentSummary.overallTargetAmount)
    : null;

  const data = monthlyViews.map((mv) => {
    const cash = toChartNumber(mv.closingBalance);
    const invBal = toChartNumber(mv.endingInvestmentBalance ?? '0');
    const invPrincipal = toChartNumber(mv.endingInvestmentPrincipal ?? '0');
    const invGain = toChartNumber(mv.endingInvestmentGain ?? '0');
    const debt = toChartNumber(mv.endingFinancingDebt);
    const netWorth = toChartNumber(mv.endingNetWorth ?? mv.closingBalance);
    return {
      shortLabel: mv.periodIndex === 0 ? '过渡' : `${mv.periodIndex}月`,
      label: mv.label,
      cash: Math.max(0, cash),
      rawCash: cash,
      invBal,
      invPrincipal,
      invGain,
      debt,
      netWorth,
      raw: mv,
    };
  });

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const mainLineColor = isDark ? '#F4F4F5' : '#18181B';
  const cashColor = isDark ? '#2DD4BF' : '#0F766E';
  const invColor = isDark ? '#A78BFA' : '#7C3AED';
  const amberColor = isDark ? '#FBBF24' : '#D97706';

  const pinnedPt =
    pinnedPeriod !== null ? data.find((d) => d.raw.periodIndex === pinnedPeriod) ?? null : null;
  const isPercentHeight = typeof height === 'string' && height.endsWith('%');

  return (
    <div className={isPercentHeight ? 'flex h-full w-full flex-col gap-2' : 'w-full space-y-2'}>
      {pinnedPt && (
        <div className="animate-pop-in flex shrink-0 items-center justify-between gap-2 rounded-xl border border-zinc-200/85 bg-zinc-50/90 px-3 py-2 text-[11px] tabular-nums dark:border-zinc-800 dark:bg-zinc-900/85">
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">{pinnedPt.label}</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-50">
              {`净资产 ${fmtMoney(pinnedPt.netWorth)}`}
            </span>
            <span className="text-teal-700 dark:text-teal-400">
              {`现金 ${fmtMoney(pinnedPt.rawCash)}`}
            </span>
            {hasInv && (
              <span className="text-violet-600 dark:text-violet-400">
                {`投资 ${fmtMoney(pinnedPt.invBal)}`}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {onSelectPeriod && (
              <button
                type="button"
                onClick={() => onSelectPeriod(pinnedPt.raw)}
                className="btn-press inline-flex items-center gap-0.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <span>解剖</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPinnedPeriod(null)}
              className="btn-icon rounded-md p-1 text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
              aria-label="收起"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      <div
        className={isPercentHeight ? 'min-h-0 w-full flex-1' : 'w-full'}
        style={isPercentHeight ? undefined : { width: '100%', height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 20, right: 18, left: 0, bottom: 8 }}
            onClick={(state) => {
              const pt = state?.activePayload?.[0]?.payload as (typeof data)[number] | undefined;
              if (!pt) return;
              if (isTouchLikeViewport()) {
                if (pinnedPeriod === pt.raw.periodIndex && onSelectPeriod) {
                  onSelectPeriod(pt.raw);
                } else {
                  setPinnedPeriod(pt.raw.periodIndex);
                }
                return;
              }
              onSelectPeriod?.(pt.raw);
            }}
          >
          <defs>
            <linearGradient id="nwCashGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cashColor} stopOpacity={isDark ? 0.3 : 0.25} />
              <stop offset="100%" stopColor={cashColor} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="nwInvGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={invColor} stopOpacity={isDark ? 0.42 : 0.32} />
              <stop offset="100%" stopColor={invColor} stopOpacity={0.05} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
          <XAxis
            dataKey="shortLabel"
            minTickGap={26}
            interval="preserveStartEnd"
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={{ stroke: gridStroke }}
            dy={4}
          />
          <YAxis
            tickFormatter={(v) => fmtCompactMoney(v)}
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={false}
            width={64}
          />

          <Tooltip
            cursor={{
              stroke: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(24,24,27,0.18)',
              strokeWidth: 1,
              strokeDasharray: '3 3',
            }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const pt = payload[0].payload as (typeof data)[number];
              return (
                <div className="surface-elevated min-w-[220px] rounded-xl p-3 text-xs tabular-nums">
                  <div className="border-b border-zinc-100 pb-2 font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
                    {pt.label}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">总净资产</span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-50">
                        {fmtMoney(pt.netWorth)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-teal-700 dark:text-teal-400">现金余额</span>
                      <span className="font-medium text-teal-700 dark:text-teal-400">
                        {fmtMoney(pt.rawCash)}
                      </span>
                    </div>
                    {hasInv && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-violet-600 dark:text-violet-400">投资市值</span>
                          <span className="font-semibold text-violet-600 dark:text-violet-400">
                            {fmtMoney(pt.invBal)}
                          </span>
                        </div>
                        <div className="flex justify-between pl-2 text-[11px]">
                          <span className="text-zinc-400">累计本金</span>
                          <span className="text-zinc-600 dark:text-zinc-300">
                            {fmtMoney(pt.invPrincipal)}
                          </span>
                        </div>
                        <div className="flex justify-between pl-2 text-[11px]">
                          <span className="text-zinc-400">复利收益</span>
                          <span className="font-medium text-violet-600 dark:text-violet-400">
                            {fmtDelta(pt.invGain)}
                          </span>
                        </div>
                      </>
                    )}
                    {pt.debt > 0 && (
                      <div className="flex justify-between border-t border-zinc-100 pt-1.5 dark:border-zinc-800">
                        <span className="text-rose-500">融资欠款</span>
                        <span className="font-medium text-rose-500">-{fmtMoney(pt.debt)}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            }}
          />

          {overallTarget !== null && overallTarget > 0 && (
            <ReferenceLine
              y={overallTarget}
              stroke={amberColor}
              strokeDasharray="4 4"
              strokeWidth={1.3}
              label={{
                value: `投资目标 ${fmtCompactMoney(overallTarget)}`,
                position: 'insideBottomRight',
                dy: -6,
                fill: amberColor,
                fontSize: 10,
                fontWeight: 600,
              }}
            />
          )}

          <Area
            type="monotone"
            dataKey="cash"
            stackId="assets"
            fill="url(#nwCashGrad)"
            stroke={cashColor}
            strokeWidth={1.3}
            isAnimationActive={false}
          />

          {hasInv && (
            <Area
              type="monotone"
              dataKey="invBal"
              stackId="assets"
              fill="url(#nwInvGrad)"
              stroke={invColor}
              strokeWidth={1.6}
              isAnimationActive={false}
            />
          )}

          <Line
            type="monotone"
            dataKey="netWorth"
            stroke={mainLineColor}
            strokeWidth={2.3}
            dot={false}
            activeDot={{ r: 5, fill: mainLineColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }}
            isAnimationActive={false}
          />
          {pinnedPt && (
            <ReferenceLine
              x={pinnedPt.shortLabel}
              stroke={cashColor}
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}

// ================= 2. Monthly Inflow vs Outflow & Net Surplus Chart =================

export function MonthlyCashflowBarChart({
  monthlyViews,
  height = 345,
  onSelectPeriod,
}: {
  monthlyViews: MonthlyView[];
  height?: number | string;
  onSelectPeriod?: (mv: MonthlyView) => void;
}) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [pinnedPeriod, setPinnedPeriod] = useState<number | null>(null);

  const data = monthlyViews.slice(1).map((mv) => ({
    shortLabel: `${mv.periodIndex}月`,
    label: mv.label,
    ownIn: toChartNumber(mv.ownInflowTotal),
    finIn: toChartNumber(mv.financingInflowTotal),
    outflow: toChartNumber(mv.totalOutflow),
    net: toChartNumber(mv.ownNetCashflow),
    raw: mv,
  }));

  const hasFinancing = data.some((d) => d.finIn > 0);
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const mainLineColor = isDark ? '#F4F4F5' : '#18181B';
  const inflowColor = isDark ? '#2DD4BF' : '#0F766E';
  const outflowColor = isDark ? '#FB7185' : '#E11D48';
  const finColor = isDark ? '#818CF8' : '#4F46E5';

  const pinnedBar =
    pinnedPeriod !== null ? data.find((d) => d.raw.periodIndex === pinnedPeriod) ?? null : null;
  const isPercentHeight = typeof height === 'string' && height.endsWith('%');

  return (
    <div className={isPercentHeight ? 'flex h-full w-full flex-col gap-2' : 'w-full space-y-2'}>
      {pinnedBar && (
        <div className="animate-pop-in flex shrink-0 items-center justify-between gap-2 rounded-xl border border-zinc-200/85 bg-zinc-50/90 px-3 py-2 text-[11px] tabular-nums dark:border-zinc-800 dark:bg-zinc-900/85">
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">{pinnedBar.label}</span>
            <span className="text-teal-700 dark:text-teal-400">
              {`进 +${fmtMoney(pinnedBar.ownIn)}`}
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              {`出 -${fmtMoney(pinnedBar.outflow)}`}
            </span>
            <span className="font-bold text-zinc-900 dark:text-zinc-50">
              {`净 ${fmtDelta(pinnedBar.net)}`}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {onSelectPeriod && (
              <button
                type="button"
                onClick={() => onSelectPeriod(pinnedBar.raw)}
                className="btn-press inline-flex items-center gap-0.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <span>解剖</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPinnedPeriod(null)}
              className="btn-icon rounded-md p-1 text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
              aria-label="收起"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      <div
        className={isPercentHeight ? 'min-h-0 w-full flex-1' : 'w-full'}
        style={isPercentHeight ? undefined : { width: '100%', height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 20, right: 18, left: 0, bottom: 8 }}
            barGap={2}
            onClick={(state) => {
              const pt = state?.activePayload?.[0]?.payload as (typeof data)[number] | undefined;
              if (!pt) return;
              if (isTouchLikeViewport()) {
                if (pinnedPeriod === pt.raw.periodIndex && onSelectPeriod) {
                  onSelectPeriod(pt.raw);
                } else {
                  setPinnedPeriod(pt.raw.periodIndex);
                }
                return;
              }
              onSelectPeriod?.(pt.raw);
            }}
          >
          <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
          <XAxis
            dataKey="shortLabel"
            minTickGap={26}
            interval="preserveStartEnd"
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={{ stroke: gridStroke }}
            dy={4}
          />
          <YAxis
            tickFormatter={(v) => fmtCompactMoney(v)}
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <ReferenceLine y={0} stroke={gridStroke} strokeWidth={1.2} />

          <Tooltip
            cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(24,24,27,0.04)' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const pt = payload[0].payload as (typeof data)[number];
              return (
                <div className="surface-elevated min-w-[205px] rounded-xl p-3 text-xs tabular-nums">
                  <div className="border-b border-zinc-100 pb-2 font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
                    {pt.label}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-teal-700 dark:text-teal-400">自有进账</span>
                      <span className="font-semibold text-teal-700 dark:text-teal-400">
                        +{fmtMoney(pt.ownIn)}
                      </span>
                    </div>
                    {pt.finIn > 0 && (
                      <div className="flex justify-between">
                        <span className="text-indigo-500">融资流入</span>
                        <span className="font-semibold text-indigo-500">
                          +{fmtMoney(pt.finIn)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-rose-500">当月支出</span>
                      <span className="font-semibold text-rose-500">
                        -{fmtMoney(pt.outflow)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-zinc-100 pt-1.5 dark:border-zinc-800">
                      <span className="text-zinc-400">自有净结余</span>
                      <span
                        className={`font-bold ${
                          pt.net >= 0
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {fmtDelta(pt.net)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          />

          <Bar
            dataKey="ownIn"
            fill={inflowColor}
            fillOpacity={isDark ? 0.72 : 0.78}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            isAnimationActive={false}
          />
          {hasFinancing && (
            <Bar
              dataKey="finIn"
              fill={finColor}
              fillOpacity={0.75}
              radius={[4, 4, 0, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            />
          )}
          <Bar
            dataKey="outflow"
            fill={outflowColor}
            fillOpacity={isDark ? 0.68 : 0.72}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="net"
            stroke={mainLineColor}
            strokeWidth={2.1}
            dot={false}
            activeDot={{ r: 4.5, fill: mainLineColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }}
            isAnimationActive={false}
          />
          {pinnedBar && (
            <ReferenceLine
              x={pinnedBar.shortLabel}
              stroke={inflowColor}
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}

// ================= 3. Expense & Investment Allocation Breakdown =================

const PALETTE = [
  '#0F766E',
  '#7C3AED',
  '#E11D48',
  '#D97706',
  '#4F46E5',
  '#0284C7',
  '#059669',
  '#64748B',
];

export function ExpenseBreakdownChart({
  monthlyViews,
  columns,
  horizonMonths,
  height = 345,
}: {
  monthlyViews: MonthlyView[];
  columns: MonthlyColumnMeta[];
  horizonMonths: number;
  height?: number;
}) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  const outCols = columns.filter((c) => c.group === 'outflow');
  const totals = outCols
    .map((col) => {
      const sum = monthlyViews.reduce(
        (acc, mv) => acc.plus(D(mv.outflowByColumn[col.key] ?? '0')),
        D('0'),
      );
      return {
        key: col.key,
        label: col.label,
        total: sum,
        value: toChartNumber(sum.toFixed(2)),
      };
    })
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const grandTotal = totals.reduce((s, t) => s.plus(t.total), D('0'));

  if (totals.length === 0 || grandTotal.lte(0)) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center text-xs text-zinc-400"
      >
        暂无支出或定投结构数据，记下支出或定投后自动展示资金去向占比
      </div>
    );
  }

  // Group top 7 + "其他" for crisp donut readability
  const topItems = totals.slice(0, 7);
  const restSum = totals.slice(7).reduce((s, t) => s.plus(t.total), D('0'));
  const slices = [
    ...topItems,
    ...(restSum.gt(0)
      ? [
          {
            key: '__other__',
            label: '其他支出',
            total: restSum,
            value: toChartNumber(restSum.toFixed(2)),
          },
        ]
      : []),
  ].map((s, idx) => ({
    ...s,
    color: PALETTE[idx % PALETTE.length],
    pct: Number(s.total.div(grandTotal).mul(100).toDecimalPlaces(1).toFixed(1)),
  }));

  return (
    <div
      style={{ minHeight: height }}
      className="grid items-center gap-6 px-2 py-2 sm:grid-cols-12"
    >
      {/* Left: Donut Ring with Center Total */}
      <div className="relative h-[260px] sm:col-span-5">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              cornerRadius={5}
              stroke="none"
              isAnimationActive={false}
            >
              {slices.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const item = payload[0].payload as (typeof slices)[number];
                return (
                  <div className="surface-elevated rounded-xl px-3 py-2 text-xs tabular-nums">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.label}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                      <span className="font-bold text-zinc-900 dark:text-zinc-50">
                        {fmtMoney(item.value)}
                      </span>
                      <span>({item.pct}%)</span>
                    </div>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] text-zinc-400">{`${horizonMonths} 月累计去向`}</span>
          <span className="mt-0.5 text-base font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
            {fmtCompactMoney(grandTotal.toFixed(2))}
          </span>
        </div>
      </div>

      {/* Right: Ranked Allocation Bars */}
      <div className="space-y-3 sm:col-span-7">
        {slices.map((s) => {
          const monthlyAvg = s.total.div(Math.max(1, horizonMonths));
          return (
            <div key={s.key} className="space-y-1 text-xs tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                    {s.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="hidden text-[11px] text-zinc-400 md:inline">
                    {`月均 ${fmtMoney(monthlyAvg.toFixed(2))}`}
                  </span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {fmtMoney(s.value)}
                  </span>
                  <span className="w-10 text-right text-[11px] text-zinc-400">
                    {s.pct}%
                  </span>
                </div>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full"
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)',
                }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(3, s.pct)}%`,
                    backgroundColor: s.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
