import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Link2,
  Pencil,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Unlink,
} from 'lucide-react';
import {
  D,
  comparePlanGroupScenarios,
  togglePlanGroupWithExclusivity,
  type AllPlanGroupsAnalysis,
  type Entry,
  type EntryKind,
  type Ledger,
  type PlanGroup,
  type PlanGroupColor,
  type PlanGroupImpactReport,
  type PrePeriod,
} from '@yuliu/shared';
import { ENTRY_KIND_META, fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';
import { MonthPicker } from '../common/DatePicker.js';
import { Select } from '../common/Select.js';

export const PLAN_GROUP_COLORS: Array<{
  id: PlanGroupColor;
  dot: string;
  chipActive: string;
  chipBorder: string;
}> = [
  {
    id: 'violet',
    dot: 'bg-violet-500',
    chipActive: 'bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/35',
    chipBorder: 'border-violet-200/80 dark:border-violet-500/30',
  },
  {
    id: 'teal',
    dot: 'bg-teal-500',
    chipActive: 'bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/35',
    chipBorder: 'border-teal-200/80 dark:border-teal-500/30',
  },
  {
    id: 'sky',
    dot: 'bg-sky-500',
    chipActive: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/35',
    chipBorder: 'border-sky-200/80 dark:border-sky-500/30',
  },
  {
    id: 'amber',
    dot: 'bg-amber-500',
    chipActive: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35',
    chipBorder: 'border-amber-200/80 dark:border-amber-500/30',
  },
  {
    id: 'rose',
    dot: 'bg-rose-500',
    chipActive: 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/35',
    chipBorder: 'border-rose-200/80 dark:border-rose-500/30',
  },
];

export function getPlanGroupColorMeta(color: PlanGroupColor) {
  return PLAN_GROUP_COLORS.find((c) => c.id === color) ?? PLAN_GROUP_COLORS[0];
}

const QUICK_GROUP_PRESETS: Array<{ name: string; color: PlanGroupColor; defaultKind: EntryKind }> = [
  { name: '投资规划', color: 'violet', defaultKind: 'investment' },
  { name: '买车方案', color: 'amber', defaultKind: 'liability' },
  { name: '副业拓展', color: 'teal', defaultKind: 'income' },
  { name: '大额消费计划', color: 'sky', defaultKind: 'oneoff' },
];

interface PlanGroupsSectionProps {
  ledger?: Ledger;
  prePeriod?: PrePeriod;
  planGroups: PlanGroup[];
  entries: Entry[];
  analysis: AllPlanGroupsAnalysis;
  disabled?: boolean;
  compact?: boolean;
  onUpdatePlanGroups: (next: PlanGroup[]) => void;
  onAddEntryToGroup?: (kind: EntryKind, groupId: string) => void;
  onSelectEntry: (entry: Entry) => void;
  onUpdateEntry: (
    entryId: string,
    patch: Partial<Omit<Entry, 'payload'>> & { payload?: Record<string, unknown> },
    immediate?: boolean,
  ) => void;
  onJumpToDate?: (date: string) => void;
}

function formatSignedDelta(val: string, compact = true): string {
  const d = D(val);
  const absStr = compact ? fmtCompactMoney(d.abs().toFixed(2)) : fmtMoney(d.abs().toFixed(2));
  if (d.gt('0.005')) return `+${absStr}`;
  if (d.lt('-0.005')) return `-${absStr}`;
  return fmtMoney('0');
}

export function PlanGroupsSection({
  ledger,
  prePeriod,
  planGroups,
  entries,
  analysis,
  disabled = false,
  compact = false,
  onUpdatePlanGroups,
  onAddEntryToGroup,
  onSelectEntry,
  onUpdateEntry,
  onJumpToDate,
}: PlanGroupsSectionProps) {
  const { tr } = usePreferences();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<PlanGroupColor>('violet');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [showPk, setShowPk] = useState(false);
  const [pkIdA, setPkIdA] = useState<string>('');
  const [pkIdB, setPkIdB] = useState<string>('');

  const reportById = new Map<string, PlanGroupImpactReport>(
    analysis.perGroup.map((r) => [r.groupId, r]),
  );

  // Base entries eligible to be automatically replaced when a PlanGroup is active (e.g. Rent replaced by Buy House!)
  const replaceableBaseEntries = useMemo(
    () => entries.filter((e) => e.isActive && !e.groupId && e.kind !== 'reserve'),
    [entries],
  );

  const effectivePkA = pkIdA && planGroups.some((g) => g.id === pkIdA) ? pkIdA : (planGroups[0]?.id ?? '');
  const effectivePkB =
    pkIdB && pkIdB !== effectivePkA && planGroups.some((g) => g.id === pkIdB)
      ? pkIdB
      : (planGroups.find((g) => g.id !== effectivePkA)?.id ?? '');

  const pkComparison = useMemo(() => {
    if (!showPk || !ledger || !prePeriod || !effectivePkA || !effectivePkB) return null;
    return comparePlanGroupScenarios(ledger, prePeriod, entries, effectivePkA, effectivePkB);
  }, [showPk, ledger, prePeriod, entries, effectivePkA, effectivePkB]);

  const handleCreate = (nameStr: string, color: PlanGroupColor) => {
    const trimmed = nameStr.trim();
    if (!trimmed) return;
    const next: PlanGroup = {
      id: `pg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      enabled: true,
      color,
      createdAt: new Date().toISOString(),
    };
    onUpdatePlanGroups([...planGroups, next]);
    setNewName('');
    setCreating(false);
  };

  const handleDeleteGroup = (groupId: string) => {
    // Move all member entries back to flat base ledger safely (zero data loss!)
    for (const e of entries) {
      if (e.groupId === groupId) {
        onUpdateEntry(e.id, { groupId: null }, true);
      }
    }
    onUpdatePlanGroups(planGroups.filter((g) => g.id !== groupId));
  };

  const handleToggleEnabled = (groupId: string) => {
    const target = planGroups.find((g) => g.id === groupId);
    if (!target) return;
    onUpdatePlanGroups(togglePlanGroupWithExclusivity(planGroups, groupId, !target.enabled));
  };

  const patchGroup = (groupId: string, patch: Partial<PlanGroup>) => {
    onUpdatePlanGroups(planGroups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)));
  };

  const handleCommitRename = (groupId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      onUpdatePlanGroups(
        planGroups.map((g) => (g.id === groupId ? { ...g, name: trimmed } : g)),
      );
    }
    setRenamingId(null);
  };

  return (
    <section className="surface-card overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/70 px-4 py-3 dark:border-zinc-800/80 dark:bg-zinc-900/50">
        <div className="flex min-w-0 items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                叠加规划组
              </h3>
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                默认参与全账本推演 · 图表可按需排除
              </span>
            </div>
            {!compact && (
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                基础生活条目继续平铺；把投资规划、买车方案等成套条目建组管理，自动体检叠加后是否会触发资金断层或跌破斩杀线
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {planGroups.length >= 2 && ledger && prePeriod && (
            <button
              type="button"
              onClick={() => setShowPk((v) => !v)}
              className={`btn-press inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                showPk
                  ? 'bg-violet-600 text-white'
                  : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>方案 PK 对比</span>
            </button>
          )}
          {!disabled && (
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              className="btn-press inline-flex shrink-0 items-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>新建规划组</span>
            </button>
          )}
        </div>
      </div>

      {/* Parallel-Universe PlanGroup Scenario PK Comparison Panel */}
      {showPk && pkComparison && (
        <div className="animate-field-swap border-b border-violet-200/70 bg-violet-50/40 p-4 space-y-3 text-xs dark:border-violet-500/25 dark:bg-violet-500/8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-violet-900 dark:text-violet-200">平行宇宙方案 PK</span>
              <Select
                size="sm"
                variant="bordered"
                className="w-[136px]"
                value={effectivePkA}
                onChange={setPkIdA}
                options={planGroups.map((g) => ({ value: g.id, label: g.name }))}
              />
              <span className="text-[11px] font-bold text-zinc-400">VS</span>
              <Select
                size="sm"
                variant="bordered"
                className="w-[136px]"
                value={effectivePkB}
                onChange={setPkIdB}
                options={planGroups
                  .filter((g) => g.id !== effectivePkA)
                  .map((g) => ({ value: g.id, label: g.name }))}
              />
            </div>
            <span className="text-[11px] font-semibold text-violet-700 tabular-nums dark:text-violet-300">
              {`净资产差额 (A−B)：${fmtDelta(pkComparison.deltaAminusB.finalNetWorth)}`}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 tabular-nums">
            {[
              { tag: '方案 A', data: pkComparison.groupA, id: effectivePkA },
              { tag: '方案 B', data: pkComparison.groupB, id: effectivePkB },
            ].map((side) => (
              <div
                key={side.tag}
                className="rounded-xl border border-zinc-200/80 bg-white p-3 space-y-1.5 dark:border-zinc-800 dark:bg-zinc-950/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    {`${side.tag} · ${side.data.name}`}
                  </span>
                  {side.data.hitsZero ? (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                      {`断流 ${side.data.firstNegativeDate ?? ''}`}
                    </span>
                  ) : (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                      全程不断流
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div>
                    <div className="text-[10px] text-zinc-400">最紧日可花</div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {fmtCompactMoney(side.data.minAvail)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">期末现金</div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {fmtCompactMoney(side.data.finalCash)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">期末净资产</div>
                    <div className="font-bold text-teal-700 dark:text-teal-400">
                      {fmtCompactMoney(side.data.finalNetWorth)}
                    </div>
                  </div>
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePlanGroups(
                        planGroups.map((g) => {
                          if (g.id === side.id) return { ...g, enabled: true };
                          if (g.id === (side.id === effectivePkA ? effectivePkB : effectivePkA)) {
                            return { ...g, enabled: false };
                          }
                          return g;
                        }),
                      );
                    }}
                    className="btn-press mt-1 w-full rounded-lg bg-zinc-100 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  >
                    拍板采用此方案
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline Create Form */}
      {creating && !disabled && (
        <div className="animate-field-swap border-b border-zinc-100 bg-zinc-50/60 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/40">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-zinc-400">快速预设：</span>
            {QUICK_GROUP_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => handleCreate(tr(p.name), p.color)}
                className="btn-press rounded-lg border border-zinc-200 bg-white px-2.5 py-1 font-medium text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {`+ ${p.name}`}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreate(newName, newColor);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              required
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={tr('输入规划组名称，如：投资规划 / 买车方案')}
              className="min-w-[180px] flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="flex items-center gap-1.5">
              {PLAN_GROUP_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setNewColor(c.id)}
                  aria-label={c.id}
                  className={`h-5 w-5 rounded-full ${c.dot} transition ${
                    newColor === c.id
                      ? 'ring-2 ring-zinc-900 ring-offset-2 dark:ring-zinc-100 dark:ring-offset-zinc-950'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
            <button
              type="submit"
              className="btn-press rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              创建
            </button>
          </form>
        </div>
      )}

      {planGroups.length === 0 ? (
        <div className="px-4 py-4 text-xs text-zinc-400">
          尚未创建叠加规划组。需要成套试算「投资规划」「买车方案」并体检是否跌破斩杀线时，点击右上角「+ 新建规划组」即可。
        </div>
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {planGroups.map((grp) => {
            const colorMeta = getPlanGroupColorMeta(grp.color);
            const memberEntries = entries.filter((e) => e.groupId === grp.id && e.kind !== 'reserve');
            const report = reportById.get(grp.id);
            const isRenaming = renamingId === grp.id;

            return (
              <div
                key={grp.id}
                className={`p-4 space-y-3 transition ${!grp.enabled ? 'bg-zinc-50/60 dark:bg-zinc-950/35' : ''}`}
              >
                {/* Group Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorMeta.dot}`} />
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleCommitRename(grp.id);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => handleCommitRename(grp.id)}
                          className="h-7 rounded-lg border border-zinc-300 bg-white px-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-zinc-900 p-1 text-white dark:bg-zinc-100 dark:text-zinc-900"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <span
                          className={`truncate text-sm font-bold text-zinc-900 dark:text-zinc-100 ${
                            !grp.enabled ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {grp.name}
                        </span>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
                          {`${memberEntries.length} 条`}
                        </span>
                        {grp.exclusiveSet && (
                          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                            {`互斥组 · ${grp.exclusiveSet}`}
                          </span>
                        )}
                        {(grp.replacesEntryIds?.length ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                            <Link2 className="h-2.5 w-2.5" />
                            <span>{`联动替代 ${grp.replacesEntryIds!.length} 项`}</span>
                          </span>
                        )}
                        {!grp.enabled && (
                          <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            整组已停用
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {!disabled && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {onAddEntryToGroup && (
                        <button
                          type="button"
                          onClick={() => onAddEntryToGroup('investment', grp.id)}
                          className="btn-press inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                        >
                          <Plus className="h-3 w-3" />
                          <span>往组里加条目</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(grp.id)}
                        className={`btn-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          grp.enabled
                            ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                            : 'bg-teal-600 text-white hover:bg-teal-700'
                        }`}
                      >
                        {grp.enabled ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>暂停整组</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>恢复启用</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLinkingId(linkingId === grp.id ? null : grp.id)}
                        title="设置互斥方案组与联动替代基础条目"
                        className={`btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
                          linkingId === grp.id
                            ? 'bg-violet-600 text-white'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                        }`}
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>联动/互斥</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(grp.id);
                          setRenameDraft(grp.name);
                        }}
                        title="改名"
                        className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGroup(grp.id)}
                        title="解散分组（组内条目保留回基础账本）"
                        className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Collapsible Linked Replacement & Mutual Exclusivity Settings */}
                {linkingId === grp.id && !disabled && (
                  <div className="animate-field-swap rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3 space-y-2.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/60">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <span className="text-[10px] font-medium text-zinc-500">
                          互斥方案组（同组内只能启用一个，如买房 vs 租房）
                        </span>
                        <Select
                          size="sm"
                          variant="bordered"
                          className="mt-1 w-full"
                          value={grp.exclusiveSet ?? ''}
                          onChange={(v) => patchGroup(grp.id, { exclusiveSet: v || null })}
                          options={[
                            { value: '', label: '不设互斥（可自由叠加）' },
                            { value: 'A', label: '互斥组 A（住房/买房决策）' },
                            { value: 'B', label: '互斥组 B（购车/大额决策）' },
                            { value: 'C', label: '互斥组 C（职业/投资路线）' },
                          ]}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-medium text-zinc-500">
                          替代生效月份（留空=自动按本组最早条目月份）
                        </span>
                        <MonthPicker
                          size="sm"
                          clearable
                          value={grp.replacesFromMonth ?? ''}
                          onChange={(v) => patchGroup(grp.id, { replacesFromMonth: v || null })}
                          className="mt-1 w-full"
                        />
                      </div>
                    </div>

                    {replaceableBaseEntries.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-medium text-zinc-500">
                          启用本规划组时，自动停用以下基础条目（如开启买房方案自动停付房租）：
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {replaceableBaseEntries.map((be) => {
                            const selected = (grp.replacesEntryIds ?? []).includes(be.id);
                            return (
                              <button
                                key={be.id}
                                type="button"
                                onClick={() => {
                                  const cur = grp.replacesEntryIds ?? [];
                                  const next = selected
                                    ? cur.filter((id) => id !== be.id)
                                    : [...cur, be.id];
                                  patchGroup(grp.id, { replacesEntryIds: next });
                                }}
                                className={`btn-press inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                                  selected
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100 dark:bg-zinc-950 dark:text-zinc-300 dark:ring-zinc-700'
                                }`}
                              >
                                {selected && <Check className="h-3 w-3" />}
                                <span>{be.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Kill-Line & Cash-Gap Safety Impact Audit Banner */}
                {report && memberEntries.some((e) => e.isActive) && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px] tabular-nums ${
                      report.verdict === 'cash_gap'
                        ? 'bg-rose-50/90 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-500/12 dark:text-rose-200 dark:ring-rose-500/30'
                        : report.verdict === 'below_survival' || report.verdict === 'caution_reserve'
                          ? 'bg-amber-50/90 text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-500/12 dark:text-amber-200 dark:ring-amber-500/30'
                          : 'bg-teal-50/70 text-teal-800 ring-1 ring-teal-200/70 dark:bg-teal-500/10 dark:text-teal-200 dark:ring-teal-500/25'
                    }`}
                  >
                    <div className="flex items-start gap-1.5">
                      {report.verdict === 'cash_gap' ? (
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      ) : report.verdict === 'below_survival' || report.verdict === 'caution_reserve' ? (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                      )}
                      <span className="leading-relaxed">
                        {report.verdict === 'cash_gap'
                          ? `加入此组后 ${report.firstRiskDate ?? ''} 将触发资金断层（缺口 -${fmtMoney(report.cashGapShortfall)}），可能导致资金见底`
                          : report.verdict === 'below_survival'
                            ? `加入此组后 ${report.firstRiskDate ?? ''} 现金触及严格压测底线（余 ${fmtMoney(report.minCashWithGroup)} < ${fmtMoney(report.monthlySurvivalFloor)}）`
                            : report.verdict === 'caution_reserve'
                              ? `加入此组后 ${report.firstRiskDate ?? ''} 将挤压应急备用金（最低可花 ${fmtMoney(report.minAvailWithGroup)}）`
                              : report.belowSurvivalReference
                                ? `安全叠加 · 当月必付已扣全程不断流（最紧日余 ${fmtMoney(report.minCashWithGroup)} · 期末净资产 ${formatSignedDelta(report.finalNetWorthDelta)}）`
                                : `安全叠加 · 不断流不破底线 · 最紧日 ${formatSignedDelta(report.minCashDelta)} · 期末净资产 ${formatSignedDelta(report.finalNetWorthDelta)}`}
                      </span>
                    </div>
                    {report.firstRiskDate && onJumpToDate && report.verdict !== 'safe' && (
                      <button
                        type="button"
                        onClick={() => onJumpToDate(report.firstRiskDate!)}
                        className="shrink-0 rounded-lg bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-current underline-offset-2 hover:underline dark:bg-zinc-900/60"
                      >
                        查看该日流水
                      </button>
                    )}
                  </div>
                )}

                {/* Group Entries List */}
                {memberEntries.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-200 px-3 py-3 text-center text-[11px] text-zinc-400 dark:border-zinc-800">
                    组内暂无条目，点上方「+ 往组里加条目」，或在已有条目的编辑抽屉里将其归入此组
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200/75 dark:divide-zinc-800/80 dark:border-zinc-800">
                    {memberEntries.map((entry) => {
                      const meta = ENTRY_KIND_META[entry.kind];
                      return (
                        <div
                          key={entry.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-white/80 px-3 py-2.5 text-xs dark:bg-zinc-900/45"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectEntry(entry)}
                            className={`flex min-w-0 flex-1 items-center gap-2 text-left ${
                              !entry.isActive ? 'opacity-55' : ''
                            }`}
                          >
                            <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                              {meta.short}
                            </span>
                            <span
                              className={`truncate font-semibold text-zinc-900 hover:underline dark:text-zinc-100 ${
                                !entry.isActive ? 'line-through' : ''
                              }`}
                            >
                              {entry.name}
                            </span>
                            {!entry.isActive && (
                              <span className="shrink-0 rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                已停用
                              </span>
                            )}
                          </button>

                          {!disabled && (
                            <div className="flex shrink-0 items-center gap-1.5">
                              {!entry.isActive ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEntry(entry.id, { isActive: true }, true)}
                                  className="btn-press inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>恢复启用</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEntry(entry.id, { isActive: false }, true)}
                                  title="停用"
                                  className="btn-icon rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                >
                                  <EyeOff className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onUpdateEntry(entry.id, { groupId: null }, true)}
                                title="移回基础账本"
                                className="btn-icon rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                              >
                                <Unlink className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
