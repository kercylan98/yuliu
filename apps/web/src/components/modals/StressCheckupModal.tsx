import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Dice5,
  ImageDown,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  runMonteCarloAndStressTest,
  type Entry,
  type Ledger,
  type PrePeriod,
  type StressCheckupReport,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { getLedgerFingerprint, useDeferredCompute } from '../../lib/perfCache.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences } from '../../lib/preferences.js';
import { ModalComputeSkeleton } from '../common/ModalLoadingState.js';

interface StressCheckupModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  onOpenPoster?: (report: StressCheckupReport) => void;
  onJumpToDate?: (date: string) => void;
  onClose: () => void;
}

const VOL_PRESETS = [
  { label: '稳健债基 5%', val: 5 },
  { label: '股债平衡 12%', val: 12 },
  { label: '宽基指数 18%', val: 18 },
  { label: '科技成长 26%', val: 26 },
];

export function StressCheckupModal({
  ledger,
  prePeriod,
  entries,
  onOpenPoster,
  onJumpToDate,
  onClose,
}: StressCheckupModalProps) {
  const { resolvedTheme } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const isDark = resolvedTheme === 'dark';
  const [volatility, setVolatility] = useState(18);

  const stressKey = useMemo(
    () => `stress:${getLedgerFingerprint(ledger, prePeriod, entries)}:${volatility}`,
    [ledger, prePeriod, entries, volatility],
  );

  const { data: report } = useDeferredCompute(stressKey, () =>
    runMonteCarloAndStressTest(ledger, prePeriod, entries, {
      simulations: 500,
      annualVolatilityPct: volatility,
    }),
  );

  const chartData = useMemo(
    () =>
      (report?.monteCarlo.series ?? []).map((pt) => ({
        shortLabel: pt.periodIndex === 0 ? '过渡' : `${pt.periodIndex}月`,
        ...pt,
      })),
    [report],
  );

  const gradeColor =
    report?.grade === 'S'
      ? 'from-teal-500 to-emerald-600 text-white'
      : report?.grade === 'A'
        ? 'from-teal-600 to-cyan-600 text-white'
        : report?.grade === 'B'
          ? 'from-indigo-500 to-violet-600 text-white'
          : report?.grade === 'C'
            ? 'from-amber-500 to-orange-500 text-white'
            : 'from-rose-500 to-red-600 text-white';

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[920px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <Dice5 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  蒙特卡洛 500 次真实波动 & 黑天鹅抗压体检
                </h3>
                <p className="text-[11px] text-zinc-400">
                  本地毫秒级完成 500 组随机牛熊波动路径 + 失业生存跑道 + 突发支出承压评估
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {onOpenPoster && report && (
                <button
                  type="button"
                  onClick={() => onOpenPoster(report)}
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  <ImageDown className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">生成脱敏海报</span>
                </button>
              )}
              <button
                type="button"
                onClick={requestClose}
                className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        {!report ? (
          <div className="sheet-scroll flex-1 overflow-y-auto">
            <ModalComputeSkeleton label="正在运行 500 组蒙特卡洛随机波动与黑天鹅压测..." />
          </div>
        ) : (
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Top Grade Hero + Runway + Goal Win Rate */}
          <div className="grid gap-3 md:grid-cols-12">
            {/* Grade Badge Card */}
            <div className="flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 md:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div
                className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br shadow-sm ${gradeColor}`}
              >
                <span className="text-2xl font-black leading-none">{report.grade}</span>
                <span className="mt-0.5 text-[10px] font-semibold opacity-90 tabular-nums">
                  {`${report.score} 分`}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>账本抗压防弹评级</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {report.gradeSummary}
                </p>
              </div>
            </div>

            {/* Survival Runway Card */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 md:col-span-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                <Activity className="h-3.5 w-3.5 text-sky-500" />
                <span>如果今天突然断薪 · 生存跑道</span>
              </div>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {`${report.runwayDaysLean}${report.runwayCapped ? '+' : ''} 天`}
                </span>
                <span className="text-[11px] text-teal-700 dark:text-teal-400">
                  {`约 ${(report.runwayDaysLean / 30).toFixed(1)} 个月`}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 tabular-nums">
                {`不停定投可撑 ${report.runwayDaysNormal} 天 · 停定投保现金可撑 ${report.runwayDaysLean} 天`}
              </div>
            </div>

            {/* Monte Carlo Goal Win Rate Card */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 md:col-span-3 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                <Target className="h-3.5 w-3.5 text-violet-500" />
                <span>蒙特卡洛目标胜率</span>
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-violet-700 dark:text-violet-300">
                {report.monteCarlo.goalSuccessRatePct !== null
                  ? `${report.monteCarlo.goalSuccessRatePct}%`
                  : report.monteCarlo.hasInvestments
                    ? '未设目标'
                    : '无定投'}
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 tabular-nums">
                {report.monteCarlo.goalAmount
                  ? `500 次模拟达 ${fmtCompactMoney(report.monteCarlo.goalAmount)}`
                  : '在定投条目填目标额即可测算胜率'}
              </div>
            </div>
          </div>

          {/* Monte Carlo Confidence Fan Chart */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  500 次随机市场波动置信扇形（总净资产 P10 / P50 / P90）
                </h4>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  当前假设年化波动率 <strong className="text-violet-600 dark:text-violet-300">{volatility}%</strong>
                  {!report.monteCarlo.hasInvestments && '（当前账本暂无定投条目，故呈现确定性现金轨迹）'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {VOL_PRESETS.map((pr) => (
                  <button
                    key={pr.val}
                    type="button"
                    onClick={() => setVolatility(pr.val)}
                    className={`btn-press rounded-lg px-2 py-1 text-[10px] font-medium ${
                      volatility === pr.val
                        ? 'bg-violet-600 text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[245px] w-full">
              <ResponsiveContainer>
                <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                  <defs>
                    <linearGradient id="mcOuterGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={isDark ? 0.22 : 0.16} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="mcInnerGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7C3AED" stopOpacity={isDark ? 0.34 : 0.24} />
                      <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.08} />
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
                    tickFormatter={(v) => fmtCompactMoney(v)}
                    tick={{ fontSize: 10, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                    width={62}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload as (typeof chartData)[number];
                      return (
                        <div className="surface-elevated rounded-xl p-2.5 text-[11px] tabular-nums space-y-1">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100">{pt.label}</div>
                          <div className="flex justify-between gap-4 text-teal-600 dark:text-teal-400">
                            <span>P90 顺风行情</span>
                            <span className="font-semibold">{fmtMoney(pt.p90NetWorth)}</span>
                          </div>
                          <div className="flex justify-between gap-4 font-bold text-zinc-900 dark:text-zinc-50">
                            <span>P50 中位预期</span>
                            <span>{fmtMoney(pt.p50NetWorth)}</span>
                          </div>
                          <div className="flex justify-between gap-4 text-rose-600 dark:text-rose-400">
                            <span>P10 倒霉行情</span>
                            <span className="font-semibold">{fmtMoney(pt.p10NetWorth)}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="bandOuter"
                    stroke="none"
                    fill="url(#mcOuterGrad)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="bandInner"
                    stroke="none"
                    fill="url(#mcInnerGrad)"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="p90NetWorth"
                    stroke={isDark ? '#2DD4BF' : '#0F766E'}
                    strokeWidth={1.4}
                    strokeDasharray="4 4"
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="p10NetWorth"
                    stroke={isDark ? '#FB7185' : '#DC2626'}
                    strokeWidth={1.4}
                    strokeDasharray="4 4"
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="p50NetWorth"
                    stroke={isDark ? '#F4F4F5' : '#18181B'}
                    strokeWidth={2.3}
                    dot={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-zinc-100 pt-3 text-center tabular-nums dark:border-zinc-800">
              <div>
                <div className="text-[10px] text-rose-500">P10 逆风期末净资产</div>
                <div className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {fmtCompactMoney(report.monteCarlo.p10FinalNetWorth)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-400">P50 中位期末净资产</div>
                <div className="mt-0.5 text-sm font-bold text-violet-700 dark:text-violet-300">
                  {fmtCompactMoney(report.monteCarlo.p50FinalNetWorth)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-teal-600 dark:text-teal-400">P90 顺风期末净资产</div>
                <div className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {fmtCompactMoney(report.monteCarlo.p90FinalNetWorth)}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Split: 4 Sudden Shock Shields + Top 3 Weakest Dates */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <h4 className="mb-2.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                突发大额支出抗冲击测试（首月突然支出）
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {report.emergencyShocks.map((sh) => (
                  <div
                    key={sh.amount}
                    className={`rounded-xl border p-2.5 tabular-nums ${
                      sh.aboveReserve
                        ? 'border-teal-200/80 bg-teal-50/50 dark:border-teal-500/25 dark:bg-teal-500/10'
                        : sh.survives
                          ? 'border-amber-200/80 bg-amber-50/50 dark:border-amber-500/25 dark:bg-amber-500/10'
                          : 'border-rose-200/80 bg-rose-50/50 dark:border-rose-500/25 dark:bg-rose-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {sh.label}
                      </span>
                      {sh.aboveReserve ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <AlertTriangle
                          className={`h-3.5 w-3.5 ${sh.survives ? 'text-amber-500' : 'text-rose-500'}`}
                        />
                      )}
                    </div>
                    <div className="mt-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                      {sh.aboveReserve
                        ? '安全守住备用金'
                        : sh.survives
                          ? '不穿底，但动用备用金'
                          : `会穿底 (${fmtCompactMoney(sh.minBalanceAfter)})`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <h4 className="mb-2.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                全周期最脆弱的 3 个资金时点
              </h4>
              <div className="space-y-2">
                {report.weakestMonths.map((w, idx) => (
                  <button
                    key={`${w.periodIndex}-${w.date}`}
                    type="button"
                    onClick={() => {
                      onJumpToDate?.(w.date);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl bg-white px-3 py-2 text-left ring-1 ring-zinc-200/70 transition hover:bg-zinc-50 dark:bg-zinc-950/60 dark:ring-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-rose-50 text-[10px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {w.date} ({w.periodIndex === 0 ? '过渡期' : `第 ${w.periodIndex} 月`})
                        </div>
                        <div className="text-[10px] text-zinc-400 tabular-nums">
                          {`可花余额 ${fmtMoney(w.availableBuffer)}`}
                        </div>
                      </div>
                    </div>
                    <span className="font-bold text-rose-600 tabular-nums dark:text-rose-400">
                      {fmtMoney(w.balance)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
