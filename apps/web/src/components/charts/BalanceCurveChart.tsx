import { memo, useState } from 'react';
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
  formatPeriodLabelWithAge,
  toChartNumber,
  type CashDipPoint,
  type ChartMilestone,
  type MonteCarloPoint,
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
  whatIfOverlayViews?: MonthlyView[] | null;
  whatIfLabel?: string;
  pensionOverlayValues?: number[] | null;
  stressBandSeries?: MonteCarloPoint[] | null;
  extraMilestones?: ChartMilestone[];
  killLineFloor?: string;
  birthDate?: string | null;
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
  expectedMinIntraday: number | null;
  optimisticMinIntraday: number | null;
  pessimisticMinIntraday: number | null;
  minIntradayDate: string;
  /** Recharts 2.15 native range band [pessimistic, optimistic] (works cleanly across zero) */
  fanRange: [number, number];
  selectedBranchClosing: number | null;
  unexpectedClosing: number | null;
  ownPoolClosing: number | null;
  whatIfClosing: number | null;
  pensionBalance: number | null;
  stressBandRange: [number, number] | null;
  stressP10: number | null;
  stressP90: number | null;
  ownInflow: number;
  finInflow: number;
  outflow: number;
  debt: number;
  isGlobalMin: boolean;
  isTurningPoint: boolean;
  turningPointRelease?: string;
  dip: CashDipPoint | null;
  raw: MonthlyView;
}

