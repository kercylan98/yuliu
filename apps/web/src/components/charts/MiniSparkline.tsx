import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toChartNumber, type MonthlyView } from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
import { usePreferences } from '../../lib/preferences.js';

export function MiniSparkline({
  monthlyViews,
  reserveAmount,
  killLineFloor = '0',
  unexpectedOverlayViews = null,
  ownPoolOverlayViews = null,
  height = 196,
  onSelectPeriod,
}: {
  monthlyViews: MonthlyView[];
  reserveAmount: string;
  killLineFloor?: string;
  unexpectedOverlayViews?: MonthlyView[] | null;
  ownPoolOverlayViews?: MonthlyView[] | null;
  height?: number;
  onSelectPeriod?: (mv: MonthlyView) => void;
}) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [pinnedPeriod, setPinnedPeriod] = useState<number | null>(null);

  const data = monthlyViews.map((mv, idx) => ({
    periodIndex: mv.periodIndex,
    shortLabel: mv.periodIndex === 0 ? '过渡' : `${mv.periodIndex}月`,
    label: mv.label,
    closing: toChartNumber(mv.closingBalance),
    available: toChartNumber(mv.availableBuffer),
    unexpected: unexpectedOverlayViews?.[idx]
      ? toChartNumber(unexpectedOverlayViews[idx].closingBalance)
      : null,
    ownPool: ownPoolOverlayViews?.[idx]
      ? toChartNumber(ownPoolOverlayViews[idx].closingBalance)
      : null,
    raw: mv,
  }));

  const pinnedRow = pinnedPeriod !== null ? data.find((d) => d.periodIndex === pinnedPeriod) ?? null : null;

  const reserve = Math.max(0, toChartNumber(reserveAmount));
  const killVal = Math.max(0, toChartNumber(killLineFloor));
  const allVals: number[] = [killVal, reserve];
  for (const d of data) {
    allVals.push(d.closing);
    if (d.unexpected !== null) allVals.push(d.unexpected);
    if (d.ownPool !== null) allVals.push(d.ownPool);
  }
  const minY = Math.min(...allVals);
  const maxY = Math.max(...allVals, killVal + 1000, reserve + 1000);
  const breachesKill = minY < killVal - 0.01;
  const yDomainMin = breachesKill ? Math.floor(minY * 1.12) : Math.min(0, Math.floor(killVal));
  const yDomainMax = Math.ceil(maxY * 1.08);
  const ySpan = Math.max(1, yDomainMax - yDomainMin);
  const linesClose = reserve > 0 && Math.abs(reserve - killVal) / ySpan < 0.18;
  const reserveHigher = reserve >= killVal;

  const mainStroke = isDark ? '#F4F4F5' : '#18181B';
  const tealStroke = isDark ? '#2DD4BF' : '#0F766E';
  const roseStroke = isDark ? '#FB7185' : '#DC2626';
  const amberStroke = isDark ? '#FBBF24' : '#D97706';
  const violetStroke = isDark ? '#A78BFA' : '#7C3AED';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';

  const handleChartPointClick = (state: { activePayload?: Array<{ payload?: unknown }> } | null) => {
    const pt = state?.activePayload?.[0]?.payload as (typeof data)[number] | undefined;
    if (!pt) return;
    if (isTouchLikeViewport()) {
      if (pinnedPeriod === pt.periodIndex && onSelectPeriod) {
        onSelectPeriod(pt.raw);
      } else {
        setPinnedPeriod(pt.periodIndex);
      }
      return;
    }
    onSelectPeriod?.(pt.raw);
  };

  const pinnedVsKill = pinnedRow ? pinnedRow.closing - killVal : 0;

  return (
    <div className="space-y-2">
      {pinnedRow && (
        <div className="animate-pop-in flex items-center justify-between gap-2 rounded-xl border border-zinc-200/85 bg-zinc-50/90 px-3 py-2 text-[11px] tabular-nums dark:border-zinc-800 dark:bg-zinc-900/85">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{pinnedRow.label}</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-50">
                {`余额 ${fmtMoney(pinnedRow.closing)}`}
              </span>
              <span
                className={
                  pinnedVsKill < 0
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : 'font-semibold text-teal-700 dark:text-teal-400'
                }
              >
                {`距斩杀线 ${pinnedVsKill >= 0 ? '+' : ''}${fmtMoney(pinnedVsKill)}`}
              </span>
            </div>
            {(pinnedRow.unexpected !== null || pinnedRow.ownPool !== null) && (
              <div className="flex flex-wrap items-center gap-x-2.5 text-[10px]">
                {pinnedRow.unexpected !== null && (
                  <span className="text-amber-700 dark:text-amber-300">
                    {`含意外 ${fmtMoney(pinnedRow.unexpected)}`}
                  </span>
                )}
                {pinnedRow.ownPool !== null && (
                  <span className="text-violet-700 dark:text-violet-300">
                    {`含缓冲 ${fmtMoney(pinnedRow.ownPool)}`}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {onSelectPeriod && (
              <button
                type="button"
                onClick={() => onSelectPeriod(pinnedRow.raw)}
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
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <ComposedChart
            data={data}
            margin={{ top: 10, right: 8, left: 0, bottom: 2 }}
            onClick={handleChartPointClick}
          >
          <defs>
            <linearGradient id="miniPineGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={tealStroke} stopOpacity={isDark ? 0.28 : 0.22} />
              <stop offset="95%" stopColor={tealStroke} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
          <XAxis
            dataKey="shortLabel"
            minTickGap={26}
            interval="preserveStartEnd"
            tick={{ fontSize: 10, fill: axisColor }}
            tickLine={false}
            axisLine={{ stroke: gridStroke }}
          />
          <YAxis
            domain={[yDomainMin, yDomainMax]}
            tickFormatter={(v) => fmtCompactMoney(v)}
            tick={{ fontSize: 10, fill: axisColor }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            cursor={{
              stroke: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(24,24,27,0.18)',
              strokeWidth: 1,
              strokeDasharray: '3 3',
            }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const row = payload[0].payload as (typeof data)[number];
              const vsKill = row.closing - killVal;
              return (
                <div className="surface-elevated min-w-[168px] rounded-xl p-2.5 text-[11px] tabular-nums">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">{row.label}</div>
                  <div className="mt-1 flex justify-between gap-3">
                    <span className="text-zinc-400">月末余额</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-50">
                      {fmtMoney(row.closing)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-400">距斩杀线</span>
                    <span
                      className={`font-semibold ${
                        vsKill < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {`${vsKill >= 0 ? '+' : ''}${fmtMoney(vsKill)}`}
                    </span>
                  </div>
                  {row.unexpected !== null && (
                    <div className="flex justify-between gap-3 text-amber-700 dark:text-amber-300">
                      <span>含意外冗余余额</span>
                      <span className="font-semibold">{fmtMoney(row.unexpected)}</span>
                    </div>
                  )}
                  {row.ownPool !== null && (
                    <div className="flex justify-between gap-3 text-violet-700 dark:text-violet-300">
                      <span>含自有缓冲余额</span>
                      <span className="font-semibold">{fmtMoney(row.ownPool)}</span>
                    </div>
                  )}
                </div>
              );
            }}
          />
          {reserve > killVal && (
            <ReferenceArea
              y1={killVal}
              y2={reserve}
              fill={amberStroke}
              fillOpacity={isDark ? 0.06 : 0.07}
              ifOverflow="extendDomain"
            />
          )}
          {breachesKill && (
            <ReferenceArea
              y1={yDomainMin}
              y2={killVal}
              fill={roseStroke}
              fillOpacity={isDark ? 0.15 : 0.11}
              ifOverflow="extendDomain"
            />
          )}
          {reserve > 0 && (
            <ReferenceLine
              y={reserve}
              stroke={amberStroke}
              strokeOpacity={0.8}
              strokeDasharray="3 3"
              strokeWidth={1.1}
              label={{
                value: `备用线 ${fmtMoney(reserveAmount)}`,
                position: 'insideBottomRight',
                dy: linesClose && reserveHigher ? -18 : -3,
                fill: amberStroke,
                fontSize: 9.5,
                fontWeight: 500,
              }}
            />
          )}
          <ReferenceLine
            y={killVal}
            stroke={roseStroke}
            strokeOpacity={0.9}
            strokeDasharray={breachesKill ? undefined : '5 3'}
            strokeWidth={breachesKill ? 1.4 : 1.15}
            label={{
              value: `斩杀线 ${fmtMoney(killVal)}`,
              position: 'insideBottomRight',
              dy: linesClose && !reserveHigher ? -18 : -3,
              fill: roseStroke,
              fontSize: 9.5,
              fontWeight: 700,
            }}
          />
          <Area
            type="monotone"
            dataKey="closing"
            stroke={mainStroke}
            strokeWidth={2.2}
            fill="url(#miniPineGrad)"
            activeDot={{ r: 4, fill: mainStroke, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 1.5 }}
            isAnimationActive={false}
          />
          {unexpectedOverlayViews && unexpectedOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="unexpected"
              stroke={amberStroke}
              strokeWidth={1.7}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
          )}
          {ownPoolOverlayViews && ownPoolOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="ownPool"
              stroke={violetStroke}
              strokeWidth={1.7}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
          )}
          {pinnedRow && (
            <ReferenceLine
              x={pinnedRow.shortLabel}
              stroke={tealStroke}
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
          )}
          {pinnedRow && (
            <ReferenceDot
              x={pinnedRow.shortLabel}
              y={pinnedRow.closing}
              r={5}
              fill={tealStroke}
              stroke={isDark ? '#141418' : '#FFFFFF'}
              strokeWidth={2}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}
