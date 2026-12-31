import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Percent,
  Plus,
  Rocket,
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
  evaluateChainedLifeGoals,
  solveWealthGoalPacing,
  type AmountStage,
  type Entry,
  type Ledger,
  type LifeMilestoneGoal,
  type PrePeriod,
  type WealthGoalTarget,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { getLedgerFingerprint, useDeferredCompute } from '../../lib/perfCache.js';
import { usePreferences } from '../../lib/preferences.js';
import { MonthPicker } from '../common/DatePicker.js';
import { ModalComputeSkeleton } from '../common/ModalLoadingState.js';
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
    }
  | {
      kind: 'combo_salary_step';
      targetEntryId: string | null;
      salaryEntryId: string;
      salaryFromMonth: number;
      requiredMonthlySalary: string;
      surplusPct: number;
      returnRatePct: string;
      startMonthKey: string;
      goal: WealthGoalTarget;
    }
  | {
      kind: 'combo_annual_raise';
      targetEntryId: string | null;
      salaryEntryId: string;
      salaryFromMonth: number;
      annualRaisePct: string;
      surplusPct: number;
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
  onSaveLifeGoals?: (goals: LifeMilestoneGoal[]) => void;
  onApplyPacing?: (action: WealthGoalPacingApplyAction) => void;
  onExtendHorizon?: (months: number) => void;
  onSwitchToRetirement?: () => void;
  onClose: () => void;
}