export const BalanceCurveChart = memo(function BalanceCurveChart({
  monthlyViews,
  summary,
  probabilityReport,
  highlightedBranchId,
  unexpectedOverlayViews = null,
  ownPoolOverlayViews = null,
  whatIfOverlayViews = null,
  whatIfLabel = '假设方案余额',
  pensionOverlayValues = null,
  stressBandSeries = null,
  extraMilestones = [],
  killLineFloor = '0',
  birthDate = null,
  height = 350,
  onSelectPeriod,
}: BalanceCurveChartProps) {
  const { resolvedTheme, tr } = usePreferences();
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
  const dipMap = new Map((summary.cashDips ?? []).map((d) => [d.periodIndex, d]));
  const reserveVal = toChartNumber(summary.reserveAmount);
  const killVal = Math.max(0, toChartNumber(killLineFloor));
  const useYearLabels = monthlyViews.length > 360;

  const fullData: ChartPoint[] = monthlyViews.map((mv, i) => {
    const closing = toChartNumber(mv.closingBalance);
    const available = toChartNumber(mv.availableBuffer);
    const tp = tpMap.get(mv.periodIndex);
    const pm = probabilityReport?.expectedMonthly[i];
    const expC = pm ? toChartNumber(pm.expectedClosing) : closing;
    const optC = pm ? toChartNumber(pm.optimisticClosing) : closing;
    const pessC = pm ? toChartNumber(pm.pessimisticClosing) : closing;
    const expMi = pm?.expectedMinIntraday !== undefined ? toChartNumber(pm.expectedMinIntraday) : null;
    const optMi = pm?.optimisticMinIntraday !== undefined ? toChartNumber(pm.optimisticMinIntraday) : null;
    const pessMi = pm?.pessimisticMinIntraday !== undefined ? toChartNumber(pm.pessimisticMinIntraday) : null;
    const shortLabel =
      mv.periodIndex === 0
        ? '过渡'
        : useYearLabels && mv.periodIndex % 12 === 0
          ? `${mv.periodIndex / 12}年`
          : `${mv.periodIndex}月`;

    return {
      idx: mv.periodIndex,
      shortLabel,
      monthKey: mv.monthKey,
      label: mv.label,
      closing,
      available,
      expectedClosing: expC,
      optimisticClosing: optC,
      pessimisticClosing: pessC,
      expectedMinIntraday: expMi,
      optimisticMinIntraday: optMi,
      pessimisticMinIntraday: pessMi,
      minIntradayDate: pm?.minIntradayDate ?? mv.minIntradayDate,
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
      whatIfClosing: whatIfOverlayViews?.[i]
        ? toChartNumber(whatIfOverlayViews[i].closingBalance)
        : null,
      pensionBalance:
        pensionOverlayValues && pensionOverlayValues[i] !== undefined
          ? pensionOverlayValues[i]
          : null,
      stressBandRange:
        stressBandSeries && stressBandSeries[i]
          ? (() => {
              const s = stressBandSeries[i];
              const lo = s.p10Cash !== undefined ? s.p10Cash : s.p10NetWorth;
              const hi = s.p90Cash !== undefined ? s.p90Cash : s.p90NetWorth;
              return [Math.min(lo, hi), Math.max(lo, hi)] as [number, number];
            })()
          : null,
      stressP10:
        stressBandSeries?.[i] !== undefined
          ? stressBandSeries[i].p10Cash ?? stressBandSeries[i].p10NetWorth
          : null,
      stressP90:
        stressBandSeries?.[i] !== undefined
          ? stressBandSeries[i].p90Cash ?? stressBandSeries[i].p90NetWorth
          : null,
      ownInflow: toChartNumber(mv.ownInflowTotal),
      finInflow: toChartNumber(mv.financingInflowTotal),
      outflow: toChartNumber(mv.totalOutflow),
      debt: toChartNumber(mv.endingFinancingDebt),
      isGlobalMin: mv.periodIndex === summary.globalMinPeriodIndex,
      isTurningPoint: Boolean(tp),
      turningPointRelease: tp?.releasedAmount,
      dip: dipMap.get(mv.periodIndex) ?? null,
      raw: mv,
    };
  });

  // Smart downsampling for 50–100 year (600–1200 mo) curves so charts stay silky 60fps
  // while ALWAYS preserving Period 0, Global Min, every Turning Point, every Milestone, Highlighted Dips, and Final Period!
  const data: ChartPoint[] = (() => {
    if (fullData.length <= 260) return fullData;
    const mustKeep = new Set<number>([0, fullData.length - 1]);
    for (const ms of [...(summary.milestones ?? []), ...extraMilestones]) {
      mustKeep.add(ms.periodIndex);
    }
    for (const dp of summary.cashDips ?? []) {
      if (dp.highlighted) mustKeep.add(dp.periodIndex);
    }
    const step = Math.ceil(fullData.length / 200);
    return fullData.filter(
      (pt, idx) =>
        mustKeep.has(pt.idx) ||
        pt.isGlobalMin ||
        pt.isTurningPoint ||
        idx % step === 0,
    );
  })();

  const minPoint = data.find((d) => d.isGlobalMin) ?? null;
  const tpPoints = data.filter((d) => d.isTurningPoint);
  const dataPosMap = new Map(data.map((d, pos) => [d.idx, { label: d.shortLabel, pos }]));
  const combinedMilestones: ChartMilestone[] = [];
  const seenMsKeys = new Set<string>();
  for (const ms of [...(summary.milestones ?? []), ...extraMilestones]) {
    if (ms.kind === 'min_cash' || !dataPosMap.has(ms.periodIndex)) continue;
    const dedupeKey = `${ms.periodIndex}-${ms.kind}`;
    if (seenMsKeys.has(dedupeKey)) continue;
    seenMsKeys.add(dedupeKey);
    combinedMilestones.push(ms);
  }
  combinedMilestones.sort((a, b) => a.periodIndex - b.periodIndex);

  const totalSlots = Math.max(1, data.length - 1);
  // Assign non-overlapping vertical label lanes (max 3 lanes) using true plotted X-fraction so 50–100y curves never stack text
  const laneOccupiedUntil: number[] = [-1, -1, -1];
  const positionedMilestones = combinedMilestones.map((ms) => {
    const slot = dataPosMap.get(ms.periodIndex)!;
    const posFrac = slot.pos / totalSlots;
    // Anchor label to the LEFT of the vertical guide near the right edge so it NEVER clips outside SVG!
    const placeLeft = posFrac > 0.72;
    const rawLabel = ms.kind === 'investment_goal' ? '定投达标' : ms.title;
    const localized = tr(rawLabel);
    const maxChars = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(localized) ? 8 : 14;
    const shortText = localized.length > maxChars ? `${localized.slice(0, maxChars)}…` : localized;
    const estWidthFrac = Math.min(0.24, Math.max(0.11, shortText.length * 0.017));
    const startFrac = placeLeft ? Math.max(0, posFrac - estWidthFrac) : posFrac;
    const endFrac = placeLeft ? posFrac : Math.min(1, posFrac + estWidthFrac);

    let chosenLane = -1;
    for (let lane = 0; lane < laneOccupiedUntil.length; lane++) {
      if (startFrac >= laneOccupiedUntil[lane] + 0.015) {
        chosenLane = lane;
        laneOccupiedUntil[lane] = endFrac;
        break;
      }
    }

    return {
      ms,
      xLabel: slot.label,
      placeLeft,
      dy: chosenLane >= 0 ? chosenLane * 16 : 0,
      shortText: chosenLane >= 0 ? shortText : '',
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
  const skyColor = isDark ? '#38BDF8' : '#0284C7';

  // Ensure Y-axis always keeps Kill-Line clearly visible inside the plot & computes danger zone bottom
  const allYValues: number[] = [killVal];
  for (const pt of data) {
    allYValues.push(pt.closing, pt.pessimisticClosing, pt.optimisticClosing);
    if (pt.unexpectedClosing !== null) allYValues.push(pt.unexpectedClosing);
    if (pt.ownPoolClosing !== null) allYValues.push(pt.ownPoolClosing);
    if (pt.whatIfClosing !== null) allYValues.push(pt.whatIfClosing);
    if (pt.pensionBalance !== null) allYValues.push(pt.pensionBalance);
    if (pt.stressP10 !== null) allYValues.push(pt.stressP10);
    if (pt.stressP90 !== null) allYValues.push(pt.stressP90);
  }
  const dataMinY = Math.min(...allYValues);
  const dataMaxY = Math.max(...allYValues, reserveVal);
  const hasCashGapInChart = dataMinY < -0.01;
  const showKillLineLabel = killVal > 0 || hasCashGapInChart;
  const yDomainMin = hasCashGapInChart ? Math.floor(dataMinY * 1.12) : 0;
  const yDomainMax = Math.ceil(Math.max(dataMaxY * 1.06, reserveVal + 1000, killVal + 1000));
  const ySpan = Math.max(1, yDomainMax - yDomainMin);
  const reserveAndKillClose =
    showKillLineLabel && reserveVal > 0 && Math.abs(reserveVal - killVal) / ySpan < 0.14;
  const reserveIsHigher = reserveVal >= killVal;
  const minPointNearBottom = minPoint
    ? (minPoint.closing - yDomainMin) / ySpan < 0.35
    : false;

  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const pinnedPoint = pinnedIdx !== null ? data.find((d) => d.idx === pinnedIdx) ?? null : null;

  return (
    <div style={{ width: '100%', height }}>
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
            <linearGradient id="stressFanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={violetColor} stopOpacity={isDark ? 0.24 : 0.18} />
              <stop offset="100%" stopColor={indigoColor} stopOpacity={isDark ? 0.06 : 0.05} />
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
            width={68}
          />

          <Tooltip
            wrapperStyle={{ pointerEvents: 'auto', zIndex: 30 }}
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
                      {formatPeriodLabelWithAge(mv.label, mv.monthKey, birthDate, mv.endDate || mv.startDate)}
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
                        <div className="text-[10px] font-medium text-zinc-400">月末余额</div>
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
                        {pt.expectedMinIntraday !== null &&
                          pt.expectedMinIntraday < pt.expectedClosing - 0.5 && (
                            <div className="mt-1 space-y-0.5 rounded-lg bg-amber-50/80 px-2 py-1.5 text-[11px] dark:bg-amber-500/12">
                              <div className="flex justify-between gap-2 text-amber-800 dark:text-amber-300">
                                <span>{`盘中最低 (${pt.minIntradayDate.slice(5)})`}</span>
                                <span className="font-bold">
                                  {fmtMoney(
                                    isDecisionOnly && pt.pessimisticMinIntraday !== null
                                      ? pt.pessimisticMinIntraday
                                      : pt.expectedMinIntraday,
                                  )}
                                </span>
                              </div>
                              {!isDecisionOnly &&
                                pt.pessimisticMinIntraday !== null &&
                                pt.optimisticMinIntraday !== null &&
                                Math.abs(pt.optimisticMinIntraday - pt.pessimisticMinIntraday) >
                                  0.5 && (
                                  <div className="text-[10px] text-amber-700/80 dark:text-amber-300/80">
                                    {`悲观 ${fmtMoney(pt.pessimisticMinIntraday)} ~ 乐观 ${fmtMoney(pt.optimisticMinIntraday)}`}
                                  </div>
                                )}
                            </div>
                          )}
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
                        {toChartNumber(mv.minIntradayBalance) < pt.closing - 0.5 && (
                          <div className="flex justify-between text-amber-700 dark:text-amber-300">
                            <span>{`盘中最低 (${mv.minIntradayDate.slice(5)})`}</span>
                            <span className="font-semibold">
                              {fmtMoney(mv.minIntradayBalance)}
                            </span>
                          </div>
                        )}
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
                    {pt.whatIfClosing !== null && (
                      <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1.5 text-sky-700 dark:border-zinc-800 dark:text-sky-300">
                        <span>{whatIfLabel}</span>
                        <span className="font-bold">{fmtMoney(pt.whatIfClosing)}</span>
                      </div>
                    )}
                    {pt.dip ? (
                      <div className="mt-1 rounded-lg bg-amber-50/90 px-2 py-1 text-[11px] font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                        {`下探主因：${pt.dip.driverTitle} (-${fmtMoney(pt.dip.driverAmount)})`}
                      </div>
                    ) : mv.notableOutflows && mv.notableOutflows.length > 0 ? (() => {
                      const items = mv.notableOutflows!;
                      const shown = items.slice(0, 2).map((x) => x.title).join(' + ');
                      const suffix = items.length > 2 ? ` 等${items.length}项` : '';
                      const sum = items.reduce((s, x) => s + Number(x.amount), 0);
                      return (
                        <div className="mt-1 rounded-lg bg-violet-50/85 px-2 py-1 text-[11px] font-medium text-violet-900 dark:bg-violet-500/15 dark:text-violet-200">
                          {`当月特殊支出：${shown}${suffix} (-${fmtMoney(sum)})`}
                        </div>
                      );
                    })() : null}
                    {pt.pensionBalance !== null && (
                      <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1.5 text-sky-600 dark:border-zinc-800 dark:text-sky-400">
                        <span>养老金账户余额</span>
                        <span className="font-bold">{fmtMoney(pt.pensionBalance)}</span>
                      </div>
                    )}
                    {pt.stressP10 !== null && pt.stressP90 !== null && (
                      <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1.5 text-violet-600 dark:border-zinc-800 dark:text-violet-300">
                        <span>波动区间 (P10–P90)</span>
                        <span className="font-semibold">
                          {`${fmtCompactMoney(pt.stressP10)} ~ ${fmtCompactMoney(pt.stressP90)}`}
                        </span>
                      </div>
                    )}
                    {onSelectPeriod && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPeriod(pt.raw);
                        }}
                        className="mt-1.5 flex w-full items-center justify-between border-t border-zinc-100 pt-1.5 text-[10px] font-semibold text-teal-700 dark:border-zinc-800 dark:text-teal-400"
                      >
                        <span>{isTouchLikeViewport() ? '再点或点此查看解剖' : '点击查看当月收支解剖'}</span>
                        <span>→</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            }}
          />

          {positionedMilestones.map(({ ms, xLabel, placeLeft, dy, shortText }) => {
            const msColor =
              ms.kind === 'investment_goal'
                ? violetColor
                : ms.kind === 'withdrawal_start' ||
                    ms.kind === 'retirement_safe' ||
                    ms.kind === 'retirement_target' ||
                    ms.kind === 'pension_claim'
                  ? skyColor
                  : ms.kind === 'loan_settled'
                    ? amberColor
                    : pineColor;
            return (
              <ReferenceLine
                key={ms.id}
                x={xLabel}
                stroke={msColor}
                strokeOpacity={0.55}
                strokeDasharray="3 3"
                strokeWidth={1.2}
                label={(props: { viewBox?: { x?: number; y?: number } }) => {
                  const bx = props?.viewBox?.x ?? 0;
                  const by = props?.viewBox?.y ?? 0;
                  return (
                    <text
                      x={placeLeft ? bx - 5 : bx + 5}
                      y={by + 12 + dy}
                      textAnchor={placeLeft ? 'end' : 'start'}
                      fill={msColor}
                      fontSize={10}
                      fontWeight={600}
                    >
                      {shortText}
                    </text>
                  );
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

          {hasCashGapInChart && (
            <ReferenceArea
              y1={yDomainMin}
              y2={0}
              fill={roseColor}
              fillOpacity={isDark ? 0.16 : 0.12}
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

          {/* Permanently display the calculated Monthly Survival Kill-Line (turns solid red when a real cash gap occurs) */}
          {showKillLineLabel && (
            <ReferenceLine
              y={killVal}
              stroke={roseColor}
              strokeOpacity={0.85}
              strokeDasharray={hasCashGapInChart ? undefined : '6 3'}
              strokeWidth={hasCashGapInChart ? 1.5 : 1.2}
              label={{
                value: killVal > 0 ? `斩杀线 ${fmtMoney(killVal)}` : `断流线 ${fmtMoney(0)}`,
                position: 'insideBottomRight',
                dy: reserveAndKillClose && !reserveIsHigher ? -22 : -4,
                fill: roseColor,
                fontSize: 10,
                fontWeight: 700,
              }}
            />
          )}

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

          {!hasBranches && stressBandSeries && stressBandSeries.length > 0 && (
            <Area
              type="monotone"
              dataKey="stressBandRange"
              fill="url(#stressFanGrad)"
              stroke={violetColor}
              strokeOpacity={0.3}
              strokeDasharray="3 3"
              strokeWidth={1}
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

          {whatIfOverlayViews && whatIfOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="whatIfClosing"
              stroke={skyColor}
              strokeWidth={2.2}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 4.5, fill: skyColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          )}

          {pensionOverlayValues && pensionOverlayValues.length > 0 && (
            <Line
              type="monotone"
              dataKey="pensionBalance"
              stroke={skyColor}
              strokeWidth={1.9}
              dot={false}
              activeDot={{ r: 4, fill: skyColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 1.5 }}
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

          {/* Highlight downward cash dip inflection dots directly on the curve (skipping globalMin) */}
          {data
            .filter((d) => d.dip?.highlighted && !d.isGlobalMin)
            .map((d) => (
              <ReferenceDot
                key={`dip-${d.idx}`}
                x={d.shortLabel}
                y={hasBranches ? d.expectedClosing : d.closing}
                r={4.2}
                fill={isDark ? '#141418' : '#FFFFFF'}
                stroke={d.dip?.fromPlanGroup ? roseColor : amberColor}
                strokeWidth={2}
              />
            ))}

          {/* Highlight turning-point inflection dots on BOTH single-path AND branch charts */}
          {tpPoints.slice(0, 6).map((tp) => (
            <ReferenceDot
              key={`tp-${tp.idx}`}
              x={tp.shortLabel}
              y={hasBranches ? tp.expectedClosing : tp.closing}
              r={4.5}
              fill={pineColor}
              stroke={isDark ? '#141418' : '#FFFFFF'}
              strokeWidth={1.5}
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
  );
});
