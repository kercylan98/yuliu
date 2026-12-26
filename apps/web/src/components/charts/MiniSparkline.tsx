import { Area, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, YAxis } from 'recharts';
import { toChartNumber, type MonthlyView } from '@yuliu/shared';

export function MiniSparkline({
  monthlyViews,
  reserveAmount,
  killLineFloor = '0',
  unexpectedOverlayViews = null,
  ownPoolOverlayViews = null,
  height = 72,
}: {
  monthlyViews: MonthlyView[];
  reserveAmount: string;
  killLineFloor?: string;
  unexpectedOverlayViews?: MonthlyView[] | null;
  ownPoolOverlayViews?: MonthlyView[] | null;
  height?: number;
}) {
  const data = monthlyViews.slice(0, 15).map((mv, idx) => ({
    label: mv.monthKey,
    closing: toChartNumber(mv.closingBalance),
    unexpected: unexpectedOverlayViews?.[idx]
      ? toChartNumber(unexpectedOverlayViews[idx].closingBalance)
      : null,
    ownPool: ownPoolOverlayViews?.[idx]
      ? toChartNumber(ownPoolOverlayViews[idx].closingBalance)
      : null,
  }));
  const reserve = toChartNumber(reserveAmount);
  const killVal = Math.max(0, toChartNumber(killLineFloor));
  const minY = Math.min(killVal, ...data.map((d) => d.closing));
  const maxY = Math.max(reserve, killVal + 1000, ...data.map((d) => d.closing));
  const breachesKill = minY < killVal - 0.01;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 2 }}>
          <defs>
            <linearGradient id="miniPineGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0F766E" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={[breachesKill ? minY * 1.12 : Math.min(0, killVal), maxY * 1.05]} />
          {breachesKill && (
            <ReferenceArea y1={minY * 1.12} y2={killVal} fill="#DC2626" fillOpacity={0.14} />
          )}
          {reserve > killVal && (
            <ReferenceLine y={reserve} stroke="#D97706" strokeOpacity={0.7} strokeDasharray="3 3" strokeWidth={1} />
          )}
          <ReferenceLine y={killVal} stroke="#DC2626" strokeOpacity={0.85} strokeWidth={1.25} />
          <Area
            type="monotone"
            dataKey="closing"
            stroke="#18181B"
            strokeWidth={1.8}
            fill="url(#miniPineGrad)"
            isAnimationActive={false}
          />
          {unexpectedOverlayViews && unexpectedOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="unexpected"
              stroke="#D97706"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
          )}
          {ownPoolOverlayViews && ownPoolOverlayViews.length > 0 && (
            <Line
              type="monotone"
              dataKey="ownPool"
              stroke="#7C3AED"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
