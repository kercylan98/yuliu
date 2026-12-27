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
import {
  toChartNumber,
  type MonthlyView,
  type ProbabilityBranch,
  type ProbabilityBranchReport,
  type RunSummary,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
import { usePreferences } from '../../lib/preferences.js';

interface BalanceCurveChartProps {
  monthlyViews: MonthlyView[];
  summary: RunSummary;
  probabilityReport: ProbabilityBranchReport | null;
  highlightedBranchId?: string | null;
  unexpectedOverlayViews?: MonthlyView[] | null;
  ownPoolOverlayViews?: MonthlyView[] | null;
  killLineFloor?: string;
  height?: number | string;
  onSelectPeriod?: (mv: MonthlyView) => void;
}

interface ChartPoint {
  idx: number;
  shortLabel: string;
  monthKey: string;
  label: string;
  closing: number;
  available: number;
  expectedClosing: number;
  optimisticClosing: number;
  pessimisticClosing: number;
  /** Recharts 2.15 native range band [pessimistic, optimistic] (works cleanly across zero) */
  fanRange: [number, number];
  selectedBranchClosing: number | null;
  unexpectedClosing: number | null;
  ownPoolClosing: number | null;
  ownInflow: number;
  finInflow: number;
  outflow: number;
  debt: number;
  isGlobalMin: boolean;
  isTurningPoint: boolean;
  turningPointRelease?: string;
  raw: MonthlyView;
}

export function BalanceCurveChart({
  monthlyViews,
  summary,
  probabilityReport,
  highlightedBranchId,
  unexpectedOverlayViews = null,
  ownPoolOverlayViews = null,
  killLineFloor = '0',
  height = 350,
  onSelectPeriod,
}: BalanceCurveChartProps) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  const hasBranches = Boolean(probabilityReport?.hasBranches);
  const isDecisionOnly = Boolean(
    probabilityReport?.hasChoiceBranches && !probabilityReport?.hasChanceBranches,
  );
  const highlightedBranch: ProbabilityBranch | null =
    hasBranches && highlightedBranchId
      ? probabilityReport?.branches.find((b) => b.id === highlightedBranchId) ?? null
      : null;

  const tpMap = new Map(summary.turningPoints.map((tp) => [tp.periodIndex, tp]));
  const reserveVal = toChartNumber(summary.reserveAmount);
  const killVal = Math.max(0, toChartNumber(killLineFloor));

  const data: ChartPoint[] = monthlyViews.map((mv, i) => {
    const closing = toChartNumber(mv.closingBalance);
    const available = toChartNumber(mv.availableBuffer);
    const tp = tpMap.get(mv.periodIndex);
    const pm = probabilityReport?.expectedMonthly[i];
    const expC = pm ? toChartNumber(pm.expectedClosing) : closing;
    const optC = pm ? toChartNumber(pm.optimisticClosing) : closing;
    const pessC = pm ? toChartNumber(pm.pessimisticClosing) : closing;

    return {
      idx: mv.periodIndex,
      shortLabel: mv.periodIndex === 0 ? '过渡' : `${mv.periodIndex}月`,
      monthKey: mv.monthKey,
      label: mv.label,
      closing,
      available,
      expectedClosing: expC,
      optimisticClosing: optC,
      pessimisticClosing: pessC,
      fanRange: [Math.min(pessC, optC), Math.max(pessC, optC)],
      selectedBranchClosing: highlightedBranch
        ? toChartNumber(highlightedBranch.monthlyClosings[i] ?? mv.closingBalance)
        : null,
      unexpectedClosing: unexpectedOverlayViews?.[i]
        ? toChartNumber(unexpectedOverlayViews[i].closingBalance)
        : null,
      ownPoolClosing: ownPoolOverlayViews?.[i]
        ? toChartNumber(ownPoolOverlayViews[i].closingBalance)
        : null,
      ownInflow: toChartNumber(mv.ownInflowTotal),
      finInflow: toChartNumber(mv.financingInflowTotal),
      outflow: toChartNumber(mv.totalOutflow),
      debt: toChartNumber(mv.endingFinancingDebt),
      isGlobalMin: mv.periodIndex === summary.globalMinPeriodIndex,
      isTurningPoint: Boolean(tp),
      turningPointRelease: tp?.releasedAmount,
      raw: mv,
    };
  });

  const minPoint = !hasBranches ? data.find((d) => d.isGlobalMin) : null;
  const tpPoints = !hasBranches ? data.filter((d) => d.isTurningPoint) : [];
  const dataPeriodSet = new Map(data.map((d) => [d.idx, d.shortLabel]));
  const rawMilestones = (summary.milestones ?? []).filter(
    (m) => m.kind !== 'min_cash' && dataPeriodSet.has(m.periodIndex),
  );
  const totalSpan = Math.max(1, data.length);
  const positionedMilestones = rawMilestones.map((ms, idx) => {
    const prevMs = idx > 0 ? rawMilestones[idx - 1] : null;
    const nextMs = idx + 1 < rawMilestones.length ? rawMilestones[idx + 1] : null;
    const closeToPrev =
      prevMs !== null && Math.abs(ms.periodIndex - prevMs.periodIndex) / totalSpan < 0.14;
    const closeToNext =
      nextMs !== null && Math.abs(nextMs.periodIndex - ms.periodIndex) / totalSpan < 0.14;
    const pos: 'insideTopLeft' | 'insideTopRight' =
      closeToPrev && !closeToNext
        ? 'insideTopRight'
        : closeToNext && !closeToPrev
          ? 'insideTopLeft'
          : ms.periodIndex / totalSpan > 0.72
            ? 'insideTopLeft'
            : 'insideTopRight';
    const dy = closeToPrev ? 16 : 0;
    const shortText =
      ms.kind === 'investment_goal'
        ? '定投达标'
        : ms.title.length > 6
          ? `${ms.title.slice(0, 6)}…`
          : ms.title;
    return {
      ms,
      xLabel: dataPeriodSet.get(ms.periodIndex)!,
      pos,
      dy,
      shortText,
    };
  });

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const mainLineColor = isDark ? '#F4F4F5' : '#18181B';
  const pineColor = isDark ? '#2DD4BF' : '#0F766E';
  const roseColor = isDark ? '#FB7185' : '#DC2626';
  const indigoColor = isDark ? '#818CF8' : '#4F46E5';
  const amberColor = isDark ? '#FBBF24' : '#D97706';
  const violetColor = isDark ? '#A78BFA' : '#7C3AED';

  // Ensure Y-axis always keeps Kill-Line clearly visible inside the plot & computes danger zone bottom
  const allYValues: number[] = [killVal];
  for (const pt of data) {
    allYValues.push(pt.closing, pt.pessimisticClosing, pt.optimisticClosing);
    if (pt.unexpectedClosing !== null) allYValues.push(pt.unexpectedClosing);
    if (pt.ownPoolClosing !== null) allYValues.push(pt.ownPoolClosing);
  }
  const dataMinY = Math.min(...allYValues);
  const dataMaxY = Math.max(...allYValues, reserveVal);
  const hasKillBreachInChart = dataMinY < killVal - 0.01;
  const yDomainMin = hasKillBreachInChart
    ? Math.floor(dataMinY * 1.12)
    : Math.min(0, Math.floor(killVal));
  const yDomainMax = Math.ceil(Math.max(dataMaxY * 1.06, reserveVal + 1000, killVal + 1000));
  const ySpan = Math.max(1, yDomainMax - yDomainMin);
  const reserveAndKillClose = reserveVal > 0 && Math.abs(reserveVal - killVal) / ySpan < 0.14;
  const reserveIsHigher = reserveVal >= killVal;
  const minPointNearBottom = minPoint
    ? (minPoint.closing - yDomainMin) / ySpan < 0.35
    : false;

  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const pinnedPoint = pinnedIdx !== null ? data.find((d) => d.idx === pinnedIdx) ?? null : null;
  const isPercentHeight = typeof height === 'string' && height.endsWith('%');

  return (
    <div className={isPercentHeight ? 'flex h-full w-full flex-col gap-2' : 'w-full space-y-2'}>
      {pinnedPoint && (
        <div className="animate-pop-in flex shrink-0 items-center justify-between gap-2 rounded-xl border border-zinc-200/85 bg-zinc-50/90 px-3 py-2 text-xs tabular-nums dark:border-zinc-800 dark:bg-zinc-900/85">
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">{pinnedPoint.label}</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-50">
              {`余额 ${fmtMoney(pinnedPoint.closing)}`}
            </span>
            <span
              className={
                pinnedPoint.closing - killVal < 0
                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                  : 'font-semibold text-teal-700 dark:text-teal-400'
              }
            >
              {`距斩杀线 ${pinnedPoint.closing - killVal >= 0 ? '+' : ''}${fmtMoney(pinnedPoint.closing - killVal)}`}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {onSelectPeriod && (
              <button
                type="button"
                onClick={() => onSelectPeriod(pinnedPoint.raw)}
                className="btn-press inline-flex items-center gap-0.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <span>解剖</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPinnedIdx(null)}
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
              const pt = state?.activePayload?.[0]?.payload as ChartPoint | undefined;
              if (!pt) return;
              if (isTouchLikeViewport()) {
                if (pinnedIdx === pt.idx && onSelectPeriod) {
                  onSelectPeriod(pt.raw);
                } else {
                  setPinnedIdx(pt.idx);
                }
                return;
              }
              onSelectPeriod?.(pt.raw);
            }}
          >
          <defs>
            <linearGradient id="pineAvailGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pineColor} stopOpacity={isDark ? 0.24 : 0.2} />
              <stop offset="70%" stopColor={pineColor} stopOpacity={0.04} />
              <stop offset="100%" stopColor={pineColor} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="branchFanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pineColor} stopOpacity={isDark ? 0.22 : 0.18} />
              <stop offset="100%" stopColor={indigoColor} stopOpacity={isDark ? 0.1 : 0.07} />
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
            domain={[yDomainMin, yDomainMax]}
            tickFormatter={(v) => fmtCompactMoney(v)}
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={false}
            width={62}
          />

          <Tooltip
            cursor={{
              stroke: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(24,24,27,0.18)',
              strokeWidth: 1,
              strokeDasharray: '3 3',
            }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const pt = payload[0].payload as ChartPoint;
              const mv = pt.raw;
              return (
                <div className="surface-elevated min-w-[220px] rounded-xl p-3 text-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-2 dark:border-zinc-800">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {mv.label}
                    </span>
                    {hasBranches && (
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                        {`${probabilityReport?.branchCount} 分支`}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 space-y-1.5 tabular-nums">
                    {hasBranches ? (
                      <>
                        <div className="flex justify-between">
                          <span className="text-teal-700 dark:text-teal-400">
                            {isDecisionOnly ? '最优方案' : '乐观分支'}
                          </span>
                          <span className="font-semibold text-teal-700 dark:text-teal-400">
                            {fmtMoney(pt.optimisticClosing)}
                          </span>
                        </div>
                        {!isDecisionOnly && (
                          <div className="flex justify-between">
                            <span className="text-zinc-500 dark:text-zinc-400">加权期望</span>
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">
                              {fmtMoney(pt.expectedClosing)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-rose-600 dark:text-rose-400">
                            {isDecisionOnly ? '保守方案' : '悲观分支'}
                          </span>
                          <span className="font-semibold text-rose-600 dark:text-rose-400">
                            {fmtMoney(pt.pessimisticClosing)}
                          </span>
                        </div>
                        {pt.selectedBranchClosing !== null && highlightedBranch && (
                          <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1.5 dark:border-zinc-800">
                            <span className="truncate pr-2 text-indigo-600 dark:text-indigo-400">
                              {highlightedBranch.isDecisionOnly
                                ? `已选：${highlightedBranch.label}`
                                : `选中分支 (${highlightedBranch.probabilityPct}%)`}
                            </span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {fmtMoney(pt.selectedBranchClosing)}
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">月末余额</span>
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">
                            {fmtMoney(mv.closingBalance)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">可花余额</span>
                          <span
                            className={`font-semibold ${
                              pt.available < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {fmtMoney(mv.availableBuffer)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">距斩杀线</span>
                          <span
                            className={`font-semibold ${
                              pt.closing - killVal < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {`${pt.closing - killVal >= 0 ? '+' : ''}${fmtMoney(pt.closing - killVal)}`}
                          </span>
                        </div>
                        <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
                        <div className="flex justify-between">
                          <span className="text-zinc-400">自有进账</span>
                          <span className="text-teal-700 dark:text-teal-400">
                            {fmtMoney(mv.ownInflowTotal)}
                          </span>
                        </div>
                        {pt.finInflow > 0 && (
                          <div className="flex justify-between">
                            <span className="text-indigo-600 dark:text-indigo-400">融资流入</span>
                            <span className="font-medium text-indigo-600 dark:text-indigo-400">
                              {fmtMoney(mv.financingInflowTotal)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-zinc-400">当期支出</span>
                          <span className="text-zinc-700 dark:text-zinc-300">
                            -{fmtMoney(mv.totalOutflow)}
                          </span>
                        </div>
                        {pt.turningPointRelease && (
                          <div className="mt-1 rounded-lg bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                            {`还款结束，每月释放 +${fmtMoney(pt.turningPointRelease)}`}
                          </div>
                        )}
                      </>
                    )}
                    {pt.unexpectedClosing !== null && (
                      <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1.5 text-amber-700 dark:border-zinc-800 dark:text-amber-300">
                        <span>含意外冗余余额</span>
                        <span className="font-bold">{fmtMoney(pt.unexpectedClosing)}</span>
                      </div>
                    )}
                    {pt.ownPoolClosing !== null && (
                      <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1.5 text-violet-700 dark:border-zinc-800 dark:text-violet-300">
                        <span>含自有缓冲余额</span>
                        <span className="font-bold">{fmtMoney(pt.ownPoolClosing)}</span>
                      </div>
                    )}
                    {onSelectPeriod && (
                      <div className="mt-1.5 border-t border-zinc-100 pt-1.5 text-[10px] font-medium text-teal-700 dark:border-zinc-800 dark:text-teal-400">
                        点击查看当月收支解剖 →
                      </div>
                    )}
                  </div>
                </div>
              );
            }}
          />

          {positionedMilestones.map(({ ms, xLabel, pos, dy, shortText }) => {
            const msColor =
              ms.kind === 'investment_goal'
                ? '#a78bfa'
                : ms.kind === 'withdrawal_start'
                  ? '#38bdf8'
                  : ms.kind === 'loan_settled'
                    ? '#f59e0b'
                    : pineColor;
            return (
              <ReferenceLine
                key={ms.id}
                x={xLabel}
                stroke={msColor}
                strokeOpacity={0.55}
                strokeDasharray="3 3"
                strokeWidth={1.2}
                label={{
                  value: shortText,
                  position: pos,
                  dy,
                  fill: msColor,
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            );
          })}

          {/* Defense Zone Shading: Amber Reserve Caution Band & Crimson Kill-Line Danger Zone */}
          {reserveVal > killVal && (
            <ReferenceArea
              y1={killVal}
              y2={reserveVal}
              fill={amberColor}
              fillOpacity={isDark ? 0.06 : 0.07}
              ifOverflow="extendDomain"
            />
          )}

          {hasKillBreachInChart && (
            <ReferenceArea
              y1={yDomainMin}
              y2={killVal}
              fill={roseColor}
              fillOpacity={isDark ? 0.14 : 0.11}
              ifOverflow="extendDomain"
            />
          )}

          {reserveVal > 0 && (
            <ReferenceLine
              y={reserveVal}
              stroke={amberColor}
              strokeOpacity={0.75}
              strokeDasharray="4 4"
              strokeWidth={1.2}
              label={{
                value: `备用线 ${fmtMoney(summary.reserveAmount)}`,
                position: 'insideBottomRight',
                dy: reserveAndKillClose && reserveIsHigher ? -22 : -4,
                fill: amberColor,
                fontSize: 10,
                fontWeight: 500,
              }}
            />
          )}

          {/* Always-Visible Hard Cash Kill-Line (cleanly stacked on right edge, never collides with Reserve or Min dot) */}
          <ReferenceLine
            y={killVal}
            stroke={roseColor}
            strokeOpacity={0.85}
            strokeDasharray={hasKillBreachInChart ? undefined : '6 3'}
            strokeWidth={hasKillBreachInChart ? 1.5 : 1.2}
            label={{
              value: `斩杀线 ${fmtMoney(killVal)}`,
              position: 'insideBottomRight',
              dy: reserveAndKillClose && !reserveIsHigher ? -22 : -4,
              fill: roseColor,
              fontSize: 10,
              fontWeight: 700,
            }}
          />

          {/* Direct children of ComposedChart (no React Fragments — Recharts inspects direct children by type) */}
          {hasBranches && (
            <Area
              type="monotone"
              dataKey="fanRange"
              stroke="none"
              fill="url(#branchFanGrad)"
              isAnimationActive={false}
            />
          )}

          {hasBranches && (
            <Line
              type="monotone"
              dataKey="optimisticClosing"
              stroke={pineColor}
              strokeWidth={isDecisionOnly ? 2.2 : 1.7}
              strokeDasharray={isDecisionOnly ? undefined : '5 4'}
              dot={false}
              activeDot={
                isDecisionOnly
                  ? { r: 4.5, fill: pineColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }
                  : false
              }
              isAnimationActive={false}
            />
          )}

          {hasBranches && (
            <Line
              type="monotone"
              dataKey="pessimisticClosing"
              stroke={roseColor}
              strokeWidth={isDecisionOnly ? 2.2 : 1.7}
              strokeDasharray={isDecisionOnly ? undefined : '5 4'}
              dot={false}
              activeDot={
                isDecisionOnly
                  ? { r: 4.5, fill: roseColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }
                  : false
              }
              isAnimationActive={false}
            />
          )}

          {hasBranches && highlightedBranch && (
            <Line
              type="monotone"
              dataKey="selectedBranchClosing"
              stroke={indigoColor}
              strokeWidth={2.8}
              dot={false}
              isAnimationActive={false}
            />
          )}

          {hasBranches && !isDecisionOnly && (
            <Line
              type="monotone"
              dataKey="expectedClosing"
              stroke={mainLineColor}
              strokeWidth={2.4}
              dot={false}
              activeDot={{ r: 5, fill: mainLineColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          )}

          {!hasBranches && (
            <Area
              type="monotone"
              dataKey="available"
              fill="url(#pineAvailGrad)"
              stroke={pineColor}
              strokeWidth={1.25}
              strokeOpacity={0.65}
              isAnimationActive={false}
            />
          )}

          {!hasBranches && (
            <Line
              type="monotone"
              dataKey="closing"
              stroke={mainLineColor}
              strokeWidth={2.3}
              dot={false}
              activeDot={{ r: 5, fill: mainLineColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          )}

          {unexpectedOverlayViews && unexpectedOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="unexpectedClosing"
              stroke={amberColor}
              strokeWidth={1.9}
              strokeDasharray="5 3"
              dot={false}
              activeDot={{ r: 4, fill: amberColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          )}

          {ownPoolOverlayViews && ownPoolOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="ownPoolClosing"
              stroke={violetColor}
              strokeWidth={1.9}
              strokeDasharray="4 3"
              dot={false}
              activeDot={{ r: 4, fill: violetColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          )}

          {!hasBranches && minPoint && (
            <ReferenceDot
              x={minPoint.shortLabel}
              y={minPoint.closing}
              r={5.5}
              fill={roseColor}
              stroke={isDark ? '#141418' : '#FFFFFF'}
              strokeWidth={2}
              label={{
                value: `最低 ${fmtMoney(summary.globalMinBalance)}`,
                position: minPointNearBottom ? 'top' : 'bottom',
                offset: 11,
                fill: roseColor,
                fontSize: 11,
                fontWeight: 700,
              }}
            />
          )}

          {!hasBranches &&
            tpPoints.map((tp, idx) => (
              <ReferenceDot
                key={`tp-${tp.idx}`}
                x={tp.shortLabel}
                y={tp.closing}
                r={4.5}
                fill={pineColor}
                stroke={isDark ? '#141418' : '#FFFFFF'}
                strokeWidth={1.5}
                label={{
                  value: `${tp.idx}月释放`,
                  position: idx % 2 === 0 ? 'bottom' : 'top',
                  offset: 10,
                  fill: pineColor,
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            ))}
          {pinnedPoint && (
            <ReferenceLine
              x={pinnedPoint.shortLabel}
              stroke={pineColor}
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
