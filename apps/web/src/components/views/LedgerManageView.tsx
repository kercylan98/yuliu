import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  D,
  computeAgeFromBirthDate,
  computeFinancingEffectiveAprPct,
  computeFinancingMonthlyPayment,
  computeInvestmentRates,
  containsMathOperator,
  evaluateAllPlanGroupsImpact,
  evaluateMoneyExpression,
  formatAmountStagesSummary,
  formatRateStagesSummary,
  getEffectiveRecurringAmount,
  resolveEntryBranchMode,
  resolveInvestmentCategory,
  type Entry,
  type EntryKind,
  type FinancingPayload,
  type FullRunResponse,
  type IncomePayload,
  type InvestmentPayload,
  type Ledger,
  type LiabilityPayload,
  type OneoffPayload,
  type PlanGroup,
  type PrePeriod,
  type RecurringPayload,
  type ReservePayload,
} from '@yuliu/shared';
import {
  ENTRY_KIND_META,
  INCOME_SUBKIND_LABEL,
  ONEOFF_SUBKIND_LABEL,
  RECURRING_SUBKIND_LABEL,
  fmtCompactMoney,
  fmtMoney,
  formatFluctuationSummary,
} from '../../lib/format.js';
import {
  buildSemanticLedgerGroups,
  computeLedgerMonthlyStructure,
} from '../../lib/ledgerStructure.js';
import { Money } from '../common/Money.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { AdvancedAssetsAndAccountsBar } from '../ledger/AdvancedAssetsAndAccountsBar.js';
import { LedgerHealthAndDebtBar } from '../ledger/LedgerHealthAndDebtBar.js';
import { Select } from '../common/Select.js';
import { PlanGroupsSection } from '../ledger/PlanGroupsSection.js';

const FILTER_TABS: Array<{ key: 'all' | Exclude<EntryKind, 'reserve'>; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'income', label: '收入入账' },
  { key: 'recurring', label: '日常固定' },
  { key: 'liability', label: '分期还款' },
  { key: 'oneoff', label: '单笔计划' },
  { key: 'financing', label: '借贷周转' },
  { key: 'investment', label: '定投理财' },
];

const KIND_DOT: Record<EntryKind, string> = {
  income: 'bg-teal-500 dark:bg-teal-400',
  recurring: 'bg-zinc-400 dark:bg-zinc-500',
  liability: 'bg-rose-500',
  oneoff: 'bg-amber-500',
  financing: 'bg-indigo-500 dark:bg-indigo-400',
  investment: 'bg-violet-500 dark:bg-violet-400',
  reserve: 'bg-amber-500',
};

type InlineTone = 'neutral' | 'inflow' | 'outflow' | 'amber' | 'wealth' | 'loan';

const TONE_WRAP_CLASS: Record<InlineTone, string> = {
  neutral:
    'bg-zinc-100/80 hover:bg-zinc-200/60 dark:bg-zinc-800/80 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100',
  inflow:
    'bg-teal-50/85 hover:bg-teal-100/80 dark:bg-teal-500/15 dark:hover:bg-teal-500/25 text-teal-800 dark:text-teal-300',
  outflow:
    'bg-rose-50/70 hover:bg-rose-100/70 dark:bg-rose-500/12 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300',
  amber:
    'bg-amber-50/80 hover:bg-amber-100/80 dark:bg-amber-500/12 dark:hover:bg-amber-500/20 text-amber-800 dark:text-amber-300',
  wealth:
    'bg-violet-50/80 hover:bg-violet-100/80 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 text-violet-800 dark:text-violet-300',
  loan:
    'bg-indigo-50/80 hover:bg-indigo-100/80 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-800 dark:text-indigo-300',
};

function InlineNumber({
  value,
  prefix = '¥',
  suffix = '',
  placeholder = '0',
  widthClass = 'w-24',
  tone = 'neutral',
  enableMath = true,
  disabled,
  onCommit,
}: {
  value: string | number | null | undefined;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  widthClass?: string;
  tone?: InlineTone;
  enableMath?: boolean;
  disabled?: boolean;
  onCommit: (val: string) => void;
}) {
  const strVal = value === null || value === undefined ? '' : String(value);
  const [draft, setDraft] = useState<string | null>(null);
  const activeText = draft !== null ? draft : strVal;
  const liveEval =
    enableMath && draft !== null && containsMathOperator(draft)
      ? evaluateMoneyExpression(draft, { allowNegative: false, maxDecimals: 2 })
      : null;

  const commit = () => {
    if (draft === null) return;
    const trimmed = draft.trim();
    setDraft(null);
    if (trimmed === '') {
      if (strVal !== '') onCommit('');
      return;
    }
    if (enableMath) {
      const ev =
        evaluateMoneyExpression(trimmed, { allowNegative: false, maxDecimals: 2 }) ??
        evaluateMoneyExpression(trimmed.replace(/[+\-*/＋－×÷xX(\s]+$/, ''), {
          allowNegative: false,
          maxDecimals: 2,
        });
      if (ev) {
        if (ev.formatted !== strVal) onCommit(ev.formatted);
        return;
      }
      return;
    }
    if (trimmed !== strVal) {
      onCommit(trimmed);
    }
  };

  if (disabled) {
    return (
      <span
        className={`inline-flex items-center rounded-lg px-2 py-1 text-xs font-semibold tabular-nums ${TONE_WRAP_CLASS[tone]}`}
      >
        {prefix && <span className="mr-0.5 text-[11px] font-medium opacity-75">{prefix}</span>}
        <span>{strVal || placeholder}</span>
        {suffix && <span className="ml-0.5 text-[11px] font-normal opacity-75">{suffix}</span>}
      </span>
    );
  }

  return (
    <label
      className={`inline-flex items-center rounded-lg px-2 py-1 ring-1 ring-transparent transition-all duration-150 focus-within:bg-white focus-within:ring-zinc-400/90 dark:focus-within:bg-zinc-900 dark:focus-within:ring-zinc-500 ${TONE_WRAP_CLASS[tone]}`}
      title={enableMath ? '支持直接输入四则运算，如 900+300+200 或 360/4' : undefined}
    >
      {prefix && <span className="mr-0.5 text-[11px] font-medium opacity-75">{prefix}</span>}
      <input
        type={enableMath ? 'text' : 'number'}
        inputMode="decimal"
        step="any"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        placeholder={placeholder}
        value={activeText}
        onFocus={() => setDraft(strVal)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
          else if (e.key === 'Escape') {
            setDraft(null);
            (e.currentTarget as HTMLInputElement).blur();
          }
        }}
        className={`${widthClass} bg-transparent text-right text-xs font-semibold tabular-nums focus:outline-none`}
      />
      {liveEval ? (
        <span className="ml-1 rounded bg-teal-50 px-1 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
          {`=${liveEval.formatted}`}
        </span>
      ) : (
        suffix && <span className="ml-0.5 text-[11px] opacity-75">{suffix}</span>
      )}
    </label>
  );
}

