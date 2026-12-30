import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Scale, ShieldAlert, Sparkles, X } from 'lucide-react';
import {
  analyzeLoanTruthMirror,
  type LoanQuoteInputMode,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';

interface LoanTruthMirrorModalProps {
  defaultMonthlyIncome?: string | null;
  onClose: () => void;
}

export function LoanTruthMirrorModal({
  defaultMonthlyIncome,
  onClose,
}: LoanTruthMirrorModalProps) {
  const { tr, currencySymbol } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const [quoteMode, setQuoteMode] = useState<LoanQuoteInputMode>('monthly_fee_pct');
  const [principal, setPrincipal] = useState('20000');
  const [periods, setPeriods] = useState('12');
  const [monthlyFeePct, setMonthlyFeePct] = useState('0.65');
  const [dailyRatePct, setDailyRatePct] = useState('0.05');
  const [monthlyPayment, setMonthlyPayment] = useState('1800');
  const [aprPct, setAprPct] = useState('3.6');
  const [monthlyIncome, setMonthlyIncome] = useState(defaultMonthlyIncome || '10000');

  const report = useMemo(
    () =>
      analyzeLoanTruthMirror({
        principal,
        periods: Math.max(1, Number(periods) || 12),
        quoteMode,
        monthlyFeePct,
        dailyRatePct,
        monthlyPayment,
        aprPct,
        userMonthlyIncome: monthlyIncome,
      }),
    [principal, periods, quoteMode, monthlyFeePct, dailyRatePct, monthlyPayment, aprPct, monthlyIncome],
  );

  const tierStyle =
    report.riskTier === 'fair'
      ? {
          wrap: 'border-teal-200/85 bg-teal-50/70 text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/12 dark:text-teal-200',
          badge: 'bg-teal-600 text-white',
          label: '利率较合理',
          desc: '属于常规银行消费贷或低息分期区间，仍需量力而行、守住应急底线。',
          Icon: CheckCircle2,
        }
      : report.riskTier === 'moderate'
        ? {
            wrap: 'border-sky-200/85 bg-sky-50/70 text-sky-950 dark:border-sky-500/30 dark:bg-sky-500/12 dark:text-sky-200',
            badge: 'bg-sky-600 text-white',
            label: '中等偏贵',
            desc: '高于常见稳健理财收益，有余钱建议优先提前还清，避免长期利息吞噬结余。',
            Icon: Sparkles,
          }
        : report.riskTier === 'high'
          ? {
              wrap: 'border-amber-200/85 bg-amber-50/75 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-200',
              badge: 'bg-amber-600 text-white',
              label: '高息警惕',
              desc: '真实年化已显著高于宣传费率，切忌用于日常消费或职场空窗期硬撑。',
              Icon: AlertTriangle,
            }
          : {
              wrap: 'border-rose-200/90 bg-rose-50/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/14 dark:text-rose-200',
              badge: 'bg-rose-600 text-white',
              label: '高息陷阱 · 接近司法红线',
              desc: '已逼近或超过 LPR 四倍高息警戒线！强烈建议停止新增、优先止血结清，严防以贷养贷。',
              Icon: ShieldAlert,
            };

  const TierIcon = tierStyle.Icon;

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[84dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[660px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Scale className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  消费贷 / 分期真实利率照妖镜
                </h3>
                <p className="text-[11px] text-zinc-400">
                  揭穿「日息万五 / 月费率 0.65% / 等本等息」背后的真实年化 IRR · 纯本地计算零推销
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* One-Tap Real-World Trap Presets */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-zinc-400">常见话术实测：</span>
            <button
              type="button"
              onClick={() => {
                setQuoteMode('monthly_fee_pct');
                setPrincipal('20000');
                setPeriods('12');
                setMonthlyFeePct('0.65');
              }}
              className="btn-press rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
            >
              月费率 0.65% × 12期
            </button>
            <button
              type="button"
              onClick={() => {
                setQuoteMode('daily_rate');
                setPrincipal('20000');
                setPeriods('12');
                setDailyRatePct('0.05');
              }}
              className="btn-press rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
            >
              日息万五 (0.05%/天)
            </button>
            <button
              type="button"
              onClick={() => {
                setQuoteMode('monthly_payment');
                setPrincipal('10000');
                setPeriods('12');
                setMonthlyPayment('920');
              }}
              className="btn-press rounded-lg bg-zinc-100 px-2.5 py-1 font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              借1万分12期还920
            </button>
          </div>

          <SegmentedTabs
            variant="grid"
            value={quoteMode}
            onChange={setQuoteMode}
            items={[
              { id: 'monthly_fee_pct', label: '按月费率 %' },
              { id: 'daily_rate', label: '按日息 %' },
              { id: 'monthly_payment', label: '按每期还款' },
              { id: 'apr', label: '按年化 APR' },
            ]}
          />

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-4 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900/55">
            <label className="block">
              <span className="text-[11px] text-zinc-500">借款本金 ({currencySymbol})</span>
              <MoneyMathInput
                showMathBar={false}
                value={principal}
                onValueChange={setPrincipal}
                wrapperClassName="mt-1"
                className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-zinc-500">分期期数 (月)</span>
              <input
                type="number"
                min={1}
                max={360}
                value={periods}
                onChange={(e) => setPeriods(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
            {quoteMode === 'monthly_fee_pct' && (
              <label className="block">
                <span className="text-[11px] text-zinc-500">宣传月费率 (%)</span>
                <input
                  type="number"
                  step="0.05"
                  value={monthlyFeePct}
                  onChange={(e) => setMonthlyFeePct(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
            )}
            {quoteMode === 'daily_rate' && (
              <label className="block">
                <span className="text-[11px] text-zinc-500">宣传日利率 (%)</span>
                <input
                  type="number"
                  step="0.005"
                  value={dailyRatePct}
                  onChange={(e) => setDailyRatePct(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
            )}
            {quoteMode === 'monthly_payment' && (
              <label className="block">
                <span className="text-[11px] text-zinc-500">每期真实月供 ({currencySymbol})</span>
                <MoneyMathInput
                  showMathBar={false}
                  value={monthlyPayment}
                  onValueChange={setMonthlyPayment}
                  wrapperClassName="mt-1"
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
            )}
            {quoteMode === 'apr' && (
              <label className="block">
                <span className="text-[11px] text-zinc-500">年化利率 (%)</span>
                <input
                  type="number"
                  step="0.1"
                  value={aprPct}
                  onChange={(e) => setAprPct(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
            )}
            <label className="block">
              <span className="text-[11px] text-zinc-500">你的税后月薪 (换算工时)</span>
              <MoneyMathInput
                showMathBar={false}
                placeholder={tr('选填')}
                value={monthlyIncome}
                onValueChange={setMonthlyIncome}
                wrapperClassName="mt-1"
                className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
          </div>

          {/* Truth Verdict Card */}
          <div className={`rounded-2xl border p-4 space-y-3 tabular-nums ${tierStyle.wrap}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TierIcon className="h-5 w-5 shrink-0" />
                <span className="text-sm font-bold">{tierStyle.label}</span>
              </div>
              <span className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${tierStyle.badge}`}>
                {`真实年化 IRR ${report.trueEffectiveAprPct}%`}
              </span>
            </div>

            {report.illusionMultiplier && report.illusionMultiplier > 1.15 && (
              <div className="rounded-xl bg-white/75 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-zinc-950/60 dark:text-rose-300">
                {`话术拆穿：表面看似年息 ${report.nominalHeadlineAprPct}%，但因为本金逐月归还却全程按全额收手续费，真实资金成本是表面费率的 ${report.illusionMultiplier} 倍！`}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl bg-white/75 p-2.5 dark:bg-zinc-950/55">
                <div className="text-[10px] opacity-70">每期月供</div>
                <div className="mt-0.5 text-sm font-bold">{fmtMoney(report.monthlyPayment)}</div>
              </div>
              <div className="rounded-xl bg-white/75 p-2.5 dark:bg-zinc-950/55">
                <div className="text-[10px] opacity-70">累计多交利息</div>
                <div className="mt-0.5 text-sm font-bold text-rose-600 dark:text-rose-400">
                  {fmtMoney(report.totalInterest)}
                </div>
              </div>
              <div className="rounded-xl bg-white/75 p-2.5 dark:bg-zinc-950/55">
                <div className="text-[10px] opacity-70">利息折合白干</div>
                <div className="mt-0.5 text-sm font-bold">
                  {report.extraWorkDaysForInterest !== null
                    ? `${report.extraWorkDaysForInterest} 个工作日`
                    : '—'}
                </div>
              </div>
              <div className="rounded-xl bg-white/75 p-2.5 dark:bg-zinc-950/55">
                <div className="text-[10px] opacity-70">本息合计</div>
                <div className="mt-0.5 text-sm font-bold">{fmtMoney(report.totalRepayment)}</div>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed opacity-90">{tierStyle.desc}</p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/70 px-5 py-3 text-[11px] text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/50">
          <span>预流承诺：永不做网贷与分期导流，只提供客观数学真相</span>
          <button
            type="button"
            onClick={requestClose}
            className="btn-press rounded-xl bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}
