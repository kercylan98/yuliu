import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Percent,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  D,
  addMonths,
  computeAgeAtMonthKey,
  solveWealthGoalPacing,
  type AmountStage,
  type Entry,
  type Ledger,
  type PrePeriod,
  type WealthGoalTarget,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';
import { MonthPicker } from '../common/DatePicker.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';

export type WealthGoalPacingApplyAction =
  | {
      kind: 'surplus_pct';
      targetEntryId: string | null;
      surplusPct: number;
      startMonthKey: string;
      returnRatePct: string;
      goal: WealthGoalTarget;
    }
  | {
      kind: 'staged_dca';
      targetEntryId: string | null;
      stages: AmountStage[];
      startMonthKey: string;
      returnRatePct: string;
      goal: WealthGoalTarget;
    }
  | {
      kind: 'return_rate';
      targetEntryId: string | null;
      returnRatePct: string;
      startMonthKey: string;
      goal: WealthGoalTarget;
    };

interface WealthGoalModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  readOnly?: boolean;
  onSaveGoal: (goal: WealthGoalTarget | null) => void;
  onApplyPacing?: (action: WealthGoalPacingApplyAction) => void;
  onExtendHorizon?: (months: number) => void;
  onClose: () => void;
}

export function WealthGoalModal({
  ledger,
  prePeriod,
  entries,
  readOnly = false,
  onSaveGoal,
  onApplyPacing,
  onExtendHorizon,
  onClose,
}: WealthGoalModalProps) {
  const { currencySymbol } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const firstMonthKey = prePeriod.endDate.slice(0, 7);
  const currentAge = computeAgeAtMonthKey(ledger.birthDate, firstMonthKey, ledger.startDate);
  const hasBirthDate = currentAge !== null;

  const defaultAge = currentAge !== null ? Math.min(85, Math.max(currentAge + 5, 35)) : 35;
  const defaultMonth = addMonths(firstMonthKey, Math.max(ledger.horizonMonths - 1, 59));

  const [targetAgeDraft, setTargetAgeDraft] = useState<string>(
    String(ledger.wealthGoal?.targetAge ?? defaultAge),
  );
  const [targetMonthDraft, setTargetMonthDraft] = useState<string>(
    ledger.wealthGoal?.targetMonth ?? defaultMonth,
  );
  const [targetAmountDraft, setTargetAmountDraft] = useState<string>(
    ledger.wealthGoal?.targetNetWorth ?? '600000',
  );

  const activeGoal = useMemo<WealthGoalTarget>(() => {
    const parsedAge = hasBirthDate ? Math.max((currentAge ?? 18) + 1, Math.min(95, Number(targetAgeDraft) || defaultAge)) : null;
    const cleanAmt = D(targetAmountDraft || '0').gt(0) ? D(targetAmountDraft).toFixed(0) : '500000';
    return {
      targetNetWorth: cleanAmt,
      targetAge: parsedAge,
      targetMonth: hasBirthDate ? null : targetMonthDraft || defaultMonth,
    };
  }, [hasBirthDate, currentAge, targetAgeDraft, defaultAge, targetAmountDraft, targetMonthDraft, defaultMonth]);

  const report = useMemo(
    () => solveWealthGoalPacing(ledger, prePeriod, entries, activeGoal),
    [ledger, prePeriod, entries, activeGoal],
  );

  const quickAgeOptions = useMemo(() => {
    if (currentAge === null) return [];
    const base = [30, 35, 40, 45, 50].filter((a) => a > currentAge);
    if (base.length < 3) {
      return [currentAge + 3, currentAge + 5, currentAge + 10, currentAge + 15].filter((a) => a <= 90);
    }
    return base.slice(0, 4);
  }, [currentAge]);

  const riskLabel =
    report.returnRateLever.riskTier === 'conservative'
      ? '稳健固收'
      : report.returnRateLever.riskTier === 'balanced'
        ? '股债宽基平衡'
        : report.returnRateLever.riskTier === 'growth'
          ? '进取权益 · 波动较大'
          : '高风险 · 不建议单靠收益硬赌';

  const handleSaveAndPin = () => {
    onSaveGoal(activeGoal);
    requestClose();
  };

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
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[780px] sm:rounded-2xl`}
      >
        {/* Drag Handle + Header */}
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                <Target className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  目标资产导航 · 投资节奏反推
                </h3>
                <p className="text-[11px] text-zinc-400">
                  基于真实日级账本与债务周期，在全程不断流前提下反推可达标的投资节奏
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

        {/* Body */}
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* 1. Target Picker Card */}
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/55">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {hasBirthDate ? (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-500">预期达成年龄</span>
                    <span className="text-[10px] text-zinc-400 tabular-nums">
                      {`对应 ${report.resolved.targetMonthKey}（第 ${report.resolved.targetPeriodIndex} 月）`}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="number"
                      min={(currentAge ?? 18) + 1}
                      max={95}
                      value={targetAgeDraft}
                      onChange={(e) => setTargetAgeDraft(e.target.value)}
                      className="h-9 w-24 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm font-bold tabular-nums focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <span className="text-xs text-zinc-500">岁</span>
                    <div className="flex flex-wrap gap-1">
                      {quickAgeOptions.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setTargetAgeDraft(String(a))}
                          className={`btn-press rounded-md px-2 py-1 text-[11px] font-semibold tabular-nums ${
                            Number(targetAgeDraft) === a
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                          }`}
                        >
                          {`${a}岁`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="text-[11px] font-medium text-zinc-500">
                    预期达成月份（在起算设置填生日可按岁数）
                  </span>
                  <MonthPicker
                    size="sm"
                    value={targetMonthDraft}
                    onChange={setTargetMonthDraft}
                    className="mt-1.5 w-full"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-500">预期总净资产目标</span>
                  <span className="text-[10px] text-zinc-400">现金 + 投资 − 负债</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <div className="relative min-w-[128px] flex-1">
                    <span className="pointer-events-none absolute top-1/2 left-2.5 z-10 -translate-y-1/2 text-xs text-zinc-400">
                      {currencySymbol}
                    </span>
                    <MoneyMathInput
                      showMathBar={false}
                      value={targetAmountDraft}
                      onValueChange={setTargetAmountDraft}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white pr-2.5 pl-6 text-sm font-bold tabular-nums focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </div>
                  {[
                    { v: '300000', l: '30万' },
                    { v: '500000', l: '50万' },
                    { v: '600000', l: '60万' },
                    { v: '1000000', l: '100万' },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setTargetAmountDraft(opt.v)}
                      className={`btn-press rounded-md px-2 py-1 text-[11px] font-semibold ${
                        D(targetAmountDraft || '0').eq(opt.v)
                          ? 'bg-amber-600 text-white'
                          : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                      }`}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Current Trajectory Gap Diagnosis */}
          <div
            className={`rounded-xl p-4 ring-1 tabular-nums ${
              report.onTrack
                ? 'bg-teal-50/80 ring-teal-200/80 dark:bg-teal-500/12 dark:ring-teal-500/30'
                : 'bg-amber-50/75 ring-amber-200/80 dark:bg-amber-500/10 dark:ring-amber-500/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {report.onTrack ? (
                  <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                ) : (
                  <Compass className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                )}
                <span>
                  {report.onTrack
                    ? `按当前账本节奏，${report.resolved.targetAge ? `${report.resolved.targetAge}岁` : report.resolved.targetMonthKey} 可顺利达标`
                    : `当前节奏距目标尚有缺口 ${fmtMoney(report.gapAmount)}`}
                </span>
              </div>
              {!report.resolved.withinCurrentHorizon && onExtendHorizon && !readOnly && (
                <button
                  type="button"
                  onClick={() => onExtendHorizon(report.resolved.targetPeriodIndex)}
                  className="btn-press rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  {`延展推演至 ${report.resolved.targetMonthKey}`}
                </button>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <div className="rounded-lg bg-white/85 p-2.5 dark:bg-zinc-950/60">
                <div className="text-[10px] text-zinc-400">目标总资产</div>
                <div className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {fmtCompactMoney(report.resolved.targetNetWorth)}
                </div>
              </div>
              <div className="rounded-lg bg-white/85 p-2.5 dark:bg-zinc-950/60">
                <div className="text-[10px] text-zinc-400">当前轨迹预计</div>
                <div className="mt-0.5 text-sm font-bold text-teal-700 dark:text-teal-400">
                  {fmtCompactMoney(report.projectedNetWorth)}
                </div>
                <div className="text-[10px] text-zinc-400">
                  {`含投资 ${fmtCompactMoney(report.projectedInvestments)}`}
                </div>
              </div>
              <div className="rounded-lg bg-white/85 p-2.5 dark:bg-zinc-950/60">
                <div className="text-[10px] text-zinc-400">自然达标时点</div>
                <div className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {report.naturalReachMonthKey
                    ? report.naturalReachAge !== null
                      ? `${report.naturalReachAge}岁`
                      : report.naturalReachMonthKey
                    : '超出推演'}
                </div>
                <div className="text-[10px] text-zinc-400">
                  {report.naturalReachMonthKey ?? '需调节奏'}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Four Debt-Aware, Cashflow-Safe Pacing Levers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Lever 2: Debt-Aware Staged DCA (Featured Recommended!) */}
            <div className="flex flex-col justify-between rounded-xl border border-violet-200/80 bg-violet-50/40 p-3.5 space-y-2.5 dark:border-violet-500/30 dark:bg-violet-500/8">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-violet-900 dark:text-violet-200">
                    <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                    <span>方案 A · 债务感知阶梯定投</span>
                  </span>
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                    {report.stagedDcaLever.safeCashflow ? '全程不断流' : '需补缓冲'}
                  </span>
                </div>
                <div className="space-y-1 text-[11px] tabular-nums">
                  {report.stagedDcaLever.phases.map((ph, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1.5 dark:bg-zinc-900/70"
                    >
                      <span className="text-zinc-600 dark:text-zinc-300">
                        {`${ph.label} (${ph.fromMonthKey}${ph.toMonthKey ? `–${ph.toMonthKey}` : ' 起'})`}
                      </span>
                      <span className="font-bold text-violet-700 dark:text-violet-300">
                        {`${fmtMoney(ph.monthlyAmount)}/月`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                  {`预计届时净资产 ${fmtCompactMoney(report.stagedDcaLever.resultingNetWorth)}${
                    report.stagedDcaLever.solvesGoal ? ' · 顺利达标' : ' · 已达安全定投上限'
                  }`}
                </div>
              </div>
              {!readOnly && onApplyPacing && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyPacing({
                      kind: 'staged_dca',
                      targetEntryId: report.primaryInvestmentEntryId,
                      stages: report.stagedDcaLever.stages,
                      startMonthKey: firstMonthKey,
                      returnRatePct: report.currentReturnRatePct,
                      goal: activeGoal,
                    });
                    requestClose();
                  }}
                  className="btn-press w-full rounded-lg bg-violet-600 py-2 text-[11px] font-semibold text-white hover:bg-violet-700"
                >
                  一键应用到「投资规划」
                </button>
              )}
            </div>

            {/* Lever 1: Surplus Percentage Pacing */}
            <div className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-white p-3.5 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                    <Percent className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>方案 B · 结余比例动态定投</span>
                  </span>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                    随月结余自动伸缩
                  </span>
                </div>
                <div className="rounded-lg bg-zinc-50 px-3 py-2 text-[11px] tabular-nums dark:bg-zinc-950/60">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">建议月末结余投入比例</span>
                    <span className="text-base font-bold text-teal-700 dark:text-teal-400">
                      {`${report.surplusLever.recommendedSurplusPct}%`}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    {`${report.surplusLever.startMonthKey} 起按月余自动投 · 届时预计 ${fmtCompactMoney(report.surplusLever.resultingNetWorth)}`}
                  </div>
                </div>
              </div>
              {!readOnly && onApplyPacing && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyPacing({
                      kind: 'surplus_pct',
                      targetEntryId: report.primaryInvestmentEntryId,
                      surplusPct: report.surplusLever.recommendedSurplusPct,
                      startMonthKey: report.surplusLever.startMonthKey,
                      returnRatePct: report.currentReturnRatePct,
                      goal: activeGoal,
                    });
                    requestClose();
                  }}
                  className="btn-press w-full rounded-lg bg-zinc-900 py-2 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  {`设为结余 ${report.surplusLever.recommendedSurplusPct}% 定投`}
                </button>
              )}
            </div>

            {/* Lever 3: Required Annual Return Rate + Risk & Win Odds */}
            <div className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-white p-3.5 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                    <TrendingUp className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    <span>方案 C · 调整投资组合年化</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      report.returnRateLever.riskTier === 'aggressive'
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        : report.returnRateLever.riskTier === 'growth'
                          ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                          : 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                    }`}
                  >
                    {riskLabel}
                  </span>
                </div>
                <div className="rounded-lg bg-zinc-50 px-3 py-2 text-[11px] tabular-nums dark:bg-zinc-950/60">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">当前投入下所需年化</span>
                    <span className="text-base font-bold text-sky-700 dark:text-sky-300">
                      {report.returnRateLever.requiredAnnualReturnPct !== null
                        ? `${report.returnRateLever.requiredAnnualReturnPct}%`
                        : '> 20%'}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    {report.returnRateLever.winRatePct !== null
                      ? `当前基准 ${report.returnRateLever.currentAnnualReturnPct}% · 200 次市场波动达成胜率约 ${report.returnRateLever.winRatePct}%`
                      : `当前基准 ${report.returnRateLever.currentAnnualReturnPct}% · 单靠收益率难度过高，建议结合加仓或涨薪`}
                  </div>
                </div>
              </div>
              {!readOnly &&
                onApplyPacing &&
                report.returnRateLever.requiredAnnualReturnPct !== null &&
                Number(report.returnRateLever.requiredAnnualReturnPct) <= 12 && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPacing({
                        kind: 'return_rate',
                        targetEntryId: report.primaryInvestmentEntryId,
                        returnRatePct: report.returnRateLever.requiredAnnualReturnPct!,
                        startMonthKey: report.surplusLever.startMonthKey,
                        goal: activeGoal,
                      });
                      requestClose();
                    }}
                    className="btn-press w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    {`采用 ${report.returnRateLever.requiredAnnualReturnPct}% 预期年化`}
                  </button>
                )}
            </div>

            {/* Lever 4: Income Growth / Savings Boost Reference */}
            <div className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-white p-3.5 space-y-2 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    方案 D · 稳健收益 + 增收/节流
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    {`维持 ${report.currentReturnRatePct}% 稳健`}
                  </span>
                </div>
                <div className="rounded-lg bg-zinc-50 px-3 py-2 text-[11px] tabular-nums dark:bg-zinc-950/60">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">每月需多留出结余</span>
                    <span className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                      {D(report.savingsBoostLever.extraMonthlyNeeded).gt(0)
                        ? `+${fmtMoney(report.savingsBoostLever.extraMonthlyNeeded)}/月`
                        : fmtMoney(0)}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    {report.savingsBoostLever.requiredAnnualRaisePct
                      ? `等效每年涨薪 +${report.savingsBoostLever.requiredAnnualRaisePct}%，或通过控支/副业补齐缺口`
                      : report.onTrack
                        ? '当前收支结余已足够支撑该目标'
                        : '建议组合提升收入与适当延长目标年限'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/70 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          {ledger.wealthGoal && !readOnly ? (
            <button
              type="button"
              onClick={() => {
                onSaveGoal(null);
                requestClose();
              }}
              className="btn-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>清除目标靶点</span>
            </button>
          ) : (
            <span className="text-[11px] text-zinc-400">
              钉上目标后，全貌主图会实时显示金色靶点与达成进度
            </span>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={requestClose}
              className="btn-press rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            >
              关闭
            </button>
            {!readOnly && (
              <button
                type="button"
                onClick={handleSaveAndPin}
                className="btn-press rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                钉在全貌主图上
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