interface LedgerManageViewProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  runData: FullRunResponse;
  lastCreated?: { entryId: string; kind: EntryKind; ts: number } | null;
  disabled?: boolean;
  latestCheckInDate?: string | null;
  onOpenCheckIn?: () => void;
  onAddEntry?: (kind: EntryKind, groupId?: string | null) => void;
  onJumpToDate?: (date: string) => void;
  onUpdateLedger: (patch: Partial<Ledger>) => void;
  onUpdatePrePeriod: (patch: Partial<PrePeriod>) => void;
  onUpdateReserve: (amount: string, checkFrom?: string) => void;
  onUpdateEntry: (
    entryId: string,
    patch: Partial<Omit<Entry, 'payload'>> & { payload?: Record<string, unknown> },
    immediate?: boolean,
  ) => void;
  onSelectEntry: (entry: Entry) => void;
  onSelectPrePeriod: () => void;
  onCloneEntry: (entry: Entry) => void;
  onDeleteEntry: (entry: Entry) => void;
  onMergeCashIncome?: (entryId: string, amount: string) => void;
  onRestoreAllInactive?: (entryIds: string[]) => void;
  onOpenLoanTruthMirror?: () => void;
  onNotify?: (msg: string) => void;
}

export function LedgerManageView({
  ledger,
  prePeriod,
  entries,
  runData,
  lastCreated,
  disabled,
  latestCheckInDate,
  onOpenCheckIn,
  onAddEntry,
  onJumpToDate,
  onUpdateLedger,
  onUpdatePrePeriod,
  onUpdateReserve,
  onUpdateEntry,
  onSelectEntry,
  onSelectPrePeriod,
  onCloneEntry,
  onDeleteEntry,
  onMergeCashIncome,
  onRestoreAllInactive,
  onOpenLoanTruthMirror,
  onNotify,
}: LedgerManageViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | Exclude<EntryKind, 'reserve'>>('all');
  const [query, setQuery] = useState('');
  const [onlyProb, setOnlyProb] = useState(false);
  const [showInactive, setShowInactive] = useState(false);

  // Never hide a freshly created entry behind a stale category/search filter
  useEffect(() => {
    if (!lastCreated) return;
    if (kindFilter !== 'all' && kindFilter !== lastCreated.kind) {
      setKindFilter('all');
    }
    if (query) setQuery('');
    if (onlyProb) setOnlyProb(false);
  }, [lastCreated]);

  const { summary } = runData.run;

  // Elevate reserve out of transaction list into top account baseline bar
  const reserveEntry = entries.find((e) => e.kind === 'reserve' && e.isActive) ?? null;
  const reserveVal = reserveEntry ? (reserveEntry.payload as ReservePayload).amount ?? '0' : '0';

  const planGroups: PlanGroup[] = ledger.planGroups ?? [];
  const validGroupIds = useMemo(() => new Set(planGroups.map((g) => g.id)), [planGroups]);

  const cashflowEntries = useMemo(
    () => entries.filter((e) => e.kind !== 'reserve'),
    [entries],
  );

  // Flat base living entries (not assigned to an overlay PlanGroup)
  const baseEntries = useMemo(
    () => cashflowEntries.filter((e) => !e.groupId || !validGroupIds.has(e.groupId)),
    [cashflowEntries, validGroupIds],
  );

  const planGroupsAnalysis = useMemo(
    () => evaluateAllPlanGroupsImpact(ledger, prePeriod, entries),
    [ledger, prePeriod, entries],
  );

  const monthlyStruct = useMemo(
    () => computeLedgerMonthlyStructure(cashflowEntries),
    [cashflowEntries],
  );

  const inactiveEntries = useMemo(
    () => baseEntries.filter((e) => !e.isActive),
    [baseEntries],
  );
  const inactiveCount = inactiveEntries.length;
  const probCount = baseEntries.filter(
    (e) => e.isActive && resolveEntryBranchMode(e) !== 'certain',
  ).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return baseEntries.filter((e) => {
      if (!showInactive && !e.isActive) return false;
      if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
      if (onlyProb && resolveEntryBranchMode(e) === 'certain') return false;
      if (q) {
        const hay = `${e.name} ${e.source} ${e.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [baseEntries, kindFilter, query, onlyProb, showInactive]);

  const semanticGroups = useMemo(() => buildSemanticLedgerGroups(filtered), [filtered]);
  const visibleGroups = useMemo(
    () => semanticGroups.filter((g) => g.entries.length > 0),
    [semanticGroups],
  );

  const countByKind = useMemo(() => {
    const m: Record<string, number> = { all: 0 };
    for (const e of baseEntries) {
      if (!showInactive && !e.isActive) continue;
      m.all += 1;
      m[e.kind] = (m[e.kind] ?? 0) + 1;
    }
    return m;
  }, [baseEntries, showInactive]);

  const isBufferSafe = D(summary.globalMinAvailableBuffer).gte(0);
  const netSurplusPositive = monthlyStruct.monthlyNetSurplus.gte(0);

  return (
    <div className="space-y-4">
      {/* 1. Account Baseline Strip: Starting Cash + Pre-Period + Reserve + Reality Check-In */}
      <section className="surface-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">
                {`起算现金 (${ledger.startDate.slice(5)})`}
              </span>
              <InlineNumber
                value={ledger.startingCash}
                disabled={disabled}
                onCommit={(v) => v && onUpdateLedger({ startingCash: v })}
              />
            </div>

            <div className="hidden h-4 w-px bg-zinc-200 dark:bg-zinc-800 sm:block" />

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">过渡期花费</span>
              <InlineNumber
                value={prePeriod.actualSpent}
                disabled={disabled}
                onCommit={(v) => onUpdatePrePeriod({ actualSpent: v === '' ? null : v })}
              />
            </div>

            <div className="hidden h-4 w-px bg-zinc-200 dark:bg-zinc-800 sm:block" />

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">应急备用金</span>
              <InlineNumber
                value={reserveVal}
                disabled={disabled}
                onCommit={(v) => onUpdateReserve(v === '' ? '0' : v)}
              />
            </div>

            <div className="hidden h-4 w-px bg-zinc-200 dark:bg-zinc-800 sm:block" />

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">推演</span>
              {disabled ? (
                <span className="rounded-lg bg-zinc-100/70 px-2 py-1 text-xs font-semibold text-zinc-800 tabular-nums dark:bg-zinc-800/70 dark:text-zinc-200">
                  {ledger.horizonMonths >= 12 && ledger.horizonMonths % 12 === 0
                    ? `${ledger.horizonMonths} 月 (${ledger.horizonMonths / 12}年)`
                    : `${ledger.horizonMonths} 个月`}
                </span>
              ) : (
                <Select
                  size="sm"
                  variant="subtle"
                  className="w-[116px]"
                  value={String(ledger.horizonMonths)}
                  onChange={(v) => onUpdateLedger({ horizonMonths: Number(v) })}
                  options={[
                    ...[6, 12, 24, 36, 60, 120, 180, 240, 360, 600, 1200].map((m) => ({
                      value: String(m),
                      label: m >= 12 && m % 12 === 0 ? `${m} 月 (${m / 12}年)` : `${m} 个月`,
                    })),
                    ...([6, 12, 24, 36, 60, 120, 180, 240, 360, 600, 1200].includes(ledger.horizonMonths)
                      ? []
                      : [{ value: String(ledger.horizonMonths), label: `${ledger.horizonMonths} 个月` }]),
                  ]}
                />
              )}
            </div>

            {!disabled && (
              <div className="flex items-center gap-1.5">
                {onOpenCheckIn && (
                  <button
                    type="button"
                    onClick={onOpenCheckIn}
                    className="btn-press inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>
                      {latestCheckInDate ? `核对余额 (${latestCheckInDate.slice(5)})` : '核对今日余额'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSelectPrePeriod}
                  className="btn-press rounded-lg px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  {(() => {
                    const age = computeAgeFromBirthDate(ledger.birthDate);
                    return age !== null ? `基准设置 · ${age}岁` : '基准设置';
                  })()}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-5 border-t border-zinc-100 pt-3 text-xs xl:border-t-0 xl:pt-0 dark:border-zinc-800">
            <div>
              <span className="mr-1.5 text-zinc-400">最低可花</span>
              <Money
                value={summary.globalMinAvailableBuffer}
                className={`font-semibold ${
                  isBufferSafe
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              />
            </div>
            <div className="hidden sm:block">
              <span className="mr-1.5 text-zinc-400">期末余额</span>
              <Money
                value={summary.finalBalance}
                className="font-semibold text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Monthly Cashflow P&L Equation Strip (0.5-Second Structural Glance!) */}
      {cashflowEntries.length > 0 && (
        <section className="surface-card rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-teal-500" />
                <span>月均收入</span>
              </div>
              <div className="mt-1 text-base font-bold text-teal-700 dark:text-teal-400">
                {`+${fmtMoney(monthlyStruct.monthlyIncome.toFixed(2))}`}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                <span>月固定与还债</span>
              </div>
              <div className="mt-1 text-base font-bold text-rose-600 dark:text-rose-400">
                {`-${fmtMoney(monthlyStruct.monthlyFixedAndDebt.toFixed(2))}`}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                <span>月定投储备</span>
              </div>
              <div className="mt-1 text-base font-bold text-violet-700 dark:text-violet-400">
                {`↗${fmtMoney(monthlyStruct.monthlyInvest.toFixed(2))}`}
              </div>
            </div>

            <div className="sm:border-l sm:border-zinc-100 sm:pl-4 dark:sm:border-zinc-800">
              <div className="text-[11px] text-zinc-400">月均净留存</div>
              <div
                className={`mt-1 text-base font-extrabold ${
                  netSurplusPositive
                    ? 'text-zinc-900 dark:text-zinc-50'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {`${netSurplusPositive ? '+' : ''}${fmtMoney(monthlyStruct.monthlyNetSurplus.toFixed(2))}`}
              </div>
            </div>
          </div>

          {/* 4px Proportional Cashflow Allocation Bar */}
          {monthlyStruct.monthlyIncome.gt(0) && (
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              {monthlyStruct.fixedDebtPct > 0 && (
                <div
                  className="bg-rose-500/80 transition-all duration-300"
                  style={{ width: `${monthlyStruct.fixedDebtPct}%` }}
                />
              )}
              {monthlyStruct.investPct > 0 && (
                <div
                  className="bg-violet-500/85 transition-all duration-300"
                  style={{ width: `${monthlyStruct.investPct}%` }}
                />
              )}
              {monthlyStruct.surplusPct > 0 && (
                <div
                  className="bg-teal-500/85 transition-all duration-300"
                  style={{ width: `${monthlyStruct.surplusPct}%` }}
                />
              )}
            </div>
          )}
        </section>
      )}

      {/* 2.5 Built-In Ledger Health Self-Audit Radar + High-Interest Debt Payoff Roadmap */}
      <LedgerHealthAndDebtBar
        ledger={ledger}
        prePeriod={prePeriod}
        entries={entries}
        calc={{
          paramsHash: runData.run.paramsHash,
          columns: runData.columns,
          events: runData.events,
          monthlyViews: runData.monthlyViews,
          identityCheck: runData.run.identityCheck,
          summary: runData.run.summary,
        }}
        disabled={disabled}
        onOpenLoanTruthMirror={onOpenLoanTruthMirror}
        onMergeCashIncome={(entryId, amt) => {
          if (onMergeCashIncome) {
            onMergeCashIncome(entryId, amt);
          } else {
            onUpdateLedger({
              startingCash: D(ledger.startingCash || '0').plus(D(amt)).toFixed(2),
            });
            onUpdateEntry(entryId, { isActive: false }, true);
            onNotify?.(`已将 ${fmtMoney(amt)} 合并至起算现金，并停用原收入条目`);
          }
        }}
        onSetSurvivalReserve={(amt) => {
          onUpdateReserve(amt, ledger.startDate);
          onNotify?.(`已将应急备用金设为 ${fmtMoney(amt)}`);
        }}
        onFillPrePeriodSpend={(amt) => {
          onUpdatePrePeriod({ actualSpent: amt });
          onNotify?.(`已预留过渡期花销 ${fmtMoney(amt)}`);
        }}
        onApplyDebtPayoff={(entryId, targetMonthKey) => {
          onUpdateEntry(entryId, { payload: { plannedSettlementMonth: targetMonthKey } }, true);
          onNotify?.(`已设为 ${targetMonthKey} 提前结清`);
        }}
        onOpenBaseline={onSelectPrePeriod}
        onSelectEntry={(entryId) => {
          const found = entries.find((e) => e.id === entryId);
          if (found) onSelectEntry(found);
        }}
      />

      {/* 2.6 Cohesive 1-Row Collapsible Advanced Assets & Accounts Bar (Property / Housing Fund / Multi-Cards / Term Deposits / Partner) */}
      <AdvancedAssetsAndAccountsBar
        ledger={ledger}
        creditCardAlerts={runData.run.summary.creditCardAlerts}
        disabled={disabled}
        onUpdateLedger={onUpdateLedger}
      />

      {/* 3. Filter Bar + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          variant="filter"
          value={kindFilter}
          onChange={setKindFilter}
          items={FILTER_TABS.map((t) => ({
            id: t.key,
            label: t.label,
            count: countByKind[t.key] ?? 0,
          }))}
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="搜索收支条目..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="surface-card w-56 rounded-xl py-1.5 pr-3 pl-8 text-xs text-zinc-800 ring-1 ring-transparent focus:ring-zinc-400/75 dark:text-zinc-100 dark:focus:ring-zinc-600"
            />
          </div>

          {probCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyProb((v) => !v)}
              className={`btn-press inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                onlyProb
                  ? 'bg-teal-600 text-white'
                  : 'surface-card text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50'
              }`}
            >
              <GitBranch className="h-3 w-3" />
              <span>{`分支项 (${probCount})`}</span>
            </button>
          )}

          {inactiveCount > 0 && (
            <button
              type="button"
              onClick={() => setShowInactive((v) => !v)}
              className={`btn-press rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                showInactive
                  ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900'
                  : 'surface-card text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {`已停用 (${inactiveCount})`}
            </button>
          )}
        </div>
      </div>

      {/* 4. Semantic P&L Grouped Cards (Zero Hunting, Instant Directional Recognition!) */}
      {visibleGroups.length === 0 ? (
        <section className="surface-card rounded-2xl py-16 text-center text-xs text-zinc-400">
          {cashflowEntries.length === 0
            ? '还没有收支条目，点击顶部右上角「+ 记一笔」添加你的收入或支出'
            : '没有匹配的条目'}
        </section>
      ) : (
        <div className="space-y-4">
          {visibleGroups.map((group) => {
            const groupSubtotalText = (() => {
              if (group.key === 'income') {
                return `月均 +${fmtMoney(monthlyStruct.monthlyIncome.toFixed(2))}`;
              }
              if (group.key === 'fixed_debt') {
                const base = `月均 -${fmtMoney(monthlyStruct.monthlyFixedAndDebt.toFixed(2))}`;
                return monthlyStruct.totalRemainingDebt.gt(0)
                  ? `${base} · 待还 ${fmtCompactMoney(monthlyStruct.totalRemainingDebt.toFixed(2))}`
                  : base;
              }
              if (group.key === 'oneoff') {
                return `共 ${group.entries.length} 笔 · 合计 -${fmtMoney(monthlyStruct.oneoffTotal.toFixed(2))}`;
              }
              const base = `月投 ${fmtMoney(monthlyStruct.monthlyInvest.toFixed(2))}`;
              return monthlyStruct.totalInitialHoldings.gt(0)
                ? `${base} · 持仓 ${fmtCompactMoney(monthlyStruct.totalInitialHoldings.toFixed(2))}`
                : base;
            })();

            return (
              <section key={group.key} className="surface-card overflow-hidden rounded-2xl">
                {/* Semantic Group Header with Live Subtotal + Contextual + Add */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/65 px-4 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/50">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${group.dotClass}`} />
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {group.title}
                    </h3>
                    <span className="rounded-full bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                      {group.entries.length}
                    </span>
                    <span className={`text-[11px] font-semibold tabular-nums ${group.accentTextClass}`}>
                      {groupSubtotalText}
                    </span>
                  </div>

                  {!disabled && onAddEntry && (
                    <div className="flex items-center gap-1">
                      {group.addKinds.map((ak) => (
                        <button
                          key={ak.kind}
                          type="button"
                          onClick={() => onAddEntry(ak.kind)}
                          className="btn-press inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-500 hover:bg-white hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{ak.label.replace(/^\+\s*/, '')}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Group Entries */}
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {group.entries.map((entry) => {
                    const meta = ENTRY_KIND_META[entry.kind];
                    const bMode = resolveEntryBranchMode(entry);
                    const isChoice = bMode === 'choice';
                    const isProb = bMode === 'probability';
                    const subBadge = (() => {
                      if (entry.kind === 'income') {
                        const sub = (entry.payload as IncomePayload).subKind ?? 'salary';
                        return sub !== 'salary' ? INCOME_SUBKIND_LABEL[sub] : meta.short;
                      }
                      if (entry.kind === 'recurring') {
                        const sub = (entry.payload as RecurringPayload).subKind ?? 'other';
                        return RECURRING_SUBKIND_LABEL[sub] ?? meta.short;
                      }
                      if (entry.kind === 'oneoff') {
                        const sub = (entry.payload as OneoffPayload).subKind ?? 'other';
                        return ONEOFF_SUBKIND_LABEL[sub] ?? meta.short;
                      }
                      if (entry.kind === 'investment') {
                        const cat = resolveInvestmentCategory(
                          entry.name,
                          entry.payload as InvestmentPayload,
                        );
                        return cat === 'pension'
                          ? '养老保险'
                          : cat === 'provident_fund'
                            ? '公积金'
                            : meta.short;
                      }
                      return meta.short;
                    })();

                    const isJustCreated = lastCreated?.entryId === entry.id;

                    return (
                      <div
                        key={entry.id}
                        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs transition hover:bg-zinc-50/75 dark:hover:bg-zinc-800/35 ${
                          isJustCreated ? 'animate-recalc-flash bg-teal-50/35 dark:bg-teal-500/10' : ''
                        }`}
                      >
                        <div className={`flex min-w-[200px] flex-1 items-center gap-3 ${!entry.isActive ? 'opacity-50' : ''}`}>
                          <span className={`h-2 w-2 shrink-0 rounded-full ${KIND_DOT[entry.kind]}`} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {disabled ? (
                                <span
                                  className={`truncate font-semibold text-zinc-900 dark:text-zinc-100 ${
                                    !entry.isActive ? 'line-through' : ''
                                  }`}
                                >
                                  {entry.name}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onSelectEntry(entry)}
                                  className={`truncate font-semibold text-zinc-900 hover:underline dark:text-zinc-100 ${
                                    !entry.isActive ? 'line-through' : ''
                                  }`}
                                >
                                  {entry.name}
                                </button>
                              )}
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                                {subBadge}
                              </span>
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                              {entry.kind === 'income' && (() => {
                                const ip = entry.payload as IncomePayload;
                                const stageStr = formatAmountStagesSummary(ip.amountStages, ip.growthStages);
                                const fluctStr = formatFluctuationSummary(
                                  ip.fluctuationPct,
                                  ip.fluctuationMin,
                                  ip.fluctuationMax,
                                );
                                if (ip.frequency === 'once') return `${ip.date ?? ''} 单次入账`;
                                const freqStr =
                                  ip.frequency === 'yearly'
                                    ? `每年 ${ip.payMonth ?? 12} 月 ${ip.dayOfMonth ?? 5} 日`
                                    : ip.frequency === 'quarterly'
                                      ? `每季 ${ip.dayOfMonth ?? 5} 日`
                                      : `每月 ${ip.dayOfMonth ?? 5} 日`;
                                return `${freqStr}入账${fluctStr ? ` · ${fluctStr}` : ''}${stageStr ? ` · 阶段：${stageStr}` : ''}`;
                              })()}
                              {entry.kind === 'liability' && (() => {
                                const lp = entry.payload as LiabilityPayload;
                                const prepCount = lp.prepayments?.length ?? 0;
                                const stStr = formatAmountStagesSummary(lp.paymentStages);
                                const inst = lp.institution ? `${lp.institution} · ` : '';
                                return `${inst}${lp.startMonth} 起 · 每月 ${lp.dayOfMonth ?? 5} 日${
                                  prepCount > 0 ? ` · ${prepCount} 次提前还本` : ''
                                }${stStr ? ` · 调供：${stStr}` : ''}`;
                              })()}
                              {entry.kind === 'recurring' && (() => {
                                const rp = entry.payload as RecurringPayload;
                                const stageStr = formatAmountStagesSummary(rp.amountStages, rp.growthStages);
                                const fluctStr = formatFluctuationSummary(
                                  rp.fluctuationPct,
                                  rp.fluctuationMin,
                                  rp.fluctuationMax,
                                );
                                const freqStr =
                                  rp.frequency === 'yearly'
                                    ? `每年 ${rp.chargeMonth ?? 1} 月 ${rp.dayOfMonth ?? 5} 日`
                                    : rp.frequency === 'quarterly'
                                      ? `每季 ${rp.dayOfMonth ?? 5} 日`
                                      : `每月 ${rp.dayOfMonth ?? 5} 日`;
                                return `${freqStr}扣款${fluctStr ? ` · ${fluctStr}` : ''}${
                                  stageStr
                                    ? ` · 阶段：${stageStr}`
                                    : rp.adjustWithInflation
                                      ? ` · 通胀 +${rp.inflationRateAnnual ?? '2.5'}%/年`
                                      : ''
                                }`;
                              })()}
                              {entry.kind === 'oneoff' && (() => {
                                const op = entry.payload as OneoffPayload;
                                const msCount = op.milestones?.length ?? 0;
                                return `${msCount > 0 ? `分 ${msCount} 笔节点付款` : op.date}${
                                  op.useCreditCard
                                    ? ` · 刷卡 (${op.creditCardRepayMonth || '下月'} 还)`
                                    : ' · 现金支出'
                                }${op.priceGrowthAnnual ? ` · 调价 ${op.priceGrowthAnnual}%/年` : ''}`;
                              })()}
                              {entry.kind === 'financing' && (() => {
                                const fp = entry.payload as FinancingPayload;
                                const methodLabel =
                                  fp.repaymentMethod === 'interest_only'
                                    ? '先息后本'
                                    : fp.repaymentMethod === 'equal_principal'
                                      ? '等额本金'
                                      : '等额本息';
                                const effApr = computeFinancingEffectiveAprPct(fp);
                                const rateText = fp.monthlyPaymentOverride
                                  ? `固定月供${effApr ? ` (~${effApr}%)` : ''}`
                                  : fp.annualInterestRate !== null && fp.annualInterestRate !== undefined
                                    ? `APR ${fp.annualInterestRate}%`
                                    : effApr && D(effApr).gt(0)
                                      ? `费率折算 APR ~${effApr}%`
                                      : '0% 免息';
                                return `${fp.drawdownDate} 提款 · ${methodLabel} · ${rateText} · 每月 ${fp.paymentDayOfMonth ?? 5} 日还 ${fmtMoney(
                                  computeFinancingMonthlyPayment(fp).toFixed(2),
                                )}${fp.plannedSettlementMonth ? ` · ${fp.plannedSettlementMonth} 结清` : ''}`;
                              })()}
                              {entry.kind === 'investment' && (() => {
                                const ip = entry.payload as InvestmentPayload;
                                const contribMode = ip.contributionMode ?? 'fixed';
                                const isPct = contribMode === 'surplus_pct' || contribMode === 'excess_cash_pct';
                                const stageStr = formatRateStagesSummary(ip.returnStages);
                                const contribStr = !isPct ? formatAmountStagesSummary(ip.contributionStages) : null;
                                const rates = computeInvestmentRates(
                                  ip.returnRate,
                                  ip.returnRatePeriod ?? 'annual',
                                );
                                const freqStr =
                                  contribMode === 'surplus_pct'
                                    ? `月末按净结余 ${ip.surplusPct ?? '0'}% 投入`
                                    : contribMode === 'excess_cash_pct'
                                      ? `月末按超备用金 ${ip.surplusPct ?? '0'}% 归集`
                                      : ip.frequency === 'yearly'
                                        ? `每年 ${ip.investMonth ?? 1} 月投入`
                                        : `每月 ${ip.dayOfMonth ?? 10} 日定投`;
                                const capStr =
                                  isPct && ip.monthlyCap && D(ip.monthlyCap).gt(0)
                                    ? ` · 上限 ${fmtMoney(ip.monthlyCap)}`
                                    : '';
                                return `${freqStr}${contribStr ? ` (${contribStr})` : ''}${capStr} · ${
                                  stageStr
                                    ? `收益：${stageStr}`
                                    : `年化 ${rates.effectiveAnnualRatePct}%`
                                }${(ip.oneoffEvents?.length ?? 0) > 0 ? ` · ${ip.oneoffEvents!.length} 事件` : ''}${
                                  ip.pauseWhenBelowReserve && contribMode !== 'excess_cash_pct'
                                    ? ' · 缺口保护'
                                    : ''
                                }${
                                  ip.withdrawalMode && ip.withdrawalMode !== 'none' && ip.withdrawalStartMonth
                                    ? ` · ${ip.withdrawalStartMonth} 起提取`
                                    : ''
                                }${ip.targetAmount ? ` · 目标 ${fmtMoney(ip.targetAmount)}` : ''}`;
                              })()}
                            </div>
                          </div>
                        </div>

                        {/* Directional Color-Coded Inline Inputs */}
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.kind === 'income' && (
                            <InlineNumber
                              tone="inflow"
                              prefix="+¥"
                              value={(entry.payload as IncomePayload).amount}
                              disabled={disabled}
                              onCommit={(v) =>
                                onUpdateEntry(entry.id, { payload: { amount: v === '' ? null : v } }, true)
                              }
                            />
                          )}
                          {entry.kind === 'liability' && (
                            <>
                              <InlineNumber
                                tone="outflow"
                                prefix="-¥"
                                value={(entry.payload as LiabilityPayload).monthly}
                                disabled={disabled}
                                onCommit={(v) =>
                                  onUpdateEntry(entry.id, { payload: { monthly: v === '' ? null : v } }, true)
                                }
                              />
                              <InlineNumber
                                enableMath={false}
                                value={(entry.payload as LiabilityPayload).remainingPeriods}
                                prefix="剩"
                                suffix="期"
                                widthClass="w-10"
                                disabled={disabled}
                                onCommit={(v) =>
                                  onUpdateEntry(
                                    entry.id,
                                    { payload: { remainingPeriods: v === '' ? null : Math.max(0, Number(v)) } },
                                    true,
                                  )
                                }
                              />
                            </>
                          )}
                          {entry.kind === 'recurring' && (() => {
                            const p = entry.payload as RecurringPayload;
                            const eff = getEffectiveRecurringAmount(p);
                            return (
                              <>
                                {p.subKind === 'living' && (
                                  <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-[11px] dark:bg-zinc-800">
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        onUpdateEntry(
                                          entry.id,
                                          { payload: { tierMode: 'low', amount: p.lowTierAmount ?? '1400' } },
                                          true,
                                        )
                                      }
                                      className={`rounded-md px-2 py-0.5 font-medium transition ${
                                        p.tierMode === 'low'
                                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                                          : 'text-zinc-500'
                                      }`}
                                    >
                                      低档
                                    </button>
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() =>
                                        onUpdateEntry(
                                          entry.id,
                                          { payload: { tierMode: 'high', amount: p.highTierAmount ?? '2100' } },
                                          true,
                                        )
                                      }
                                      className={`rounded-md px-2 py-0.5 font-medium transition ${
                                        p.tierMode === 'high'
                                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                                          : 'text-zinc-500'
                                      }`}
                                    >
                                      高档
                                    </button>
                                  </div>
                                )}
                                <InlineNumber
                                  tone="outflow"
                                  prefix="-¥"
                                  value={eff.toFixed(0)}
                                  disabled={disabled}
                                  onCommit={(v) =>
                                    onUpdateEntry(
                                      entry.id,
                                      {
                                        payload: {
                                          amount: v === '' ? null : v,
                                          ...(p.tierMode === 'low' ? { lowTierAmount: v || null } : {}),
                                          ...(p.tierMode === 'high' ? { highTierAmount: v || null } : {}),
                                        },
                                      },
                                      true,
                                    )
                                  }
                                />
                              </>
                            );
                          })()}
                          {entry.kind === 'oneoff' && (
                            <InlineNumber
                              tone="amber"
                              prefix="-¥"
                              value={(entry.payload as OneoffPayload).amount}
                              disabled={disabled}
                              onCommit={(v) =>
                                onUpdateEntry(entry.id, { payload: { amount: v === '' ? null : v } }, true)
                              }
                            />
                          )}
                          {entry.kind === 'financing' && (() => {
                            const fp = entry.payload as FinancingPayload;
                            return (
                              <>
                                <InlineNumber
                                  tone="loan"
                                  value={fp.principal}
                                  prefix="借 ¥"
                                  disabled={disabled}
                                  onCommit={(v) =>
                                    onUpdateEntry(entry.id, { payload: { principal: v === '' ? null : v } }, true)
                                  }
                                />
                                <InlineNumber
                                  enableMath={false}
                                  value={fp.annualInterestRate ?? ''}
                                  prefix="APR"
                                  suffix="%"
                                  placeholder={computeFinancingEffectiveAprPct(fp) ?? '0'}
                                  widthClass="w-11"
                                  disabled={disabled}
                                  onCommit={(v) =>
                                    onUpdateEntry(
                                      entry.id,
                                      {
                                        payload: {
                                          annualInterestRate: v === '' ? '0' : v,
                                          monthlyPaymentOverride: null,
                                          ratePerYuanNumerator: null,
                                          ratePerYuanDenominator: null,
                                        },
                                      },
                                      true,
                                    )
                                  }
                                />
                                <InlineNumber
                                  enableMath={false}
                                  value={fp.periods}
                                  prefix=""
                                  suffix="期"
                                  widthClass="w-10"
                                  disabled={disabled}
                                  onCommit={(v) =>
                                    onUpdateEntry(
                                      entry.id,
                                      { payload: { periods: v === '' ? null : Math.max(1, Number(v)) } },
                                      true,
                                    )
                                  }
                                />
                              </>
                            );
                          })()}
                          {entry.kind === 'investment' && (() => {
                            const ip = entry.payload as InvestmentPayload;
                            const isPct =
                              ip.contributionMode === 'surplus_pct' ||
                              ip.contributionMode === 'excess_cash_pct';
                            return (
                              <>
                                {isPct ? (
                                  <InlineNumber
                                    tone="wealth"
                                    enableMath={false}
                                    value={ip.surplusPct ?? '50'}
                                    prefix={ip.contributionMode === 'excess_cash_pct' ? '超备' : '月余'}
                                    suffix="%"
                                    widthClass="w-11"
                                    disabled={disabled}
                                    onCommit={(v) =>
                                      onUpdateEntry(
                                        entry.id,
                                        {
                                          payload: {
                                            surplusPct:
                                              v === ''
                                                ? '0'
                                                : String(Math.max(0, Math.min(100, Number(v) || 0))),
                                          },
                                        },
                                        true,
                                      )
                                    }
                                  />
                                ) : (
                                  <InlineNumber
                                    tone="wealth"
                                    value={ip.amount}
                                    prefix="↗¥"
                                    suffix={ip.frequency === 'yearly' ? '/年' : '/月'}
                                    disabled={disabled}
                                    onCommit={(v) =>
                                      onUpdateEntry(entry.id, { payload: { amount: v === '' ? null : v } }, true)
                                    }
                                  />
                                )}
                                <InlineNumber
                                  enableMath={false}
                                  value={ip.returnRate}
                                  prefix={ip.returnRatePeriod === 'monthly' ? '月化' : '年化'}
                                  suffix="%"
                                  widthClass="w-12"
                                  disabled={disabled}
                                  onCommit={(v) =>
                                    onUpdateEntry(entry.id, { payload: { returnRate: v === '' ? '0' : v } }, true)
                                  }
                                />
                              </>
                            );
                          })()}
                        </div>

                        {/* Right: Branch Mode Pill + Row Actions */}
                        <div className="flex items-center gap-1">
                          {disabled ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                                isChoice
                                  ? 'bg-violet-50 text-violet-800 ring-1 ring-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-500/30'
                                  : isProb
                                    ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-500/20 dark:text-teal-300 dark:ring-teal-500/30'
                                    : 'text-zinc-400'
                              }`}
                            >
                              <GitBranch className="h-3 w-3" />
                              <span>{isChoice ? '做/不做' : isProb ? `${entry.probability}%` : '100%'}</span>
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateEntry(
                                    entry.id,
                                    isChoice
                                      ? { branchMode: 'probability', probability: 50, confirmedStatus: 'assumed' }
                                      : isProb
                                        ? { branchMode: 'certain', probability: 100, confirmedStatus: 'confirmed' }
                                        : { branchMode: 'choice', probability: 50, confirmedStatus: 'assumed' },
                                    true,
                                  )
                                }
                                className={`btn-press inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                                  isChoice
                                    ? 'bg-violet-50 text-violet-800 ring-1 ring-violet-200 hover:bg-violet-100/80 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-500/30'
                                    : isProb
                                      ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100/80 dark:bg-teal-500/20 dark:text-teal-300 dark:ring-teal-500/30'
                                      : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                                }`}
                                title={
                                  isChoice
                                    ? '点击切换为概率分支项'
                                    : isProb
                                      ? '点击切换为 100% 确定项'
                                      : '点击设为「做/不做」抉择分支'
                                }
                              >
                                <GitBranch className="h-3 w-3" />
                                <span>{isChoice ? '做/不做' : isProb ? `${entry.probability}%` : '100%'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onSelectEntry(entry)}
                                className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                title="详情与分支设置"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => onCloneEntry(entry)}
                                className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                title="复制"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>

                              {!entry.isActive ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateEntry(entry.id, { isActive: true }, true)
                                  }
                                  className="btn-press inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>恢复启用</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateEntry(entry.id, { isActive: false }, true)
                                  }
                                  className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                  title="停用"
                                >
                                  <EyeOff className="h-3.5 w-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onDeleteEntry(entry)}
                                className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                                title="删除"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 5. Dedicated 1-Click Re-Enable Tray for Paused Base Entries (Never lose track of paused items!) */}
      {inactiveCount > 0 && !showInactive && (
        <section className="surface-card overflow-hidden rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-50/70 px-4 py-2.5 dark:bg-zinc-900/50">
            <div className="flex items-center gap-2 text-xs">
              <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
              <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                {`已停用条目 (${inactiveCount})`}
              </span>
              <span className="text-[11px] text-zinc-400">随时一键恢复参与计算</span>
            </div>
            {!disabled && (
              <button
                type="button"
                onClick={() => {
                  if (onRestoreAllInactive) {
                    onRestoreAllInactive(inactiveEntries.map((x) => x.id));
                  } else {
                    for (const item of inactiveEntries) {
                      onUpdateEntry(item.id, { isActive: true }, true);
                    }
                  }
                }}
                className="btn-press inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
              >
                <Eye className="h-3 w-3" />
                <span>全部恢复</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {inactiveEntries.map((item) => {
              const meta = ENTRY_KIND_META[item.kind];
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onSelectEntry(item)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left opacity-60 hover:opacity-100"
                  >
                    <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                      {meta.short}
                    </span>
                    <span className="truncate font-medium text-zinc-700 line-through dark:text-zinc-300">
                      {item.name}
                    </span>
                  </button>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => onUpdateEntry(item.id, { isActive: true }, true)}
                      className="btn-press inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                    >
                      <Eye className="h-3 w-3" />
                      <span>恢复启用</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. Modular Overlay Plan Groups (Default ON, Kill-Line Safety Audit, View-Excludable!) */}
      <PlanGroupsSection
        ledger={ledger}
        prePeriod={prePeriod}
        planGroups={planGroups}
        entries={entries}
        analysis={planGroupsAnalysis}
        disabled={disabled}
        onUpdatePlanGroups={(next) => onUpdateLedger({ planGroups: next })}
        onAddEntryToGroup={onAddEntry ? (kind, gid) => onAddEntry(kind, gid) : undefined}
        onSelectEntry={onSelectEntry}
        onUpdateEntry={onUpdateEntry}
        onJumpToDate={onJumpToDate}
      />
    </div>
  );
}
