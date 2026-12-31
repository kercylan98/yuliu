import { memo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  D,
  formatPeriodLabelWithAge,
  toChartNumber,
  type ChartMilestone,
  type MonteCarloPoint,
  type MonthlyColumnMeta,
  type MonthlyView,
  type ResolvedWealthGoalPoint,
  type RetirementPlanReport,
  type RunSummary,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
import { usePreferences } from '../../lib/preferences.js';

// ================= 1. Net Worth & Compounding Wealth Chart =================

export const NetWorthWealthChart = memo(function NetWorthWealthChart({
  monthlyViews,
  summary,
  stressBandSeries = null,
  pureBaseOverlayViews = null,
  whatIfOverlayViews = null,
  whatIfLabel = '假设支出后总资产',
  reserveAmount,
  killLineFloor = '0',
  extraMilestones = [],
  wealthGoalPoint = null,
  birthDate = null,
  compact = false,
  height = 345,
  onSelectPeriod,
}: {
  monthlyViews: MonthlyView[];
  summary: RunSummary;
  stressBandSeries?: MonteCarloPoint[] | null;
  pureBaseOverlayViews?: MonthlyView[] | null;
  whatIfOverlayViews?: MonthlyView[] | null;
  whatIfLabel?: string;
  reserveAmount?: string;
  killLineFloor?: string;
  extraMilestones?: ChartMilestone[];
  wealthGoalPoint?: ResolvedWealthGoalPoint | null;
  birthDate?: string | null;
  compact?: boolean;
  height?: number | string;
  onSelectPeriod?: (mv: MonthlyView) => void;
}) {
  const { resolvedTheme, tr } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [pinnedPeriod, setPinnedPeriod] = useState<number | null>(null);

  const hasInv = Boolean(summary.investmentSummary?.hasInvestments);
  const hasPension = Boolean(summary.investmentSummary?.hasPensionEntries);
  const overallTarget = summary.investmentSummary?.overallTargetAmount
    ? toChartNumber(summary.investmentSummary.overallTargetAmount)
    : null;
  const reserveVal = Math.max(0, toChartNumber(reserveAmount ?? summary.reserveAmount ?? '0'));
  const killVal = Math.max(0, toChartNumber(killLineFloor));
  const dipByPeriod = new Map((summary.cashDips ?? []).map((d) => [d.periodIndex, d]));

  const useYearLabels = monthlyViews.length > 360;
  const fullData = monthlyViews.map((mv, idx) => {
    const cash = toChartNumber(mv.closingBalance);
    const invBal = toChartNumber(mv.endingInvestmentBalance ?? '0');
    const pensionBal = toChartNumber(mv.endingPensionBalance ?? '0');
    const invPrincipal = toChartNumber(mv.endingInvestmentPrincipal ?? '0');
    const invGain = toChartNumber(mv.endingInvestmentGain ?? '0');
    const debt = toChartNumber(mv.endingFinancingDebt);
    const netWorth = toChartNumber(mv.endingNetWorth ?? mv.closingBalance);
    const grossWealth = Math.max(0, cash) + invBal;
    const baseMv = pureBaseOverlayViews?.[idx] ?? null;
    const pureBaseWealth = baseMv
      ? toChartNumber(baseMv.endingNetWorth ?? baseMv.closingBalance)
      : null;
    const wiMv = whatIfOverlayViews?.[idx] ?? null;
    const whatIfWealth = wiMv ? toChartNumber(wiMv.endingNetWorth ?? wiMv.closingBalance) : null;
    const mcPt = stressBandSeries?.[idx];
    return {
      periodIndex: mv.periodIndex,
      shortLabel:
        mv.periodIndex === 0
          ? '过渡'
          : useYearLabels && mv.periodIndex % 12 === 0
            ? `${mv.periodIndex / 12}年`
            : `${mv.periodIndex}月`,
      label: formatPeriodLabelWithAge(mv.label, mv.monthKey, birthDate, mv.endDate || mv.startDate),
      cash: Math.max(0, cash),
      rawCash: cash,
      invBal,
      pensionBal,
      invPrincipal,
      invGain,
      debt,
      netWorth,
      grossWealth,
      pureBaseWealth,
      whatIfWealth,
      dip: dipByPeriod.get(mv.periodIndex) ?? null,
      stressBand: mcPt
        ? ([Math.min(mcPt.p10NetWorth, mcPt.p90NetWorth), Math.max(mcPt.p10NetWorth, mcPt.p90NetWorth)] as [number, number])
        : null,
      raw: mv,
    };
  });
  const combinedMilestones: ChartMilestone[] = [];
  const seenMs = new Set<string>();
  for (const ms of [...(summary.milestones ?? []), ...extraMilestones]) {
    if (ms.kind === 'min_cash') continue;
    const k = `${ms.periodIndex}-${ms.kind}`;
    if (seenMs.has(k)) continue;
    seenMs.add(k);
    combinedMilestones.push(ms);
  }
  const data =
    fullData.length <= 260
      ? fullData
      : (() => {
          const mustKeep = new Set<number>([0, fullData.length - 1]);
          for (const ms of combinedMilestones) {
            const mIdx = fullData.findIndex((r) => r.periodIndex === ms.periodIndex);
            if (mIdx >= 0) mustKeep.add(mIdx);
          }
          for (const dp of summary.cashDips ?? []) {
            if (!dp.highlighted) continue;
            const dIdx = fullData.findIndex((r) => r.periodIndex === dp.periodIndex);
            if (dIdx >= 0) mustKeep.add(dIdx);
          }
          if (wealthGoalPoint) {
            const gIdx = fullData.findIndex((r) => r.periodIndex === wealthGoalPoint.targetPeriodIndex);
            if (gIdx >= 0) mustKeep.add(gIdx);
          }
          const step = Math.ceil(fullData.length / 200);
          return fullData.filter((_, idx) => mustKeep.has(idx) || idx % step === 0);
        })();

  const slotMap = new Map(data.map((d, pos) => [d.periodIndex, { label: d.shortLabel, pos }]));
  const positionedMilestones = (() => {
    const valid = combinedMilestones
      .filter((ms) => slotMap.has(ms.periodIndex))
      .sort((a, b) => a.periodIndex - b.periodIndex);
    const totalSlots = Math.max(1, data.length - 1);
    const lanes = compact ? [-1, -1] : [-1, -1, -1];
    return valid.map((ms) => {
      const slot = slotMap.get(ms.periodIndex)!;
      const posFrac = slot.pos / totalSlots;
      const placeLeft = posFrac > (compact ? 0.62 : 0.72);
      const rawLabel = ms.kind === 'investment_goal' ? '定投达标' : ms.title;
      const localized = tr(rawLabel);
      const isCjk = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(localized);
      const maxChars = compact ? (isCjk ? 6 : 11) : isCjk ? 10 : 18;
      const shortText = localized.length > maxChars ? `${localized.slice(0, maxChars)}…` : localized;
      const estW = compact
        ? Math.min(0.32, Math.max(0.16, shortText.length * 0.028))
        : Math.min(0.24, Math.max(0.11, shortText.length * 0.015));
      const startF = placeLeft ? Math.max(0, posFrac - estW) : posFrac;
      const endF = placeLeft ? posFrac : Math.min(1, posFrac + estW);
      let lane = -1;
      for (let i = 0; i < lanes.length; i++) {
        if (startF >= lanes[i] + 0.02) {
          lane = i;
          lanes[i] = endF;
          break;
        }
      }
      return {
        ms,
        xLabel: slot.label,
        placeLeft,
        dy: lane >= 0 ? lane * (compact ? 13 : 14) : 0,
        shortText: lane >= 0 ? shortText : '',
      };
    });
  })();

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const mainLineColor = isDark ? '#F4F4F5' : '#18181B';
  const cashColor = isDark ? '#2DD4BF' : '#0F766E';
  const invColor = isDark ? '#A78BFA' : '#7C3AED';
  const amberColor = isDark ? '#FBBF24' : '#D97706';
  const roseColor = isDark ? '#FB7185' : '#DC2626';
  const skyColor = isDark ? '#38BDF8' : '#0284C7';
  const maxY = Math.max(
    1000,
    ...data.map((d) =>
      Math.max(
        d.grossWealth,
        d.netWorth,
        d.rawCash,
        d.pureBaseWealth ?? 0,
        d.whatIfWealth ?? 0,
        d.stressBand ? d.stressBand[1] : 0,
      ),
    ),
    wealthGoalPoint?.withinCurrentHorizon ? toChartNumber(wealthGoalPoint.targetNetWorth) : 0,
  );
  const linesClose = reserveVal > 0 && killVal > 0 && Math.abs(reserveVal - killVal) / maxY < 0.16;
  const wealthGoalRender =
    wealthGoalPoint && D(wealthGoalPoint.targetNetWorth).gt(0) && wealthGoalPoint.withinCurrentHorizon
      ? {
          value: toChartNumber(wealthGoalPoint.targetNetWorth),
          slot: slotMap.get(wealthGoalPoint.targetPeriodIndex) ?? null,
          label: tr(
            wealthGoalPoint.targetAge
              ? `★ 目标 ${wealthGoalPoint.targetAge}岁 ${fmtCompactMoney(toChartNumber(wealthGoalPoint.targetNetWorth))}`
              : `★ 目标 ${wealthGoalPoint.targetMonthKey} ${fmtCompactMoney(toChartNumber(wealthGoalPoint.targetNetWorth))}`,
          ),
        }
      : null;

  const pinnedPt =
    pinnedPeriod !== null ? data.find((d) => d.raw.periodIndex === pinnedPeriod) ?? null : null;

  return (
    <div style={{ width: '100%', height }}>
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
            padding={{ left: 6, right: 6 }}
            interval="preserveStartEnd"
            tick={{ fontSize: compact ? 10 : 11, fill: axisColor }}
            tickLine={false}
            axisLine={{ stroke: gridStroke }}
            dy={4}
          />
          <YAxis
            domain={['auto', Math.ceil(maxY * 1.08)]}
            tickFormatter={(v) => fmtCompactMoney(v)}
            tick={{ fontSize: compact ? 10 : 11, fill: axisColor }}
            tickLine={false}
            axisLine={false}
            width={compact ? 54 : 64}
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
                    {hasPension && pt.pensionBal > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sky-600 dark:text-sky-400">养老金账户</span>
                        <span className="font-semibold text-sky-600 dark:text-sky-400">
                          {fmtMoney(pt.pensionBal)}
                        </span>
                      </div>
                    )}
                    {pt.stressBand && (
                      <div className="flex justify-between text-[11px] text-violet-500 dark:text-violet-300">
                        <span>波动区间 (P10–P90)</span>
                        <span>{`${fmtCompactMoney(pt.stressBand[0])} ~ ${fmtCompactMoney(pt.stressBand[1])}`}</span>
                      </div>
                    )}
                    {pt.debt > 0 && (
                      <div className="flex justify-between border-t border-zinc-100 pt-1.5 dark:border-zinc-800">
                        <span className="text-rose-500">融资欠款</span>
                        <span className="font-medium text-rose-500">-{fmtMoney(pt.debt)}</span>
                      </div>
                    )}
                    {pt.pureBaseWealth !== null && (
                      <div className="flex justify-between border-t border-zinc-100 pt-1.5 text-sky-700 dark:border-zinc-800 dark:text-sky-300">
                        <span>纯基础底盘</span>
                        <span className="font-semibold">
                          {`${fmtMoney(pt.pureBaseWealth)} (${fmtDelta((pt.netWorth - pt.pureBaseWealth).toFixed(2))})`}
                        </span>
                      </div>
                    )}
                    {pt.whatIfWealth !== null && (
                      <div className="flex justify-between text-sky-700 dark:text-sky-300">
                        <span>{whatIfLabel}</span>
                        <span className="font-semibold">{fmtMoney(pt.whatIfWealth)}</span>
                      </div>
                    )}
                    {pt.dip ? (
                      <div className="mt-1 rounded-lg bg-amber-50/90 px-2 py-1 text-[10px] font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                        {`下探主因：${pt.dip.driverTitle} (-${fmtMoney(pt.dip.driverAmount)})`}
                      </div>
                    ) : pt.raw.notableOutflows && pt.raw.notableOutflows.length > 0 ? (() => {
                      const items = pt.raw.notableOutflows!;
                      const shown = items.slice(0, 2).map((x) => x.title).join(' + ');
                      const suffix = items.length > 2 ? ` 等${items.length}项` : '';
                      const sum = items.reduce((s, x) => s + Number(x.amount), 0);
                      return (
                        <div className="mt-1 rounded-lg bg-violet-50/85 px-2 py-1 text-[10px] font-medium text-violet-900 dark:bg-violet-500/15 dark:text-violet-200">
                          {`当月特殊支出：${shown}${suffix} (-${fmtMoney(sum)})`}
                        </div>
                      );
                    })() : null}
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
                ? invColor
                : ms.kind === 'withdrawal_start' ||
                    ms.kind === 'retirement_safe' ||
                    ms.kind === 'retirement_target' ||
                    ms.kind === 'pension_claim'
                  ? skyColor
                  : ms.kind === 'loan_settled'
                    ? amberColor
                    : cashColor;
            return (
              <ReferenceLine
                key={ms.id}
                x={xLabel}
                stroke={msColor}
                strokeOpacity={0.5}
                strokeDasharray="3 3"
                strokeWidth={1.15}
                label={
                  shortText
                    ? (props: { viewBox?: { x?: number; y?: number } }) => {
                        const bx = props?.viewBox?.x ?? 0;
                        const by = props?.viewBox?.y ?? 0;
                        return (
                          <text
                            x={placeLeft ? bx - 4 : bx + 4}
                            y={by + (compact ? 10 : 12) + dy}
                            textAnchor={placeLeft ? 'end' : 'start'}
                            fill={msColor}
                            fontSize={compact ? 9 : 10}
                            fontWeight={600}
                          >
                            {shortText}
                          </text>
                        );
                      }
                    : undefined
                }
              />
            );
          })}

          {reserveVal > 0 && (
            <ReferenceLine
              y={reserveVal}
              stroke={amberColor}
              strokeOpacity={0.75}
              strokeDasharray="3 3"
              strokeWidth={1.1}
              label={{
                value: `备用线 ${fmtCompactMoney(reserveVal)}`,
                position: 'insideBottomRight',
                dy: linesClose && reserveVal >= killVal ? -18 : -4,
                fill: amberColor,
                fontSize: compact ? 9 : 10,
                fontWeight: 500,
              }}
            />
          )}

          {killVal > 0 && (
            <ReferenceLine
              y={killVal}
              stroke={roseColor}
              strokeOpacity={0.8}
              strokeDasharray="5 3"
              strokeWidth={1.1}
              label={{
                value: `斩杀线 ${fmtCompactMoney(killVal)}`,
                position: 'insideBottomRight',
                dy: linesClose && killVal > reserveVal ? -18 : -4,
                fill: roseColor,
                fontSize: compact ? 9 : 10,
                fontWeight: 600,
              }}
            />
          )}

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

          {wealthGoalRender && (
            <ReferenceLine
              y={wealthGoalRender.value}
              stroke={amberColor}
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: wealthGoalRender.label,
                position: 'insideTopRight',
                dy: 4,
                fill: amberColor,
                fontSize: compact ? 9 : 10,
                fontWeight: 700,
              }}
            />
          )}

          {wealthGoalRender?.slot && (
            <ReferenceDot
              x={wealthGoalRender.slot.label}
              y={wealthGoalRender.value}
              r={compact ? 4.5 : 5.5}
              fill={amberColor}
              stroke={isDark ? '#141418' : '#FFFFFF'}
              strokeWidth={2}
            />
          )}

          {stressBandSeries && stressBandSeries.length > 0 && (
            <Area
              type="monotone"
              dataKey="stressBand"
              fill={invColor}
              fillOpacity={isDark ? 0.14 : 0.1}
              stroke={invColor}
              strokeOpacity={0.35}
              strokeDasharray="3 3"
              strokeWidth={1}
              isAnimationActive={false}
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

          {pureBaseOverlayViews && pureBaseOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="pureBaseWealth"
              stroke={skyColor}
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 4, fill: skyColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          )}

          {whatIfOverlayViews && whatIfOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="whatIfWealth"
              stroke={amberColor}
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              activeDot={{ r: 4, fill: amberColor, stroke: isDark ? '#141418' : '#FFFFFF', strokeWidth: 1.5 }}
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

          {/* Downward cash dip inflection markers right on the cash layer so small dips are immediately visible! */}
          {data
            .filter((d) => d.dip?.highlighted)
            .map((d) => (
              <ReferenceDot
                key={`nw-dip-${d.periodIndex}`}
                x={d.shortLabel}
                y={hasInv ? d.cash : d.netWorth}
                r={compact ? 3.5 : 4.2}
                fill={isDark ? '#141418' : '#FFFFFF'}
                stroke={d.dip?.fromPlanGroup ? roseColor : amberColor}
                strokeWidth={2}
              />
            ))}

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
  );
});

