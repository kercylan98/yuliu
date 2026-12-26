import { useState } from 'react';
import { Check, Copy, Edit3, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  D,
  type Entry,
  type Scenario,
  type ScenarioCompareItem,
  type ScenarioOverrides,
} from '@yuliu/shared';
import { fmtDelta, fmtMoney } from '../../lib/format.js';
import { Money } from '../common/Money.js';
import { Select } from '../common/Select.js';

function summarizeOverrides(sc: Scenario, baseEntries: Entry[]): string[] {
  const tags: string[] = [];
  const ov = sc.overrides;
  if (!ov) return tags;

  if (ov.ledgerOverrides?.startingCash) {
    tags.push(`起算现金 ${fmtMoney(ov.ledgerOverrides.startingCash)}`);
  }
  if (ov.prePeriodOverrides?.actualSpent !== undefined) {
    tags.push(`过渡期 ${fmtMoney(ov.prePeriodOverrides.actualSpent)}`);
  }

  for (const eov of ov.entryOverrides ?? []) {
    const base = baseEntries.find(
      (e) => (eov.entryId && e.id === eov.entryId) || (eov.entryCode && e.code === eov.entryCode),
    );
    const label = eov.name ?? base?.name ?? eov.entryCode ?? '条目';
    if (eov.isActive === false) {
      tags.push(`停用：${label}`);
      continue;
    }
    const pp = eov.payloadPatch ?? {};
    if (pp.principal !== undefined) tags.push(`${label} ${fmtMoney(String(pp.principal))}`);
    else if (pp.remainingPeriods !== undefined) tags.push(`${label} ${String(pp.remainingPeriods)}期`);
    else if (pp.amount !== undefined) tags.push(`${label} ${fmtMoney(String(pp.amount))}`);
    else if (pp.monthly !== undefined) tags.push(`${label} ${fmtMoney(String(pp.monthly))}/月`);
    else if (eov.probability !== undefined) tags.push(`${label} 概率 ${eov.probability}%`);
    else tags.push(`调整：${label}`);
  }

  for (const added of ov.addedEntries ?? []) {
    tags.push(`新增：${added.name}`);
  }
  return tags;
}

interface ScenariosCompareViewProps {
  baseEntries: Entry[];
  scenarios: Scenario[];
  compareItems: ScenarioCompareItem[];
  activeScenarioId: string | null;
  disabled?: boolean;
  onSelectScenario: (id: string | null) => void;
  onEditScenarioInLedger: (id: string) => void;
  onApplyScenario: (id: string) => void;
  onCreateScenario: (input: {
    name: string;
    description?: string;
    overrides?: ScenarioOverrides;
    cloneFromScenarioId?: string;
  }) => Scenario | null;
  onRenameScenario: (id: string, name: string, description: string) => void;
  onDeleteScenario: (id: string) => void;
}