export function WealthGoalModal({
  ledger,
  prePeriod,
  entries,
  readOnly = false,
  onSaveGoal,
  onSaveLifeGoals,
  onApplyPacing,
  onExtendHorizon,
  onSwitchToRetirement,
  onClose,
}: WealthGoalModalProps) {
  const { currencySymbol, tr } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const [subMode, setSubMode] = useState<'single' | 'chained'>('single');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalKind, setNewGoalKind] = useState<LifeMilestoneGoal['kind']>('cash_spend');
  const [newGoalAmt, setNewGoalAmt] = useState('150000');
  const [newGoalAge, setNewGoalAge] = useState('32');
  const [newGoalMonth, setNewGoalMonth] = useState('');
  const [newGoalDeduct, setNewGoalDeduct] = useState(true);

  const lifeGoals = ledger.lifeGoals ?? [];
  const ledgerFp = useMemo(
    () => getLedgerFingerprint(ledger, prePeriod, entries),
    [ledger, prePeriod, entries],
  );
  const chainedKey =
    subMode === 'chained' && lifeGoals.length > 0 ? `chained_goals:${ledgerFp}` : null;
  const { data: chainedData } = useDeferredCompute(chainedKey, () =>
    evaluateChainedLifeGoals(ledger, prePeriod, entries),
  );
  const chainedReport = chainedData ?? { goals: [] };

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

  const wealthKey =
    subMode === 'single'
      ? `wealth_goal:${ledgerFp}:${activeGoal.targetNetWorth}:${activeGoal.targetAge ?? ''}:${activeGoal.targetMonth ?? ''}`
      : null;

  const { data: report } = useDeferredCompute(wealthKey, () =>
    solveWealthGoalPacing(ledger, prePeriod, entries, activeGoal),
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
    report?.returnRateLever.riskTier === 'conservative'
      ? '稳健固收'
      : report?.returnRateLever.riskTier === 'balanced'
        ? '股债宽基平衡'
        : report?.returnRateLever.riskTier === 'growth'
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
          {onSwitchToRetirement && (
            <div className="grid grid-cols-2 gap-1 border-b border-zinc-100 bg-zinc-50/75 px-4 py-1.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900">
                <Target className="h-3.5 w-3.5" />
                <span className="truncate">阶段目标反推</span>
              </div>
              <button
                type="button"
                onClick={onSwitchToRetirement}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-white/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
              >
                <TrendingUp className="h-3.5 w-3.5 text-sky-500" />
                <span className="truncate">早退与养老金</span>
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Sub-mode Toggle: Single Goal Breakthrough Solver vs Chained Multi-Milestone Domino Timeline */}
          {onSaveLifeGoals && (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setSubMode('single')}
                className={`btn-press rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subMode === 'single'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                }`}
              >
                单目标破局反推
              </button>
              <button
                type="button"
                onClick={() => setSubMode('chained')}
                className={`btn-press inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subMode === 'chained'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                }`}
              >
                <Flag className="h-3.5 w-3.5 text-amber-500" />
                <span>{lifeGoals.length > 0 ? `串联多目标 (${lifeGoals.length})` : '串联多目标时间线'}</span>
              </button>
            </div>
          )}

          {subMode === 'chained' && onSaveLifeGoals ? (
            <div className="animate-field-swap space-y-4">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 text-[11px] leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                把人生连续阶段的大目标（如「30岁 留15万买车/结婚（扣现金）→ 34岁 攒60万首付 → 45岁 200万自由垫」）串在一条时间线上：前序专项支出扣除现金流后，系统自动测算对后续每一个目标的多米诺推迟效应。
              </div>

              {/* Evaluated Chained Timeline Cards */}
              {chainedReport.goals.length > 0 && (
                <div className="space-y-2.5 tabular-nums">
                  {chainedReport.goals.map((item, idx) => (
                    <div
                      key={item.goal.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 ${
                        item.triggersCashGap
                          ? 'border-rose-200/90 bg-rose-50/55 dark:border-rose-500/35 dark:bg-rose-500/10'
                          : item.achievedOnTime
                            ? 'border-teal-200/80 bg-teal-50/45 dark:border-teal-500/30 dark:bg-teal-500/10'
                            : 'border-amber-200/80 bg-amber-50/45 dark:border-amber-500/30 dark:bg-amber-500/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                            {item.goal.name}
                          </span>
                          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-900/70 dark:text-zinc-300">
                            {item.targetAge ? `${item.targetAge}岁 (${item.targetMonthKey})` : item.targetMonthKey}
                          </span>
                          <span className="rounded-full bg-zinc-900/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                            {item.goal.kind === 'cash_spend'
                              ? item.goal.deductFromCashflow
                                ? '专项扣现金'
                                : '现金检验'
                              : '总净资产'}
                          </span>
                        </div>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => onSaveLifeGoals(lifeGoals.filter((g) => g.id !== item.goal.id))}
                            className="rounded-lg p-1 text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                        <span>
                          目标 <strong className="text-zinc-900 dark:text-zinc-100">{fmtCompactMoney(item.goal.targetAmount)}</strong>
                        </span>
                        <span>
                          届时预计 <strong className="text-zinc-900 dark:text-zinc-100">{fmtCompactMoney(item.projectedAtTarget)}</strong>
                        </span>
                        {item.achievedOnTime ? (
                          <span className="font-semibold text-teal-700 dark:text-teal-300">按期可达成</span>
                        ) : (
                          <span className="font-semibold text-amber-800 dark:text-amber-300">
                            {`缺口 ${fmtCompactMoney(item.shortfall)}${
                              item.naturalReachMonthKey
                                ? ` · 自然达成 ${item.naturalReachAge ? `${item.naturalReachAge}岁 (${item.naturalReachMonthKey})` : item.naturalReachMonthKey}`
                                : ''
                            }`}
                          </span>
                        )}
                      </div>

                      {(item.dominoDelayMonths > 0 || item.triggersCashGap) && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                          {item.dominoDelayMonths > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/90 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                              <Clock className="h-3 w-3" />
                              <span>{`前序目标支出致推迟 ${item.dominoDelayMonths} 个月`}</span>
                            </span>
                          )}
                          {item.triggersCashGap && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-100/90 px-2 py-0.5 font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                              <AlertTriangle className="h-3 w-3" />
                              <span>此笔扣款当月将触发活期断流</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Add New Chained Milestone Goal Form */}
              {!readOnly && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newGoalName.trim() || !D(newGoalAmt || '0').gt(0)) return;
                    const created: LifeMilestoneGoal = {
                      id: `lg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                      name: newGoalName.trim(),
                      kind: newGoalKind,
                      targetAmount: D(newGoalAmt).toFixed(0),
                      targetAge: hasBirthDate ? Math.max((currentAge ?? 18) + 1, Number(newGoalAge) || 35) : null,
                      targetMonth: hasBirthDate ? null : (newGoalMonth || defaultMonth),
                      enabled: true,
                      deductFromCashflow: newGoalKind === 'cash_spend' ? newGoalDeduct : false,
                      color: newGoalKind === 'cash_spend' ? 'sky' : 'amber',
                    };
                    onSaveLifeGoals([...lifeGoals, created]);
                    setNewGoalName('');
                  }}
                  className="rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3.5 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-900/55"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-zinc-400">快速添加阶段目标：</span>
                    {[
                      { n: '买车/结婚基金', k: 'cash_spend' as const, a: '150000', age: String((currentAge ?? 28) + 3) },
                      { n: '买房首付目标', k: 'cash_spend' as const, a: '500000', age: String((currentAge ?? 28) + 6) },
                      { n: '百万净资产里程碑', k: 'net_worth' as const, a: '1000000', age: String((currentAge ?? 28) + 10) },
                    ].map((pr) => (
                      <button
                        key={pr.n}
                        type="button"
                        onClick={() => {
                          setNewGoalName(tr(pr.n));
                          setNewGoalKind(pr.k);
                          setNewGoalAmt(pr.a);
                          setNewGoalAge(pr.age);
                          setNewGoalDeduct(pr.k === 'cash_spend');
                        }}
                        className="btn-press rounded-md bg-white px-2 py-0.5 font-medium text-zinc-600 ring-1 ring-zinc-200 hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-300 dark:ring-zinc-700"
                      >
                        {`+ ${tr(pr.n)}`}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder={tr('目标名称，如：买房首付')}
                      value={newGoalName}
                      onChange={(e) => setNewGoalName(e.target.value)}
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <MoneyMathInput
                      showMathBar={false}
                      placeholder={tr('目标金额 (¥)')}
                      value={newGoalAmt}
                      onValueChange={setNewGoalAmt}
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    {hasBirthDate ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={(currentAge ?? 18) + 1}
                          max={95}
                          value={newGoalAge}
                          onChange={(e) => setNewGoalAge(e.target.value)}
                          className="h-8 w-20 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <span className="text-zinc-500">岁达成</span>
                      </div>
                    ) : (
                      <MonthPicker
                        size="sm"
                        value={newGoalMonth || defaultMonth}
                        onChange={setNewGoalMonth}
                        className="w-full"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px]">
                        <input
                          type="radio"
                          checked={newGoalKind === 'cash_spend'}
                          onChange={() => setNewGoalKind('cash_spend')}
                          className="accent-sky-600"
                        />
                        <span>专项现金支出</span>
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px]">
                        <input
                          type="radio"
                          checked={newGoalKind === 'net_worth'}
                          onChange={() => setNewGoalKind('net_worth')}
                          className="accent-amber-600"
                        />
                        <span>总净资产里程碑</span>
                      </label>
                      {newGoalKind === 'cash_spend' && (
                        <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-sky-700 dark:text-sky-300">
                          <input
                            type="checkbox"
                            checked={newGoalDeduct}
                            onChange={(e) => setNewGoalDeduct(e.target.checked)}
                            className="accent-sky-600"
                          />
                          <span>实扣现金流（测多米诺推迟）</span>
                        </label>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn-press inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>加入时间线</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : !report ? (
            <ModalComputeSkeleton label="正在反推最优投资节奏与涨薪组合路径..." />
          ) : (
            <>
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

            {/* Strategic CFO Bottleneck Diagnosis */}
            <div className="mt-3 rounded-lg bg-white/85 px-3 py-2 text-[11px] dark:bg-zinc-950/60">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    report.bottleneck.kind === 'on_track'
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                      : report.bottleneck.kind === 'income_ceiling'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'
                  }`}
                >
                  {`核心瓶颈：${report.bottleneck.badge}`}
                </span>
                <span className="leading-relaxed text-zinc-700 dark:text-zinc-200">
                  {report.bottleneck.summary}
                </span>
              </div>

              {/* Exact Math-Ceiling Breakdown Equation */}
              <div className="mt-2 border-t border-zinc-100 pt-2 dark:border-zinc-800/80">
                <div className="mb-1.5 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>{`未来 ${report.ceilingBreakdown.horizonMonthsToTarget} 个月本金天花板透视（不计涨薪与收益）`}</span>
                  <span>{`清债后储蓄率 ~${report.ceilingBreakdown.postDebtSavingsRatePct}%`}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] sm:grid-cols-5">
                  <div className="rounded-md bg-zinc-50 px-2 py-1 dark:bg-zinc-900/70">
                    <div className="text-[9px] text-zinc-400">总到手入账</div>
                    <div className="font-bold text-teal-700 dark:text-teal-400">
                      {fmtCompactMoney(report.ceilingBreakdown.totalOwnInflow)}
                    </div>
                  </div>
                  <div className="rounded-md bg-zinc-50 px-2 py-1 dark:bg-zinc-900/70">
                    <div className="text-[9px] text-zinc-400">− 清完负债</div>
                    <div className="font-semibold text-rose-600 dark:text-rose-400">
                      {`-${fmtCompactMoney(report.ceilingBreakdown.totalDebtRepayment)}`}
                    </div>
                  </div>
                  <div className="rounded-md bg-zinc-50 px-2 py-1 dark:bg-zinc-900/70">
                    <div className="text-[9px] text-zinc-400">− 房租生活</div>
                    <div className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {`-${fmtCompactMoney(report.ceilingBreakdown.totalCoreLiving)}`}
                    </div>
                  </div>
                  <div className="rounded-md bg-zinc-50 px-2 py-1 dark:bg-zinc-900/70">
                    <div className="text-[9px] text-zinc-400">− 礼节/特殊</div>
                    <div className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {`-${fmtCompactMoney(report.ceilingBreakdown.totalSpecialOutflows)}`}
                    </div>
                  </div>
                  <div className="col-span-2 rounded-md bg-amber-50/90 px-2 py-1 ring-1 ring-amber-200/70 sm:col-span-1 dark:bg-amber-500/15 dark:ring-amber-500/30">
                    <div className="text-[9px] text-amber-800 dark:text-amber-300">= 纯本金上限</div>
                    <div className="font-bold text-amber-900 dark:text-amber-200">
                      {fmtCompactMoney(report.ceilingBreakdown.purePrincipalCeiling)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2.5 Verified Multi-Lever Breakthrough Combo Paths (Prominent when single-lever DCA hits ceiling!) */}
          {!report.onTrack &&
            (report.comboRecipes.jobHopCombo ||
              report.comboRecipes.annualRaiseCombo ||
              report.comboRecipes.timeHorizonCombo) && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    <Rocket className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>实战破局组合路径（经全账本实算可真正达标）</span>
                  </div>
                  <span className="text-[10px] text-zinc-400">一键写入后均支持撤销</span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {/* Combo 1: Job-hop / Promotion step raise + balanced DCA */}
                  {report.comboRecipes.jobHopCombo && (
                    <div className="flex flex-col justify-between rounded-xl border border-teal-200/85 bg-teal-50/45 p-3 space-y-2.5 dark:border-teal-500/30 dark:bg-teal-500/10">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-900 dark:text-teal-200">
                            <Briefcase className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                            <span>组合 1 · 跳槽/晋升 + 均衡定投</span>
                          </span>
                        </div>
                        <div className="rounded-lg bg-white/85 px-2.5 py-2 text-[11px] tabular-nums space-y-1 dark:bg-zinc-950/60">
                          <div className="font-bold text-zinc-900 dark:text-zinc-100">
                            {`${report.comboRecipes.jobHopCombo.shiftStartMonthKey} 起月薪 → ${fmtMoney(report.comboRecipes.jobHopCombo.requiredMonthlySalary)}`}
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                            {`涨薪 +${report.comboRecipes.jobHopCombo.raisePct}% · 结余 ${report.comboRecipes.jobHopCombo.surplusPct}% 投 ${report.comboRecipes.jobHopCombo.returnRatePct}% 均衡`}
                          </div>
                          <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                            {`届时预计 ${fmtCompactMoney(report.comboRecipes.jobHopCombo.resultingNetWorth)}${
                              report.comboRecipes.jobHopCombo.achievable ? ' · 可达标' : ''
                            }`}
                          </div>
                        </div>
                      </div>
                      {!readOnly && onApplyPacing && (
                        <button
                          type="button"
                          onClick={() => {
                            const c = report.comboRecipes.jobHopCombo!;
                            onApplyPacing({
                              kind: 'combo_salary_step',
                              targetEntryId: report.primaryInvestmentEntryId,
                              salaryEntryId: c.primarySalaryEntryId,
                              salaryFromMonth: c.shiftFromMonth,
                              requiredMonthlySalary: c.requiredMonthlySalary,
                              surplusPct: c.surplusPct,
                              returnRatePct: c.returnRatePct,
                              startMonthKey: c.shiftStartMonthKey,
                              goal: activeGoal,
                            });
                            requestClose();
                          }}
                          className="btn-press w-full rounded-lg bg-teal-600 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                        >
                          一键写入试算
                        </button>
                      )}
                    </div>
                  )}

                  {/* Combo 2: Sustained annual raise + steady DCA */}
                  {report.comboRecipes.annualRaiseCombo && (
                    <div className="flex flex-col justify-between rounded-xl border border-sky-200/85 bg-sky-50/45 p-3 space-y-2.5 dark:border-sky-500/30 dark:bg-sky-500/10">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-900 dark:text-sky-200">
                          <TrendingUp className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                          <span>组合 2 · 年度涨薪 + 稳健复利</span>
                        </span>
                        <div className="rounded-lg bg-white/85 px-2.5 py-2 text-[11px] tabular-nums space-y-1 dark:bg-zinc-950/60">
                          <div className="font-bold text-zinc-900 dark:text-zinc-100">
                            {`${report.comboRecipes.annualRaiseCombo.shiftStartMonthKey} 起每年涨薪 +${report.comboRecipes.annualRaiseCombo.requiredAnnualRaisePct}%`}
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                            {`或副业 +${fmtMoney(report.comboRecipes.annualRaiseCombo.extraMonthlySideIncome)}/月 · 维持 ${report.comboRecipes.annualRaiseCombo.returnRatePct}% 稳健`}
                          </div>
                          <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                            {`届时预计 ${fmtCompactMoney(report.comboRecipes.annualRaiseCombo.resultingNetWorth)}${
                              report.comboRecipes.annualRaiseCombo.achievable ? ' · 可达标' : ''
                            }`}
                          </div>
                        </div>
                      </div>
                      {!readOnly && onApplyPacing && (
                        <button
                          type="button"
                          onClick={() => {
                            const c = report.comboRecipes.annualRaiseCombo!;
                            onApplyPacing({
                              kind: 'combo_annual_raise',
                              targetEntryId: report.primaryInvestmentEntryId,
                              salaryEntryId: c.primarySalaryEntryId,
                              salaryFromMonth: c.shiftFromMonth,
                              annualRaisePct: c.requiredAnnualRaisePct,
                              surplusPct: c.surplusPct,
                              returnRatePct: c.returnRatePct,
                              startMonthKey: c.shiftStartMonthKey,
                              goal: activeGoal,
                            });
                            requestClose();
                          }}
                          className="btn-press w-full rounded-lg bg-sky-600 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-700"
                        >
                          一键写入年度涨薪
                        </button>
                      )}
                    </div>
                  )}

                  {/* Combo 3: Trade a little time instead of over-stretching */}
                  {report.comboRecipes.timeHorizonCombo && (() => {
                    const tc = report.comboRecipes.timeHorizonCombo!;
                    const yrs = Math.floor(tc.delayMonths / 12);
                    const mos = tc.delayMonths % 12;
                    const delayText =
                      yrs > 0 && mos > 0
                        ? `${yrs}年${mos}个月`
                        : yrs > 0
                          ? `${yrs}年`
                          : `${mos}个月`;
                    return (
                      <div className="flex flex-col justify-between rounded-xl border border-amber-200/85 bg-amber-50/45 p-3 space-y-2.5 dark:border-amber-500/30 dark:bg-amber-500/10">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                            <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                            <span>组合 3 · 不强卷，用时间换空间</span>
                          </span>
                          <div className="rounded-lg bg-white/85 px-2.5 py-2 text-[11px] tabular-nums space-y-1 dark:bg-zinc-950/60">
                            <div className="font-bold text-zinc-900 dark:text-zinc-100">
                              {tc.naturalReachAge !== null
                                ? `${tc.naturalReachAge}岁 (${tc.naturalReachMonthKey}) 自然达标`
                                : `${tc.naturalReachMonthKey} 自然达标`}
                            </div>
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              {`不涨薪维持现状 · 仅比原目标晚 ${delayText}`}
                            </div>
                            <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                              零压力稳步跨线
                            </div>
                          </div>
                        </div>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextGoal: WealthGoalTarget = {
                                targetNetWorth: activeGoal.targetNetWorth,
                                targetAge: tc.naturalReachAge,
                                targetMonth: tc.naturalReachAge !== null ? null : tc.naturalReachMonthKey,
                              };
                              onSaveGoal(nextGoal);
                              requestClose();
                            }}
                            className="btn-press w-full rounded-lg bg-zinc-900 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                          >
                            {tc.naturalReachAge !== null
                              ? `目标改钉为 ${tc.naturalReachAge}岁`
                              : `目标改钉为 ${tc.naturalReachMonthKey}`}
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

          {/* 3. Four Debt-Aware, Cashflow-Safe Single-Lever Pacing Cards */}
          <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            单项投资与收支杠杆参考
          </div>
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
            </>
          )}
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
