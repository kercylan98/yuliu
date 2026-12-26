import { useEffect, useMemo, useState } from 'react';
import {
  D,
  type EarlySettlementQuote,
  type Entry,
  type MonthlyView,
  type SensitivityParamKey,
  type SensitivityResult,
} from '@yuliu/shared';
import { ENTRY_KIND_META, fmtMoney } from '../../lib/format.js';
import { SensitivityChart } from '../charts/SensitivityChart.js';
import { Money } from '../common/Money.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';
import { Select } from '../common/Select.js';

interface ToolsViewProps {
  entries: Entry[];
  monthlyViews: MonthlyView[];
  getSensitivity: (param: SensitivityParamKey, values?: string[]) => SensitivityResult | null;
  getEntrySensitivity?: (entryId: string, values?: string[]) => SensitivityResult | null;
  getEarlySettlement: (financingEntryId: string, targetMonthKey: string) => EarlySettlementQuote | null;
}

export function ToolsView({
  entries,
  monthlyViews,
  getSensitivity,
  getEntrySensitivity,
  getEarlySettlement,
}: ToolsViewProps) {
  const activeCashflowEntries = useMemo(
    () => entries.filter((e) => e.isActive && e.kind !== 'reserve'),
    [entries],
  );

  // Target key: 'pre_period_spent' | 'reserve_amount' | `entry:${entryId}`
  const [targetKey, setTargetKey] = useState<string>('pre_period_spent');
  const [customValuesText, setCustomValuesText] = useState('');
  const [customValues, setCustomValues] = useState<string[] | undefined>(undefined);

  const financingEntries = entries.filter((e) => e.kind === 'financing' && e.isActive);
  const [selectedLoanId, setSelectedLoanId] = useState<string>(financingEntries[0]?.id ?? '');
  const monthOptions = monthlyViews.filter((m) => m.periodIndex >= 2);
  const [targetMonth, setTargetMonth] = useState<string>(
    monthOptions.find((m) => m.periodIndex === 14)?.monthKey ??
      monthOptions[0]?.monthKey ??
      '',
  );

  useEffect(() => {
    if (!selectedLoanId && financingEntries[0]) setSelectedLoanId(financingEntries[0].id);
  }, [financingEntries, selectedLoanId]);

  useEffect(() => {
    if (
      targetKey.startsWith('entry:') &&
      !activeCashflowEntries.some((e) => `entry:${e.id}` === targetKey)
    ) {
      setTargetKey('pre_period_spent');
    }
  }, [activeCashflowEntries, targetKey]);

  useEffect(() => {
    setCustomValues(undefined);
    setCustomValuesText('');
  }, [targetKey]);

  const quickTabs = useMemo(() => {
    const base: Array<{ id: string; label: string }> = [
      { id: 'pre_period_spent', label: '过渡期花费' },
      { id: 'reserve_amount', label: '应急备用金' },
    ];
    for (const e of activeCashflowEntries.slice(0, 4)) {
      base.push({
        id: `entry:${e.id}`,
        label: e.name,
      });
    }
    return base;
  }, [activeCashflowEntries]);

  const allSelectOptions = useMemo(() => {
    const opts = [
      { value: 'pre_period_spent', label: '过渡期花费', badge: '基准' },
      { value: 'reserve_amount', label: '应急备用金', badge: '底线' },
      ...activeCashflowEntries.map((e) => ({
        value: `entry:${e.id}`,
        label: e.name,
        badge: ENTRY_KIND_META[e.kind].short,
      })),
    ];
    return opts;
  }, [activeCashflowEntries]);

  const sensResult = useMemo(() => {
    if (targetKey.startsWith('entry:')) {
      const entryId = targetKey.slice(6);
      return getEntrySensitivity ? getEntrySensitivity(entryId, customValues) : null;
    }
    return getSensitivity(targetKey as SensitivityParamKey, customValues);
  }, [getSensitivity, getEntrySensitivity, targetKey, customValues]);

  const quote = useMemo(
    () =>
      selectedLoanId && targetMonth ? getEarlySettlement(selectedLoanId, targetMonth) : null,
    [getEarlySettlement, selectedLoanId, targetMonth],
  );

  const isPrePeriod = targetKey === 'pre_period_spent';
  const showQuickTabs = quickTabs.some((t) => t.id === targetKey);

  return (
    <div className="space-y-5">
      {/* 1. Dynamic Any-Entry Pressure Test / Sensitivity Scanner */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              压力测试（任意条目扫描）
            </h2>
            {sensResult?.criticalValue && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200 tabular-nums dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                {`临界 ${sensResult.criticalValue} ${sensResult.unit}${
                  sensResult.criticalDailyAvg ? ` · 日均 ¥${sensResult.criticalDailyAvg}` : ''
                }`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showQuickTabs && (
              <div className="hidden xl:block">
                <SegmentedTabs
                  variant="nav"
                  value={targetKey}
                  onChange={setTargetKey}
                  items={quickTabs}
                />
              </div>
            )}
            <Select
              size="sm"
              variant="bordered"
              align="right"
              className="w-52"
              value={targetKey}
              onChange={setTargetKey}
              options={allSelectOptions}
            />
          </div>
        </div>

        {sensResult && (
          <>
            <SensitivityChart result={sensResult} />

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-zinc-200/80 text-[11px] font-medium text-zinc-400 dark:border-zinc-800">
                    <th className="py-2 pr-3 text-left">{sensResult.paramLabel}</th>
                    {isPrePeriod && <th className="px-3 py-2">日均</th>}
                    <th className="px-3 py-2">首薪账单后</th>
                    <th className="px-3 py-2">第 1 月取现</th>
                    <th className="px-3 py-2">第 3 月可花</th>
                    <th className="px-3 py-2">最低可花</th>
                    <th className="px-3 py-2">期末余额</th>
                    <th className="py-2 pl-3 text-center">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {sensResult.points.map((pt) => {
                    const isCurr = D(pt.value).minus(D(sensResult.currentValue)).abs().lt(0.01);
                    return (
                      <tr
                        key={pt.value}
                        className={`transition-colors duration-150 ${
                          pt.breachesZero
                            ? 'bg-rose-50/45 hover:bg-rose-50/80 dark:bg-rose-950/25 dark:hover:bg-rose-950/40'
                            : isCurr
                              ? 'bg-zinc-50 font-semibold dark:bg-zinc-800/40'
                              : 'hover:bg-zinc-50/70 dark:hover:bg-zinc-800/35'
                        }`}
                      >
                        <td className="py-2 pr-3 text-left font-medium text-zinc-900 dark:text-zinc-100">
                          {pt.value}
                          {isCurr && (
                            <span className="ml-1.5 rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] text-white dark:bg-zinc-100 dark:text-zinc-900">
                              当前
                            </span>
                          )}
                        </td>
                        {isPrePeriod && (
                          <td className="px-3 py-2 text-zinc-500 dark:text-zinc-400">
                            {pt.dailyAvg ? `¥${pt.dailyAvg}` : '—'}
                          </td>
                        )}
                        <td
                          className={`px-3 py-2 ${
                            pt.jan5AfterBills && D(pt.jan5AfterBills).lt(0)
                              ? 'font-bold text-rose-600 dark:text-rose-400'
                              : 'text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {fmtMoney(pt.jan5AfterBills)}
                        </td>
                        <td className="px-3 py-2 text-zinc-600 dark:text-zinc-300">
                          {fmtMoney(pt.month1CashAdvance)}
                        </td>
                        <td className="px-3 py-2 text-zinc-800 dark:text-zinc-200">
                          {fmtMoney(pt.month3AvailableBuffer)}
                        </td>
                        <td
                          className={`px-3 py-2 font-bold ${
                            pt.breachesReserve
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          {fmtMoney(pt.globalMinAvailableBuffer)}
                        </td>
                        <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                          {fmtMoney(pt.finalBalance)}
                        </td>
                        <td className="py-2 pl-3 text-center">
                          {pt.breachesZero ? (
                            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              余额不足
                            </span>
                          ) : pt.breachesReserve ? (
                            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                              低于备用金
                            </span>
                          ) : (
                            <span className="text-[11px] text-teal-700 dark:text-teal-400">
                              安全
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = customValuesText
                  .split(/[,，\s]+/)
                  .map((s) => s.trim())
                  .filter((s) => s !== '' && !Number.isNaN(Number(s)));
                if (parsed.length > 0) setCustomValues(parsed);
              }}
              className="flex items-center gap-2 pt-1 text-xs"
            >
              <input
                type="text"
                placeholder="自定义取值，如 0, 500, 1000, 1500"
                value={customValuesText}
                onChange={(e) => setCustomValuesText(e.target.value)}
                className="w-72 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
              <button
                type="submit"
                className="btn-press rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              >
                测试
              </button>
            </form>
          </>
        )}
      </section>

      {/* 2. Early Settlement Calculator */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">提前结清试算</h2>
          {financingEntries.length > 0 && (
            <div className="flex items-center gap-2">
              <Select
                size="sm"
                variant="subtle"
                className="w-40"
                value={selectedLoanId}
                onChange={setSelectedLoanId}
                options={financingEntries.map((f) => ({ value: f.id, label: f.name }))}
              />
              <Select
                size="sm"
                variant="subtle"
                className="w-44"
                align="right"
                value={targetMonth}
                onChange={setTargetMonth}
                options={monthOptions.map((m) => ({ value: m.monthKey, label: m.label }))}
              />
            </div>
          )}
        </div>

        {financingEntries.length === 0 ? (
          <div className="py-6 text-center text-xs text-zinc-400">暂无启用中的融资方案</div>
        ) : (
          quote && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70">
                <div className="text-[11px] text-zinc-400">
                  {`剩余本金 · 剩 ${quote.periodsRemaining} 期`}
                </div>
                <div className="mt-1">
                  <Money value={quote.remainingPrincipal} className="text-xl font-semibold text-zinc-900 dark:text-zinc-100" />
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                  {`已还 ${quote.periodsPaid} 期`}
                </div>
              </div>

              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70">
                <div className="text-[11px] text-zinc-400">结清后余额</div>
                <div className="mt-1">
                  <Money
                    value={quote.balanceAfterSettlement}
                    className={`text-xl font-semibold ${
                      quote.feasibleWithoutBreachingReserve
                        ? 'text-zinc-900 dark:text-zinc-100'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  />
                </div>
                <div
                  className={`mt-0.5 text-[11px] font-medium tabular-nums ${
                    quote.feasibleWithoutBreachingReserve
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {`可花 ${fmtMoney(quote.availableBufferAfterSettlement)}`}
                </div>
              </div>

              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70">
                <div className="text-[11px] text-zinc-400">已付利息</div>
                <div className="mt-1">
                  <Money value={quote.paidInterest} className="text-xl font-semibold text-zinc-700 dark:text-zinc-300" />
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                  {`本金 ${fmtMoney(quote.originalPrincipal)}`}
                </div>
              </div>

              <div className="rounded-xl bg-teal-50/70 p-3.5 dark:bg-teal-500/15">
                <div className="text-[11px] text-teal-800 dark:text-teal-300">可省利息</div>
                <div className="mt-1">
                  <Money value={quote.savedInterest} className="text-xl font-semibold text-teal-700 dark:text-teal-300" />
                </div>
                <div className="mt-0.5 text-[11px] text-teal-700/80 dark:text-teal-300/80 tabular-nums">
                  {`需支付 ${fmtMoney(quote.totalPayoffNeeded)}`}
                </div>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
}