export function ScenariosCompareView({
  baseEntries,
  scenarios,
  compareItems,
  activeScenarioId,
  disabled,
  onSelectScenario,
  onEditScenarioInLedger,
  onApplyScenario,
  onCreateScenario,
  onRenameScenario,
  onDeleteScenario,
}: ScenariosCompareViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [scName, setScName] = useState('');
  const [scDesc, setScDesc] = useState('');
  const [cloneFromId, setCloneFromId] = useState('');

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [renameDesc, setRenameDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scName.trim()) return;
    const created = onCreateScenario({
      name: scName.trim(),
      description: scDesc.trim(),
      cloneFromScenarioId: cloneFromId || undefined,
    });
    setScName('');
    setScDesc('');
    setCloneFromId('');
    setShowCreate(false);
    if (created) {
      onEditScenarioInLedger(created.id);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">假设情景</h2>
        {!disabled && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>新建情景</span>
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="surface-card rounded-2xl p-4 text-xs space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-zinc-500">情景名称 *</span>
              <input
                type="text"
                required
                autoFocus
                placeholder="例如：提前结清分期 / 新增购车计划"
                value={scName}
                onChange={(e) => setScName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <div>
              <div className="mb-1 text-zinc-500">基于</div>
              <Select
                size="md"
                variant="bordered"
                className="w-full"
                value={cloneFromId}
                onChange={setCloneFromId}
                options={[
                  { value: '', label: '当前真实账本' },
                  ...scenarios
                    .filter((s) => !s.isBaseline)
                    .map((s) => ({ value: s.id, label: `复制自：${s.name}` })),
                ]}
              />
            </div>
            <label className="block">
              <span className="text-zinc-500">备注（可选）</span>
              <input
                type="text"
                placeholder="记录假设前提"
                value={scDesc}
                onChange={(e) => setScDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-zinc-400">
              创建后进入账本自由增删改任意条目，不影响真实账本
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg px-3 py-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-3.5 py-1.5 font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
              >
                创建并自由编辑 →
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {compareItems.map((item) => {
          const sc = scenarios.find((s) => s.id === item.scenarioId);
          const isViewing =
            (item.isBaseline && activeScenarioId === null) ||
            activeScenarioId === item.scenarioId;
          const bufPos = D(item.globalMinAvailableBuffer).gte(0);
          const bufDelta = D(item.deltaVsBaseline.globalMinAvailableBuffer);
          const intDelta = D(item.deltaVsBaseline.totalInterest);
          const changeTags = sc && !item.isBaseline ? summarizeOverrides(sc, baseEntries) : [];
          const isRenaming = renamingId === item.scenarioId;

          return (
            <div
              key={item.scenarioId ?? item.scenarioName}
              className={`surface-card flex flex-col justify-between rounded-2xl p-5 transition ${
                isViewing ? 'ring-2 ring-zinc-900 dark:ring-zinc-100' : ''
              }`}
            >
              <div>
                {isRenaming && item.scenarioId ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (renameVal.trim()) {
                        onRenameScenario(item.scenarioId!, renameVal.trim(), renameDesc.trim());
                      }
                      setRenamingId(null);
                    }}
                    className="space-y-2 pb-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <input
                      type="text"
                      placeholder="备注"
                      value={renameDesc}
                      onChange={(e) => setRenameDesc(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <div className="flex justify-end gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="rounded px-2 py-0.5 text-zinc-500 hover:bg-zinc-100"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="rounded bg-zinc-900 px-2.5 py-0.5 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                      >
                        保存
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {item.isBaseline ? '当前真实账本' : item.scenarioName}
                        </h4>
                        {item.isBaseline && (
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                            基准
                          </span>
                        )}
                      </div>
                      {sc?.description && !item.isBaseline && (
                        <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                          {sc.description}
                        </p>
                      )}
                    </div>

                    {!item.isBaseline && !disabled && item.scenarioId && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(item.scenarioId!);
                            setRenameVal(item.scenarioName);
                            setRenameDesc(sc?.description ?? '');
                          }}
                          className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                          title="重命名"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onCreateScenario({
                              name: `${item.scenarioName} 副本`,
                              cloneFromScenarioId: item.scenarioId!,
                            })
                          }
                          className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                          title="复制"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteScenario(item.scenarioId!)}
                          className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          title="删除"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {changeTags.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {changeTags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-indigo-50/80 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                      >
                        {tag}
                      </span>
                    ))}
                    {changeTags.length > 4 && (
                      <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                        +{changeTags.length - 4} 项
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>最低可花余额 · {item.globalMinDate.slice(5)}</span>
                    {!item.isBaseline && !bufDelta.eq(0) && (
                      <span
                        className={`font-semibold tabular-nums ${
                          bufDelta.gt(0)
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {fmtDelta(item.deltaVsBaseline.globalMinAvailableBuffer)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1">
                    <Money
                      value={item.globalMinAvailableBuffer}
                      className={`text-2xl font-semibold ${
                        bufPos ? 'text-zinc-900 dark:text-zinc-100' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-zinc-100 pt-3.5 text-xs tabular-nums dark:border-zinc-800">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">融资月供 / 总利息</span>
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {fmtMoney(item.monthlyPayment)} · {fmtMoney(item.totalInterest)}
                      {!item.isBaseline && !intDelta.eq(0) && (
                        <span
                          className={`ml-1 text-[11px] ${
                            intDelta.gt(0)
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          ({fmtDelta(item.deltaVsBaseline.totalInterest)})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">每月结余</span>
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {fmtMoney(item.steadyMonthlySurplusFirst12)}/月
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">期末余额</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {fmtMoney(item.keyMonthBalances.M26 ?? Object.values(item.keyMonthBalances).pop())}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => onSelectScenario(item.isBaseline ? null : item.scenarioId)}
                  className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium transition ${
                    isViewing
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {isViewing && <Check className="h-3.5 w-3.5" />}
                  <span>{isViewing ? '当前查看' : '看走势'}</span>
                </button>

                {!item.isBaseline && !disabled && item.scenarioId && (
                  <>
                    <button
                      type="button"
                      onClick={() => onEditScenarioInLedger(item.scenarioId!)}
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>改参数</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyScenario(item.scenarioId!)}
                      className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
                    >
                      应用
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