// ================= 2. Monthly Inflow vs Outflow & Net Surplus Chart =================

export const MonthlyCashflowBarChart = memo(function MonthlyCashflowBarChart({
  monthlyViews,
  birthDate = null,
  height = 345,
  onSelectPeriod,
}: {
  monthlyViews: MonthlyView[];
  birthDate?: string | null;
  height?: number | string;
  onSelectPeriod?: (mv: MonthlyView) => void;
}) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [pinnedPeriod, setPinnedPeriod] = useState<number | null>(null);

  const rawBarData = monthlyViews.slice(1).map((mv) => ({
    shortLabel:
      monthlyViews.length > 360 && mv.periodIndex % 12 === 0
        ? `${mv.periodIndex / 12}年`
        : `${mv.periodIndex}月`,
    label: formatPeriodLabelWithAge(mv.label, mv.monthKey, birthDate, mv.endDate || mv.startDate),
    ownIn: toChartNumber(mv.ownInflowTotal),
    finIn: toChartNumber(mv.financingInflowTotal),
    outflow: toChartNumber(mv.totalOutflow),
    net: toChartNumber(mv.ownNetCashflow),
    raw: mv,
  }));
  const data =
    rawBarData.length <= 180
      ? rawBarData
      : (() => {
          const step = Math.ceil(rawBarData.length / 120);
          return rawBarData.filter(
            (_, idx) => idx === 0 || idx === rawBarData.length - 1 || idx % step === 0,
          );
        })();

  const hasFinancing = data.some((d) => d.finIn > 0);
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const mainLineColor = isDark ? '#F4F4F5' : '#18181B';
  const inflowColor = isDark ? '#2DD4BF' : '#0F766E';
  const outflowColor = isDark ? '#FB7185' : '#E11D48';
  const finColor = isDark ? '#818CF8' : '#4F46E5';

  const pinnedBar =
    pinnedPeriod !== null ? data.find((d) => d.raw.periodIndex === pinnedPeriod) ?? null : null;

  return (
    <div style={{ width: '100%', height }}>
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
            wrapperStyle={{ pointerEvents: 'auto', zIndex: 30 }}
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
                    {pt.raw.notableOutflows && pt.raw.notableOutflows.length > 0 && (() => {
                      const items = pt.raw.notableOutflows!;
                      const shown = items.slice(0, 2).map((x) => x.title).join(' + ');
                      const suffix = items.length > 2 ? ` 等${items.length}项` : '';
                      const sum = items.reduce((s, x) => s + Number(x.amount), 0);
                      return (
                        <div className="mt-1 rounded-lg bg-violet-50/85 px-2 py-1 text-[10px] font-medium text-violet-900 dark:bg-violet-500/15 dark:text-violet-200">
                          {`当月特殊支出：${shown}${suffix} (-${fmtMoney(sum)})`}
                        </div>
                      );
                    })()}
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
  );
});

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

