import { useState } from 'react';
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
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
import { usePreferences } from '../../lib/preferences.js';

export function MiniSparkline({
  monthlyViews,
  reserveAmount,
  killLineFloor = '0',
  unexpectedOverlayViews = null,
  ownPoolOverlayViews = null,
  whatIfOverlayViews = null,
  whatIfLabel = '假设支出后',
  stressBandSeries = null,
  milestones = [],
  cashDips = [],
  globalMinPeriodIndex,
  birthDate = null,
  height = 196,
  onSelectPeriod,
}: {
  monthlyViews: MonthlyView[];
  reserveAmount: string;
  killLineFloor?: string;
  unexpectedOverlayViews?: MonthlyView[] | null;
  ownPoolOverlayViews?: MonthlyView[] | null;
  whatIfOverlayViews?: MonthlyView[] | null;
  whatIfLabel?: string;
  stressBandSeries?: MonteCarloPoint[] | null;
  milestones?: ChartMilestone[];
  cashDips?: CashDipPoint[];
  globalMinPeriodIndex?: number;
  birthDate?: string | null;
  height?: number;
  onSelectPeriod?: (mv: MonthlyView) => void;
}) {
  const { resolvedTheme, tr } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [pinnedPeriod, setPinnedPeriod] = useState<number | null>(null);

  const dipByPeriod = new Map(cashDips.map((d) => [d.periodIndex, d]));
  const isUltraLong = monthlyViews.length > 361;
  const rawData = monthlyViews.map((mv, idx) => ({
    periodIndex: mv.periodIndex,
    shortLabel:
      mv.periodIndex === 0
        ? '过渡'
        : isUltraLong && mv.periodIndex % 12 === 0
          ? `${mv.periodIndex / 12}年`
          : `${mv.periodIndex}月`,
    label: formatPeriodLabelWithAge(mv.label, mv.monthKey, birthDate, mv.endDate || mv.startDate),
    closing: toChartNumber(mv.closingBalance),
    available: toChartNumber(mv.availableBuffer),
    dip: dipByPeriod.get(mv.periodIndex) ?? null,
    unexpected: unexpectedOverlayViews?.[idx]
      ? toChartNumber(unexpectedOverlayViews[idx].closingBalance)
      : null,
    ownPool: ownPoolOverlayViews?.[idx]
      ? toChartNumber(ownPoolOverlayViews[idx].closingBalance)
      : null,
    whatIf: whatIfOverlayViews?.[idx]
      ? toChartNumber(whatIfOverlayViews[idx].closingBalance)
      : null,
    stressBand: stressBandSeries?.[idx]
      ? (() => {
          const s = stressBandSeries[idx];
          const lo = s.p10Cash !== undefined ? s.p10Cash : s.p10NetWorth;
          const hi = s.p90Cash !== undefined ? s.p90Cash : s.p90NetWorth;
          return [Math.min(lo, hi), Math.max(lo, hi)] as [number, number];
        })()
      : null,
    raw: mv,
  }));

  // Smart downsampling for 50–100 year mobile trajectories while preserving global minimum, key milestones & pinned points
  const data = (() => {
    if (rawData.length <= 180) return rawData;
    const mustKeep = new Set<number>([0, rawData.length - 1]);
    let minIdx = 0;
    for (let i = 1; i < rawData.length; i++) {
      if (rawData[i].closing < rawData[minIdx].closing) minIdx = i;
    }
    mustKeep.add(minIdx);
    if (globalMinPeriodIndex !== undefined) {
      const gmIdx = rawData.findIndex((r) => r.periodIndex === globalMinPeriodIndex);
      if (gmIdx >= 0) mustKeep.add(gmIdx);
    }
    for (const ms of milestones) {
      const mIdx = rawData.findIndex((r) => r.periodIndex === ms.periodIndex);
      if (mIdx >= 0) mustKeep.add(mIdx);
    }
    for (const dp of cashDips) {
      if (!dp.highlighted) continue;
      const dIdx = rawData.findIndex((r) => r.periodIndex === dp.periodIndex);
      if (dIdx >= 0) mustKeep.add(dIdx);
    }
    if (pinnedPeriod !== null) {
      const pIdx = rawData.findIndex((r) => r.periodIndex === pinnedPeriod);
      if (pIdx >= 0) mustKeep.add(pIdx);
    }
    const stride = Math.ceil(rawData.length / 150);
    return rawData.filter((_, i) => i % stride === 0 || mustKeep.has(i));
  })();

  const minRow =
    globalMinPeriodIndex !== undefined
      ? data.find((d) => d.periodIndex === globalMinPeriodIndex) ?? null
      : null;

  const slotMap = new Map(data.map((d, pos) => [d.periodIndex, { label: d.shortLabel, pos }]));
  const positionedMilestones = (() => {
    const deduped: ChartMilestone[] = [];
    const seen = new Set<string>();
    for (const ms of milestones) {
      if (ms.kind === 'min_cash' || !slotMap.has(ms.periodIndex)) continue;
      const key = `${ms.periodIndex}-${ms.kind}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(ms);
    }
    deduped.sort((a, b) => a.periodIndex - b.periodIndex);
    const totalSlots = Math.max(1, data.length - 1);
    const laneOccupiedUntil: number[] = [-1, -1];
    return deduped.map((ms) => {
      const slot = slotMap.get(ms.periodIndex)!;
      const posFrac = slot.pos / totalSlots;
      const placeLeft = posFrac > 0.62;
      const rawLabel = ms.kind === 'investment_goal' ? '定投达标' : ms.title;
      const localized = tr(rawLabel);
      const maxChars = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(localized) ? 6 : 11;
      const shortText = localized.length > maxChars ? `${localized.slice(0, maxChars)}…` : localized;
      const estW = Math.min(0.32, Math.max(0.16, shortText.length * 0.028));
      const startF = placeLeft ? Math.max(0, posFrac - estW) : posFrac;
      const endF = placeLeft ? posFrac : Math.min(1, posFrac + estW);
      let lane = -1;
      for (let i = 0; i < laneOccupiedUntil.length; i++) {
        if (startF >= laneOccupiedUntil[i] + 0.02) {
          lane = i;
          laneOccupiedUntil[i] = endF;
          break;
        }
      }
      return {
        ms,
        xLabel: slot.label,
        placeLeft,
        dy: lane >= 0 ? lane * 13 : 0,
        shortText: lane >= 0 ? shortText : '',
      };
    });
  })();

  const pinnedRow = pinnedPeriod !== null ? data.find((d) => d.periodIndex === pinnedPeriod) ?? null : null;

  const reserve = Math.max(0, toChartNumber(reserveAmount));
  const killVal = Math.max(0, toChartNumber(killLineFloor));
  const allVals: number[] = [killVal, reserve];
  for (const d of data) {
    allVals.push(d.closing);
    if (d.unexpected !== null) allVals.push(d.unexpected);
    if (d.ownPool !== null) allVals.push(d.ownPool);
    if (d.whatIf !== null) allVals.push(d.whatIf);
    if (d.stressBand !== null) allVals.push(d.stressBand[0], d.stressBand[1]);
  }
  const minY = Math.min(...allVals);
  const maxY = Math.max(...allVals, killVal + 1000, reserve + 1000);
  const hasCashGap = minY < -0.01;
  const yDomainMin = hasCashGap ? Math.floor(minY * 1.12) : 0;
  const yDomainMax = Math.ceil(maxY * 1.08);
  const ySpan = Math.max(1, yDomainMax - yDomainMin);
  const linesClose = reserve > 0 && Math.abs(reserve - killVal) / ySpan < 0.18;
  const reserveHigher = reserve >= killVal;

  const mainStroke = isDark ? '#F4F4F5' : '#18181B';
  const tealStroke = isDark ? '#2DD4BF' : '#0F766E';
  const roseStroke = isDark ? '#FB7185' : '#DC2626';
  const amberStroke = isDark ? '#FBBF24' : '#D97706';
  const violetStroke = isDark ? '#A78BFA' : '#7C3AED';
  const skyStroke = isDark ? '#38BDF8' : '#0284C7';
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

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 20, right: 10, left: 0, bottom: 2 }}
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
            padding={{ left: 6, right: 6 }}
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
            width={54}
          />
          <Tooltip
            wrapperStyle={{ pointerEvents: 'auto', zIndex: 30 }}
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
                <div className="surface-elevated min-w-[172px] rounded-xl p-2.5 text-[11px] tabular-nums">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">{row.label}</div>
                  <div className="mt-1 flex justify-between gap-3">
                    <span className="text-zinc-400">月末余额</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-50">
                      {fmtMoney(row.closing)}
                    </span>
                  </div>
                  {toChartNumber(row.raw.minIntradayBalance) < row.closing - 0.5 && (
                    <div className="flex justify-between gap-3 text-amber-700 dark:text-amber-300">
                      <span>{`盘中最低 (${row.raw.minIntradayDate.slice(5)})`}</span>
                      <span className="font-semibold">
                        {fmtMoney(row.raw.minIntradayBalance)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-400">距斩杀线</span>
                    <span
                      className={`font-semibold ${
                        row.closing < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : vsKill < 0
                            ? 'text-amber-600 dark:text-amber-400'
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
                  {row.whatIf !== null && (
                    <div className="flex justify-between gap-3 text-sky-700 dark:text-sky-300">
                      <span>{whatIfLabel}</span>
                      <span className="font-semibold">{fmtMoney(row.whatIf)}</span>
                    </div>
                  )}
                  {row.dip ? (
                    <div className="mt-1 rounded-lg bg-amber-50/90 px-2 py-1 text-[10px] font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                      {`下探主因：${row.dip.driverTitle} (-${fmtMoney(row.dip.driverAmount)})`}
                    </div>
                  ) : row.raw.notableOutflows && row.raw.notableOutflows.length > 0 ? (() => {
                    const items = row.raw.notableOutflows!;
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
                        onSelectPeriod(row.raw);
                      }}
                      className="mt-1.5 flex w-full items-center justify-between border-t border-zinc-100 pt-1.5 text-[10px] font-semibold text-teal-700 dark:border-zinc-800 dark:text-teal-400"
                    >
                      <span>{isTouchLikeViewport() ? '再点或点此查看解剖' : '点击查看当月收支解剖'}</span>
                      <span>→</span>
                    </button>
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
          {hasCashGap && (
            <ReferenceArea
              y1={yDomainMin}
              y2={0}
              fill={roseStroke}
              fillOpacity={isDark ? 0.16 : 0.12}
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
          {(killVal > 0 || hasCashGap) && (
            <ReferenceLine
              y={killVal}
              stroke={roseStroke}
              strokeOpacity={0.9}
              strokeDasharray={hasCashGap ? undefined : '5 3'}
              strokeWidth={hasCashGap ? 1.4 : 1.15}
              label={{
                value: killVal > 0 ? `斩杀线 ${fmtMoney(killVal)}` : `断流线 ${fmtMoney(0)}`,
                position: 'insideBottomRight',
                dy: linesClose && !reserveHigher ? -18 : -3,
                fill: roseStroke,
                fontSize: 9.5,
                fontWeight: 700,
              }}
            />
          )}
          {stressBandSeries && stressBandSeries.length > 0 && (
            <Area
              type="monotone"
              dataKey="stressBand"
              fill={violetStroke}
              fillOpacity={isDark ? 0.16 : 0.12}
              stroke={violetStroke}
              strokeOpacity={0.35}
              strokeDasharray="3 3"
              strokeWidth={1}
              isAnimationActive={false}
            />
          )}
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
          {whatIfOverlayViews && whatIfOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="whatIf"
              stroke={skyStroke}
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              isAnimationActive={false}
            />
          )}
          {positionedMilestones.map(({ ms, xLabel, placeLeft, dy, shortText }) => {
            const stroke =
              ms.kind === 'investment_goal'
                ? violetStroke
                : ms.kind === 'retirement_safe' ||
                    ms.kind === 'retirement_target' ||
                    ms.kind === 'pension_claim' ||
                    ms.kind === 'withdrawal_start'
                  ? skyStroke
                  : ms.kind === 'loan_settled'
                    ? amberStroke
                    : tealStroke;
            return (
              <ReferenceLine
                key={ms.id}
                x={xLabel}
                stroke={stroke}
                strokeOpacity={0.55}
                strokeDasharray="2 3"
                strokeWidth={1.1}
                label={
                  shortText
                    ? (props: { viewBox?: { x?: number; y?: number } }) => {
                        const bx = props?.viewBox?.x ?? 0;
                        const by = props?.viewBox?.y ?? 0;
                        return (
                          <text
                            x={placeLeft ? bx - 4 : bx + 4}
                            y={by + 10 + dy}
                            textAnchor={placeLeft ? 'end' : 'start'}
                            fill={stroke}
                            fontSize={9}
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
          {/* Highlight downward cash dip inflection dots directly on the curve (skipping globalMin so it never collides!) */}
          {data
            .filter((d) => d.dip?.highlighted && d.periodIndex !== globalMinPeriodIndex)
            .map((d) => (
              <ReferenceDot
                key={`dip-${d.periodIndex}`}
                x={d.shortLabel}
                y={d.closing}
                r={3.4}
                fill={isDark ? '#141418' : '#FFFFFF'}
                stroke={d.dip?.fromPlanGroup ? roseStroke : amberStroke}
                strokeWidth={1.8}
              />
            ))}
          {minRow && (
            <ReferenceDot
              x={minRow.shortLabel}
              y={minRow.closing}
              r={4.2}
              fill={roseStroke}
              stroke={isDark ? '#141418' : '#FFFFFF'}
              strokeWidth={1.5}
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
  );
}
