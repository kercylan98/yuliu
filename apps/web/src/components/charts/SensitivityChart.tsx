import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toChartNumber, type SensitivityResult } from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';

export function SensitivityChart({ result }: { result: SensitivityResult }) {
  const data = result.points.map((pt) => ({
    x: Number(pt.value),
    xLabel: pt.value,
    minBuffer: toChartNumber(pt.globalMinAvailableBuffer),
    jan5: pt.jan5AfterBills !== null ? toChartNumber(pt.jan5AfterBills) : null,
    raw: pt,
  }));

  const critNum = result.criticalValue !== null ? Number(result.criticalValue) : null;

  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 18, right: 18, left: 0, bottom: 6 }}>
          <defs>
            <linearGradient id="sensGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0F766E" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#0F766E" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 4" stroke="rgba(24,24,27,0.06)" vertical={false} />
          <XAxis
            dataKey="x"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={{ fontSize: 11, fill: '#A1A1AA' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(24,24,27,0.08)' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#A1A1AA' }}
            tickFormatter={(v) => fmtCompactMoney(v)}
            tickLine={false}
            axisLine={false}
            width={60}
          />
          <Tooltip
            cursor={{ stroke: 'rgba(24,24,27,0.16)', strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const row = payload[0].payload as (typeof data)[number];
              const pt = row.raw;
              return (
                <div className="surface-elevated rounded-xl p-3 text-xs tabular-nums">
                  <div className="font-semibold text-zinc-900">
                    {pt.value} {result.unit}
                    {pt.dailyAvg ? ` · 日均 ¥${pt.dailyAvg}` : ''}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <div className="flex justify-between gap-5">
                      <span className="text-zinc-400">最低可动用</span>
                      <span
                        className={`font-bold ${
                          pt.breachesReserve ? 'text-rose-600' : 'text-teal-700'
                        }`}
                      >
                        {fmtMoney(pt.globalMinAvailableBuffer)}
                      </span>
                    </div>
                    {pt.jan5AfterBills !== null && (
                      <div className="flex justify-between gap-5">
                        <span className="text-zinc-400">1/5 账单后</span>
                        <span
                          className={
                            Number(pt.jan5AfterBills) < 0
                              ? 'font-bold text-rose-600'
                              : 'text-zinc-800'
                          }
                        >
                          {fmtMoney(pt.jan5AfterBills)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-5">
                      <span className="text-zinc-400">1 月取现</span>
                      <span className="text-zinc-700">{fmtMoney(pt.month1CashAdvance)}</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <ReferenceLine y={0} stroke="#DC2626" strokeOpacity={0.6} strokeDasharray="4 4" />
          {critNum !== null && Number.isFinite(critNum) && (
            <ReferenceLine
              x={critNum}
              stroke="#B45309"
              strokeDasharray="4 4"
              strokeWidth={1.6}
              label={{
                value: `临界 ${result.criticalValue}`,
                position: 'top',
                fill: '#B45309',
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="minBuffer"
            fill="url(#sensGrad)"
            stroke="#0F766E"
            strokeWidth={2}
            isAnimationActive={false}
          />
          {result.param === 'pre_period_spent' && (
            <Line
              type="monotone"
              dataKey="jan5"
              stroke="#DC2626"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              dot={{ r: 2.5, fill: '#DC2626' }}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
