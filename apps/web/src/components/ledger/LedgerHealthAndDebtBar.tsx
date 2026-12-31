import { memo, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Flame,
  Scale,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  D,
  analyzeDebtPayoffRoadmap,
  auditLedgerHealth,
  type CalculationResult,
  type Entry,
  type Ledger,
  type LedgerHealthIssue,
  type PrePeriod,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { getLedgerFingerprint, getOrComputeCached } from '../../lib/perfCache.js';

interface LedgerHealthAndDebtBarProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  calc: CalculationResult;
  disabled?: boolean;
  compact?: boolean;
  onMergeCashIncome?: (entryId: string, amount: string) => void;
  onSetSurvivalReserve?: (amount: string) => void;
  onFillPrePeriodSpend?: (amount: string) => void;
  onApplyDebtPayoff?: (entryId: string, targetMonthKey: string) => void;
  onOpenBaseline?: () => void;
  onSelectEntry?: (entryId: string) => void;
  onOpenLoanTruthMirror?: () => void;
}

export const LedgerHealthAndDebtBar = memo(function LedgerHealthAndDebtBar({
  ledger,
  prePeriod,
  entries,
  calc,
  disabled = false,
  compact = false,
  onMergeCashIncome,
  onSetSurvivalReserve,
  onFillPrePeriodSpend,
  onApplyDebtPayoff,
  onOpenBaseline,
  onSelectEntry,
  onOpenLoanTruthMirror,
}: LedgerHealthAndDebtBarProps) {
  const [expanded, setExpanded] = useState(false);

  const cacheBaseKey = useMemo(
    () => `${getLedgerFingerprint(ledger, prePeriod, entries)}:${calc.paramsHash}`,
    [ledger, prePeriod, entries, calc.paramsHash],
  );

  const debtRoadmap = useMemo(
    () =>
      getOrComputeCached(`debt_road:${cacheBaseKey}`, () =>
        analyzeDebtPayoffRoadmap(ledger, prePeriod, entries, calc),
      ),
    [cacheBaseKey, ledger, prePeriod, entries, calc],
  );
  const health = useMemo(
    () =>
      getOrComputeCached(`health_audit:${cacheBaseKey}`, () =>
        auditLedgerHealth(ledger, prePeriod, entries, calc, debtRoadmap),
      ),
    [cacheBaseKey, ledger, prePeriod, entries, calc, debtRoadmap],
  );

  const showDebtCard =
    debtRoadmap.hasDebts && (debtRoadmap.highInterestCount > 0 || debtRoadmap.items.length >= 2);
  const hasEntries = entries.some((e) => e.isActive && e.kind !== 'reserve');
  if (!hasEntries) return null;

  const canExpand = health.issues.length > 0 || showDebtCard;

  const runHealthAction = (issue: LedgerHealthIssue) => {
    if (disabled) return;
    if (
      issue.actionKind === 'merge_cash_income' &&
      issue.actionPayload?.entryId &&
      issue.actionPayload?.amount
    ) {
      onMergeCashIncome?.(issue.actionPayload.entryId, issue.actionPayload.amount);
    } else if (issue.actionKind === 'set_survival_reserve' && issue.actionPayload?.amount) {
      onSetSurvivalReserve?.(issue.actionPayload.amount);
    } else if (issue.actionKind === 'fill_pre_period_spend' && issue.actionPayload?.amount) {
      onFillPrePeriodSpend?.(issue.actionPayload.amount);
    } else if (
      issue.actionKind === 'apply_debt_payoff' &&
      issue.actionPayload?.entryId &&
      issue.actionPayload?.targetMonthKey
    ) {
      onApplyDebtPayoff?.(issue.actionPayload.entryId, issue.actionPayload.targetMonthKey);
    } else if (issue.actionKind === 'open_baseline_settings') {
      onOpenBaseline?.();
    }
  };

  return (
    <section className="surface-card overflow-hidden rounded-2xl">
      {/* Unified 1-Row Status Bar: Ledger Health + Debt Roadmap (Zero double-card stack!) */}
      <button
        type="button"
        onClick={() => canExpand && setExpanded((v) => !v)}
        className={`flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs ${
          canExpand
            ? 'cursor-pointer hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50'
            : 'cursor-default'
        }`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {health.issues.length === 0 ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
          )}
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {health.issues.length === 0
              ? '账本健康 · 无隐患'
              : `账本自检 · ${health.issues.length} 项建议`}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
              health.issues.length === 0
                ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
            }`}
          >
            {`${health.score}分`}
          </span>

          {showDebtCard && (
            <>
              <span className="hidden h-3.5 w-px bg-zinc-200 sm:inline-block dark:bg-zinc-800" />
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                <Flame
                  className={`h-3.5 w-3.5 shrink-0 ${
                    debtRoadmap.highInterestCount > 0 ? 'text-rose-500' : 'text-amber-500'
                  }`}
                />
                <span>
                  {compact
                    ? `待还 ${fmtCompactMoney(debtRoadmap.totalRemainingDebt)}`
                    : `待还 ${fmtMoney(debtRoadmap.totalRemainingDebt)} · 月供 ${fmtMoney(debtRoadmap.totalMonthlyDebtPayment)}`}
                </span>
              </span>
              {debtRoadmap.highestAprPct && D(debtRoadmap.highestAprPct).gte(10) && (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 tabular-nums dark:bg-rose-500/15 dark:text-rose-300">
                  {`最高年化 ${debtRoadmap.highestAprPct}%`}
                </span>
              )}
              {D(debtRoadmap.totalPotentialInterestSaved).gt(0) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 tabular-nums dark:bg-teal-500/15 dark:text-teal-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>{`可省息 ${fmtMoney(debtRoadmap.totalPotentialInterestSaved)}`}</span>
                </span>
              )}
            </>
          )}
        </div>

        {canExpand && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            <span>
              {expanded
                ? '收起'
                : health.issues.length > 0 && showDebtCard
                  ? '展开体检与清偿'
                  : health.issues.length > 0
                    ? '查看并一键修复'
                    : '债务省息路线'}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
          </span>
        )}
      </button>

      {canExpand && (
        <div className="collapse-grid" data-open={expanded ? 'true' : 'false'}>
          <div className="collapse-inner">
            <div className="border-t border-zinc-100 dark:border-zinc-800/80">
              {health.issues.length > 0 && (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {health.issues.map((issue) => (
                    <div
                      key={issue.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              issue.severity === 'warning' ? 'bg-amber-500' : 'bg-sky-500'
                            }`}
                          />
                          <span>{issue.title}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                          {issue.detail}
                        </p>
                      </div>
                      {!disabled && issue.actionLabel && issue.actionKind && (
                        <button
                          type="button"
                          onClick={() => runHealthAction(issue)}
                          className="btn-press inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                        >
                          <Wrench className="h-3 w-3" />
                          <span>{issue.actionLabel}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {showDebtCard && (
                <div
                  className={
                    health.issues.length > 0
                      ? 'border-t border-zinc-100 dark:border-zinc-800/80'
                      : ''
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-50/70 px-4 py-1.5 text-[11px] font-semibold text-zinc-500 dark:bg-zinc-900/50 dark:text-zinc-400">
                    <span>债务清偿优先级路线图</span>
                    <div className="flex items-center gap-2.5">
                      <span className="font-normal tabular-nums">
                        {`月供合计 ${fmtMoney(debtRoadmap.totalMonthlyDebtPayment)}`}
                      </span>
                      {onOpenLoanTruthMirror && (
                        <button
                          type="button"
                          onClick={onOpenLoanTruthMirror}
                          className="btn-press inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                        >
                          <Scale className="h-3 w-3" />
                          <span>利率照妖镜</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {debtRoadmap.items.map((item, idx) => (
                      <div
                        key={item.entryId}
                        className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 text-xs tabular-nums"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSelectEntry?.(item.entryId)}
                              className="truncate font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                            >
                              {item.name}
                            </button>
                            {item.effectiveAprPct && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  item.isHighInterest
                                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                                    : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                                }`}
                              >
                                {`APR ${item.effectiveAprPct}%`}
                              </span>
                            )}
                            <span className="text-[11px] text-zinc-400">
                              {`${fmtMoney(item.monthlyPayment)}/月 · 剩 ${item.remainingPeriods} 期`}
                            </span>
                          </div>
                          {item.earliestSafePayoffMonth && item.earliestSafeInterestSaved && (
                            <div className="mt-1 text-[11px] text-teal-700 dark:text-teal-400">
                              {`最早安全结清：${item.earliestSafePayoffMonth}（需付 ${fmtMoney(item.earliestSafePayoffAmount)}）· 预计省息 ${fmtMoney(item.earliestSafeInterestSaved)}`}
                            </div>
                          )}
                          {item.alreadyPlannedSettlementMonth && (
                            <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-teal-700 dark:text-teal-400">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{`已计划于 ${item.alreadyPlannedSettlementMonth} 提前结清`}</span>
                            </div>
                          )}
                        </div>

                        {!disabled &&
                          item.earliestSafePayoffMonth &&
                          !item.alreadyPlannedSettlementMonth &&
                          onApplyDebtPayoff && (
                            <button
                              type="button"
                              onClick={() =>
                                onApplyDebtPayoff(item.entryId, item.earliestSafePayoffMonth!)
                              }
                              className="btn-press shrink-0 rounded-lg bg-teal-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                            >
                              {`设为 ${item.earliestSafePayoffMonth} 结清`}
                            </button>
                          )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
