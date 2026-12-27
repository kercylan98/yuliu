import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeftRight, X } from 'lucide-react';
import { calculateCashflow, D, toChartNumber } from '@yuliu/shared';
import { fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import type { StoredLedgerData } from '../../lib/localStore.js';
import { usePreferences } from '../../lib/preferences.js';
import { Select } from '../common/Select.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';

interface LedgerCompareModalProps {
  allLedgerData: StoredLedgerData[];
  initialLeftId: string;
  onClose: () => void;
}

export function LedgerCompareModal({
  allLedgerData,
  initialLeftId,
  onClose,
}: LedgerCompareModalProps) {
  const { resolvedTheme } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const isDark = resolvedTheme === 'dark';

  const defaultRight =
    allLedgerData.find((d) => d.ledger.id !== initialLeftId)?.ledger.id ??
    allLedgerData[0]?.ledger.id ??
    '';

  const [leftId, setLeftId] = useState(initialLeftId);
  const [rightId, setRightId] = useState(defaultRight);
  const [chartMetric, setChartMetric] = useState<'networth' | 'cash'>('networth');

  const leftData = allLedgerData.find((d) => d.ledger.id === leftId) ?? allLedgerData[0];
  const rightData = allLedgerData.find((d) => d.ledger.id === rightId) ?? allLedgerData[1] ?? allLedgerData[0];

  const leftCalc = useMemo(
    () =>
      leftData
        ? calculateCashflow(leftData.ledger, leftData.prePeriod, leftData.entries)
        : null,
    [leftData],
  );
  const rightCalc = useMemo(
    () =>
      rightData
        ? calculateCashflow(rightData.ledger, rightData.prePeriod, rightData.entries)
        : null,
    [rightData],
  );

  const overlayData = useMemo(() => {
    if (!leftCalc || !rightCalc) return [];
    const maxLen = Math.max(leftCalc.monthlyViews.length, rightCalc.monthlyViews.length);
    const points = [];
    for (let i = 0; i < maxLen; i++) {
      const lmv = leftCalc.monthlyViews[i];
      const rmv = rightCalc.monthlyViews[i];
      points.push({
        label: i === 0 ? '过渡' : `${i}月`,
        leftVal: lmv
          ? toChartNumber(
              chartMetric === 'networth'
                ? lmv.endingNetWorth ?? lmv.closingBalance
                : lmv.closingBalance,
            )
          : null,
        rightVal: rmv
          ? toChartNumber(
              chartMetric === 'networth'
                ? rmv.endingNetWorth ?? rmv.closingBalance
                : rmv.closingBalance,
            )
          : null,
      });
    }
    return points;
  }, [leftCalc, rightCalc, chartMetric]);

  if (!leftData || !rightData || !leftCalc || !rightCalc) return null;

  const ls = leftCalc.summary;
  const rs = rightCalc.summary;

  const rows = [
    {
      label: '最低可花余额',
      left: ls.globalMinAvailableBuffer,
      right: rs.globalMinAvailableBuffer,
      leftSub: ls.globalMinDate,
      rightSub: rs.globalMinDate,
    },
    {
      label: '期末现金余额',
      left: ls.finalBalance,
      right: rs.finalBalance,
      leftSub: `${leftData.ledger.horizonMonths}月`,
      rightSub: `${rightData.ledger.horizonMonths}月`,
    },
    {
      label: '期末投资市值',
      left: ls.investmentSummary?.totalEndingBalance ?? '0',
      right: rs.investmentSummary?.totalEndingBalance ?? '0',
      leftSub: ls.investmentSummary?.hasInvestments
        ? `收益 ${fmtDelta(ls.investmentSummary.totalGain)}`
        : '无定投',
      rightSub: rs.investmentSummary?.hasInvestments
        ? `收益 ${fmtDelta(rs.investmentSummary.totalGain)}`
        : '无定投',
    },
    {
      label: '期末总净资产',
      left: ls.finalNetWorth ?? ls.finalBalance,
      right: rs.finalNetWorth ?? rs.finalBalance,
      leftSub: ls.finalMonthKey,
      rightSub: rs.finalMonthKey,
      highlight: true,
    },
  ];

  const options = allLedgerData.map((d) => ({
    value: d.ledger.id,
    label: d.ledger.name,
    badge: `${d.ledger.horizonMonths}月`,
  }));

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const leftColor = isDark ? '#2DD4BF' : '#0F766E';
  const rightColor = isDark ? '#A78BFA' : '#7C3AED';

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-2xl sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>

          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h3 className="text-base font-semibold text-zinc-900 sm:text-sm dark:text-zinc-50">
                多账本横向对比
              </h3>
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

        <div className="sheet-scroll flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* Ledger Pickers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-teal-700 dark:text-teal-400">
                <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
                <span>方案 A（基准）</span>
              </div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={leftId}
                onChange={setLeftId}
                options={options}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-violet-600 dark:text-violet-400">
                <span className="h-2 w-2 rounded-full bg-violet-600 dark:bg-violet-400" />
                <span>方案 B（对比）</span>
              </div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={rightId}
                onChange={setRightId}
                options={options}
              />
            </div>
          </div>

          {/* Overlay Comparison Chart */}
          <div className="rounded-2xl border border-zinc-200/75 bg-zinc-50/60 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-zinc-200/70 p-0.5 text-[11px] dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setChartMetric('networth')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    chartMetric === 'networth'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  总净资产轨迹
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('cash')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    chartMetric === 'cash'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  现金余额轨迹
                </button>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <span className="h-[2px] w-3 bg-teal-600 dark:bg-teal-400" />
                  <span className="max-w-[84px] truncate">{leftData.ledger.name}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-[2px] w-3 bg-violet-600 dark:bg-violet-400" />
                  <span className="max-w-[84px] truncate">{rightData.ledger.name}</span>
                </span>
              </div>
            </div>

            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <LineChart data={overlayData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    minTickGap={26}
                    interval="preserveStartEnd"
                    tick={{ fontSize: 10, fill: axisColor }}
                    tickLine={false}
                    axisLine={{ stroke: gridStroke }}
                  />
                  <YAxis
                    tickFormatter={(v) => fmtCompactMoney(v)}
                    tick={{ fontSize: 10, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                    width={58}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as (typeof overlayData)[number];
                      return (
                        <div className="surface-elevated rounded-xl p-2.5 text-xs tabular-nums space-y-1">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {pt.label}
                          </div>
                          {pt.leftVal !== null && (
                            <div className="flex justify-between gap-4 text-teal-700 dark:text-teal-400">
                              <span className="truncate max-w-[110px]">{leftData.ledger.name}</span>
                              <span className="font-bold">{fmtMoney(pt.leftVal)}</span>
                            </div>
                          )}
                          {pt.rightVal !== null && (
                            <div className="flex justify-between gap-4 text-violet-600 dark:text-violet-400">
                              <span className="truncate max-w-[110px]">{rightData.ledger.name}</span>
                              <span className="font-bold">{fmtMoney(pt.rightVal)}</span>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="leftVal"
                    stroke={leftColor}
                    strokeWidth={2.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rightVal"
                    stroke={rightColor}
                    strokeWidth={2.2}
                    strokeDasharray="5 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Side-by-Side Metric Table */}
          <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/75 dark:divide-zinc-800 dark:border-zinc-800">
            <div className="grid grid-cols-12 bg-zinc-50 px-4 py-2.5 text-[11px] font-medium text-zinc-400 dark:bg-zinc-900/70">
              <span className="col-span-3">指标</span>
              <span className="col-span-3 text-right">方案 A</span>
              <span className="col-span-3 text-right">方案 B</span>
              <span className="col-span-3 text-right">B 相对 A 差额</span>
            </div>
            {rows.map((r) => {
              const diff = D(r.right).minus(D(r.left));
              const isPos = diff.gt(0);
              const isZero = diff.abs().lt(0.01);
              return (
                <div
                  key={r.label}
                  className={`grid grid-cols-12 items-center px-4 py-3 tabular-nums ${
                    r.highlight ? 'bg-zinc-50/70 dark:bg-zinc-900/50' : ''
                  }`}
                >
                  <span className="col-span-3 font-medium text-zinc-700 dark:text-zinc-200">
                    {r.label}
                  </span>
                  <div className="col-span-3 text-right">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {fmtMoney(r.left)}
                    </div>
                    <div className="text-[10px] text-zinc-400">{r.leftSub}</div>
                  </div>
                  <div className="col-span-3 text-right">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {fmtMoney(r.right)}
                    </div>
                    <div className="text-[10px] text-zinc-400">{r.rightSub}</div>
                  </div>
                  <div className="col-span-3 text-right">
                    {isZero ? (
                      <span className="text-zinc-400">持平</span>
                    ) : (
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isPos
                            ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        {fmtDelta(diff.toFixed(2))}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
