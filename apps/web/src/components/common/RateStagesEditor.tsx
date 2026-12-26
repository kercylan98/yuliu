import { useState } from 'react';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
import { computeInvestmentRates, D, type RateStage } from '@yuliu/shared';

interface RateStagesEditorProps {
  stages: RateStage[];
  onChange: (next: RateStage[]) => void;
  title: string;
  emptyHint: string;
  defaultRate?: string;
  disabled?: boolean;
}

function genStageId(): string {
  return `stg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Reusable multi-stage compound rate editor for both Income (growth/decline stages)
 * and Investment (multi-stage expected return rates).
 * Supports Year-based (e.g. Year 1-10 +10%, Year 16-20 -10%, Year 21+ 0%) or Month-based ranges,
 * with per-stage Annual / Monthly rate toggle and live exact compound equivalence.
 */
export function RateStagesEditor({
  stages,
  onChange,
  title,
  emptyHint,
  defaultRate = '8',
  disabled = false,
}: RateStagesEditorProps) {
  const [unit, setUnit] = useState<'year' | 'month'>('year');

  const addStage = () => {
    const next = stages.map((s) => ({ ...s }));
    if (next.length === 0) {
      next.push({
        id: genStageId(),
        fromMonth: 1,
        toMonth: unit === 'year' ? 120 : 60, // Year 1-10 by default
        rate: defaultRate,
        period: 'annual',
      });
      onChange(next);
      return;
    }

    const last = next[next.length - 1];
    // If previous last stage was open-ended, cap it cleanly before appending
    if (last.toMonth === null) {
      const span = unit === 'year' ? 60 : 24; // +5 years or +24 months
      last.toMonth = last.fromMonth + span - 1;
    }
    const nextFrom = last.toMonth + 1;
    const nextSpan = unit === 'year' ? 60 : 24;
    next.push({
      id: genStageId(),
      fromMonth: nextFrom,
      toMonth: next.length >= 2 ? null : nextFrom + nextSpan - 1,
      rate: next.length === 1 ? '0' : next.length === 2 ? '-10' : '0',
      period: 'annual',
    });
    onChange(next);
  };

  const updateStage = (id: string, patch: Partial<RateStage>) => {
    onChange(stages.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeStage = (id: string) => {
    onChange(stages.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-2.5 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          <span className="text-xs font-semibold text-zinc-700 sm:text-[11px] dark:text-zinc-200">
            {title}
          </span>
          {stages.length > 0 && (
            <span className="rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 tabular-nums dark:bg-teal-500/15 dark:text-teal-300">
              {`${stages.length} 阶段`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {stages.length > 0 && (
            <div className="inline-flex rounded-lg bg-zinc-200/70 p-0.5 text-[10px] font-medium dark:bg-zinc-800">
              <button
                type="button"
                disabled={disabled}
                onClick={() => setUnit('year')}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  unit === 'year'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                按年
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => setUnit('month')}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  unit === 'month'
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                按月
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={addStage}
            className="btn-press inline-flex items-center gap-0.5 rounded-lg bg-zinc-900 px-2 py-1 text-[11px] font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            <Plus className="h-3 w-3" />
            <span>添加阶段</span>
          </button>
        </div>
      </div>

      {stages.length === 0 ? (
        <p className="text-[11px] text-zinc-400">{emptyHint}</p>
      ) : (
        <div className="space-y-2">
          {stages.map((stage, idx) => {
            const rates = computeInvestmentRates(stage.rate || '0', stage.period);
            const rateNum = D(stage.rate || '0');
            const fromDisplay =
              unit === 'year'
                ? Math.max(1, Math.floor((stage.fromMonth - 1) / 12) + 1)
                : stage.fromMonth;
            const toDisplay =
              stage.toMonth === null
                ? ''
                : unit === 'year'
                  ? Math.max(fromDisplay, Math.ceil(stage.toMonth / 12))
                  : stage.toMonth;

            return (
              <div
                key={stage.id}
                className="animate-field-swap rounded-xl border border-zinc-200/80 bg-white p-2.5 space-y-2 dark:border-zinc-800 dark:bg-zinc-950/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  {/* Period range (Year or Month) */}
                  <div className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="font-medium text-zinc-400">#{idx + 1}</span>
                    <span>第</span>
                    <input
                      type="number"
                      min={1}
                      max={unit === 'year' ? 30 : 360}
                      disabled={disabled}
                      value={fromDisplay}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value) || 1);
                        const nextFrom = unit === 'year' ? (v - 1) * 12 + 1 : v;
                        updateStage(stage.id, { fromMonth: nextFrom });
                      }}
                      className="w-12 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-center text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                    <span>至</span>
                    <input
                      type="number"
                      min={fromDisplay}
                      max={unit === 'year' ? 30 : 360}
                      placeholder="期末"
                      disabled={disabled}
                      value={toDisplay}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (raw === '') {
                          updateStage(stage.id, { toMonth: null });
                        } else {
                          const v = Math.max(fromDisplay, Number(raw) || fromDisplay);
                          updateStage(stage.id, {
                            toMonth: unit === 'year' ? v * 12 : v,
                          });
                        }
                      }}
                      className="w-13 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-center text-xs font-semibold text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                    <span>{unit === 'year' ? '年' : '月'}</span>
                  </div>

                  {/* Rate input + Annual/Monthly toggle + Delete */}
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-1 dark:border-zinc-700 dark:bg-zinc-900">
                      <input
                        type="number"
                        step="0.1"
                        disabled={disabled}
                        value={stage.rate}
                        onChange={(e) => updateStage(stage.id, { rate: e.target.value })}
                        className={`w-13 bg-transparent text-right text-xs font-bold tabular-nums focus:outline-none ${
                          rateNum.gt(0)
                            ? 'text-teal-700 dark:text-teal-400'
                            : rateNum.lt(0)
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-zinc-600 dark:text-zinc-300'
                        }`}
                      />
                      <span className="ml-0.5 text-[11px] text-zinc-400">%</span>
                    </label>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        updateStage(stage.id, {
                          period: stage.period === 'annual' ? 'monthly' : 'annual',
                        })
                      }
                      className="btn-press rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      title="点击切换年化 / 月化"
                    >
                      {stage.period === 'annual' ? '年化' : '月化'}
                    </button>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => removeStage(stage.id)}
                      className="btn-icon rounded-md p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      title="删除阶段"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Live compound equivalence hint */}
                <div className="flex items-center justify-between text-[10px] text-zinc-400 tabular-nums">
                  <span>
                    {`第 ${stage.fromMonth}–${stage.toMonth ?? '末'} 月${rateNum.isZero() ? ' · 维持不变' : ''}`}
                  </span>
                  <span>
                    {stage.period === 'annual'
                      ? `≈ 月化 ${rates.effectiveMonthlyRatePct}%`
                      : `≈ 年化 ${rates.effectiveAnnualRatePct}%`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