export const ExpenseBreakdownChart = memo(function ExpenseBreakdownChart({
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
});

// ================= 4. Integrated Lifelong Pension & Self-Sustaining Trajectory Chart =================

export const PensionTrajectoryChart = memo(function PensionTrajectoryChart({
  report,
  height = 345,
}: {
  report: RetirementPlanReport;
  height?: number | string;
}) {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const assetColor = isDark ? '#2DD4BF' : '#0F766E';
  const pensionColor = isDark ? '#38BDF8' : '#0284C7';
  const bandColor = isDark ? '#818CF8' : '#6366F1';
  const amberColor = isDark ? '#FBBF24' : '#D97706';

  const data = report.trajectory.map((pt) => ({
    age: pt.age,
    ageLabel: `${pt.age}岁`,
    year: pt.calendarYear,
    assetsReal: Math.round(pt.endAssetsReal),
    annualPensionReal: Math.round(pt.annualPensionReal),
    monthlyPensionReal: Math.round(pt.annualPensionReal / 12),
    mcBand: [Math.round(Math.min(pt.p10Real, pt.p90Real)), Math.round(Math.max(pt.p10Real, pt.p90Real))] as [
      number,
      number,
    ],
    phase: pt.phase,
  }));

  const safeAge = report.reversePlan.earliestSafeRetireAge;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 20, right: 18, left: 0, bottom: 8 }}>
          <defs>
            <linearGradient id="pensionAssetGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={assetColor} stopOpacity={isDark ? 0.28 : 0.22} />
              <stop offset="100%" stopColor={assetColor} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="pensionBandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={bandColor} stopOpacity={isDark ? 0.2 : 0.14} />
              <stop offset="100%" stopColor={bandColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
          <XAxis
            dataKey="ageLabel"
            minTickGap={26}
            interval="preserveStartEnd"
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={{ stroke: gridStroke }}
          />
          <YAxis
            tickFormatter={(v) => fmtCompactMoney(v)}
            tick={{ fontSize: 11, fill: axisColor }}
            tickLine={false}
            axisLine={false}
            width={64}
          />

          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const pt = payload[0].payload as (typeof data)[number];
              return (
                <div className="surface-elevated min-w-[210px] rounded-xl p-3 text-xs tabular-nums">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-1.5 font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
                    <span>{`${pt.age}岁 (${pt.year})`}</span>
                    <span className="text-[10px] font-medium text-zinc-400">
                      {pt.phase === 'accumulating'
                        ? '积累期'
                        : pt.phase === 'bridge'
                          ? '空窗桥接期'
                          : '养老金领取期'}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">剩余净资产 (今日现值)</span>
                      <span className="font-bold text-teal-700 dark:text-teal-400">
                        {fmtMoney(pt.assetsReal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">月领养老金 (今日现值)</span>
                      <span className="font-semibold text-sky-600 dark:text-sky-400">
                        {pt.monthlyPensionReal > 0 ? `+${fmtMoney(pt.monthlyPensionReal)}/月` : '未到领龄'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>波动区间 (P10–P90)</span>
                      <span>{`${fmtCompactMoney(pt.mcBand[0])} ~ ${fmtCompactMoney(pt.mcBand[1])}`}</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />

          <Area
            type="monotone"
            dataKey="mcBand"
            fill="url(#pensionBandGrad)"
            stroke="none"
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="assetsReal"
            fill="url(#pensionAssetGrad)"
            stroke={assetColor}
            strokeWidth={2.2}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="annualPensionReal"
            stroke={pensionColor}
            strokeWidth={1.8}
            strokeDasharray="5 3"
            dot={false}
            isAnimationActive={false}
          />

          <ReferenceLine
            x={`${report.input.retireAge}岁`}
            stroke={amberColor}
            strokeDasharray="4 3"
            strokeWidth={1.4}
            label={{
              value: `停工 ${report.input.retireAge}岁`,
              position: 'insideTopRight',
              fill: amberColor,
              fontSize: 10,
              fontWeight: 700,
            }}
          />
          <ReferenceLine
            x={`${report.input.pensionStartAge}岁`}
            stroke={pensionColor}
            strokeDasharray="4 3"
            strokeWidth={1.4}
            label={{
              value: `领养老金 ${report.input.pensionStartAge}岁`,
              position: 'insideTopLeft',
              fill: pensionColor,
              fontSize: 10,
              fontWeight: 700,
            }}
          />
          {safeAge !== null && safeAge !== report.input.retireAge && (
            <ReferenceLine
              x={`${safeAge}岁`}
              stroke={assetColor}
              strokeDasharray="3 3"
              strokeWidth={1.2}
              label={{
                value: `可安全停工 ${safeAge}岁`,
                position: 'insideBottomRight',
                fill: assetColor,
                fontSize: 10,
                fontWeight: 700,
              }}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
});
