import { AlertTriangle, Check, EyeOff, Layers, ShieldAlert } from 'lucide-react';
import {
  D,
  type AllPlanGroupsAnalysis,
  type PlanGroup,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { getPlanGroupColorMeta } from '../ledger/PlanGroupsSection.js';

interface PlanGroupFilterBarProps {
  planGroups: PlanGroup[];
  excludedGroupIds: string[];
  onToggleExcludeGroup: (groupId: string) => void;
  onResetExcluded?: () => void;
  analysis?: AllPlanGroupsAnalysis | null;
  showPureBaseOverlay?: boolean;
  onTogglePureBaseOverlay?: () => void;
  onJumpToDate?: (date: string) => void;
  compact?: boolean;
}

function fmtSigned(val: string): string {
  const d = D(val);
  const abs = fmtCompactMoney(d.abs().toFixed(2));
  if (d.gt('0.005')) return `+${abs}`;
  if (d.lt('-0.005')) return `-${abs}`;
  return fmtMoney('0');
}

export function PlanGroupFilterBar({
  planGroups,
  excludedGroupIds,
  onToggleExcludeGroup,
  onResetExcluded,
  analysis,
  showPureBaseOverlay = false,
  onTogglePureBaseOverlay,
  onJumpToDate,
  compact = false,
}: PlanGroupFilterBarProps) {
  const activeGroups = planGroups.filter((g) => g.enabled);
  if (activeGroups.length === 0) return null;

  const excludedSet = new Set(excludedGroupIds);
  const hasExcluded = activeGroups.some((g) => excludedSet.has(g.id));
  const combined = analysis?.combined ?? null;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200/75 bg-zinc-50/75 px-3.5 py-2.5 text-xs dark:border-zinc-800/80 dark:bg-zinc-900/55">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex h-7 items-center gap-1 font-medium text-zinc-500 dark:text-zinc-400">
            <Layers className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>叠加规划组</span>
          </span>

          {activeGroups.map((grp) => {
            const isExcluded = excludedSet.has(grp.id);
            const meta = getPlanGroupColorMeta(grp.color);
            const rep = analysis?.perGroup.find((r) => r.groupId === grp.id);
            const hasRisk =
              !isExcluded &&
              rep &&
              (rep.verdict === 'cash_gap' || rep.verdict === 'below_survival');

            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => onToggleExcludeGroup(grp.id)}
                title={isExcluded ? '点击重新并入当前视图' : '点击先排除此组，仅看基础生活影响'}
                className={`btn-press inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition ${
                  isExcluded
                    ? 'border border-dashed border-zinc-300 bg-white/70 text-zinc-400 line-through hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-500 dark:hover:text-zinc-200'
                    : hasRisk
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-300 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/40'
                      : `${meta.chipActive} ring-1`
                }`}
              >
                {isExcluded ? (
                  <EyeOff className="h-3 w-3 shrink-0" />
                ) : (
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                )}
                <span className="max-w-[120px] truncate">{grp.name}</span>
                {!isExcluded && <Check className="h-3 w-3 shrink-0 opacity-75" />}
              </button>
            );
          })}

          {hasExcluded && onResetExcluded && (
            <button
              type="button"
              onClick={onResetExcluded}
              className="rounded-md px-1.5 py-0.5 font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-500/15"
            >
              全部恢复显示
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {combined && combined.includedGroupCount > 0 && combined.verdict === 'safe' && !compact && (
            <span className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {combined.belowSurvivalReference
                ? `安全叠加（全程不断流 · 最紧日 ${fmtSigned(combined.minCashDelta)} · 净资产 ${fmtSigned(combined.finalNetWorthDelta)}）`
                : `叠加影响：最紧日 ${fmtSigned(combined.minCashDelta)} · 净资产 ${fmtSigned(combined.finalNetWorthDelta)}`}
            </span>
          )}
          {onTogglePureBaseOverlay && combined && combined.includedGroupCount > 0 && (
            <button
              type="button"
              onClick={onTogglePureBaseOverlay}
              className={`btn-press inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition ${
                showPureBaseOverlay
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200 hover:text-zinc-900 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
              }`}
            >
              <span>底盘对比线</span>
            </button>
          )}
        </div>
      </div>

      {/* Contextual Risk Warning Banner when included Plan Groups trigger cash gap or dip below monthly survival Kill-Line */}
      {combined &&
        combined.includedGroupCount > 0 &&
        (combined.verdict === 'cash_gap' || combined.verdict === 'below_survival') && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px] font-medium tabular-nums ${
              combined.verdict === 'cash_gap'
                ? 'bg-rose-50/90 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/14 dark:text-rose-200 dark:ring-rose-500/35'
                : 'bg-amber-50/90 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/14 dark:text-amber-200 dark:ring-amber-500/35'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {combined.verdict === 'cash_gap' ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <span>
                {combined.verdict === 'cash_gap'
                  ? `叠加规划组后 ${combined.firstRiskDate ?? ''} 将出现资金断层（缺口 -${fmtMoney(combined.cashGapShortfall)}），可点上方规划组先排除排查`
                  : `叠加规划组后 ${combined.firstRiskDate ?? ''} 现金触及严格压测底线（${fmtMoney(combined.monthlySurvivalFloor)}），可点上方规划组对比基础底盘`}
              </span>
            </div>
            {combined.firstRiskDate && onJumpToDate && (
              <button
                type="button"
                onClick={() => onJumpToDate(combined.firstRiskDate!)}
                className="shrink-0 rounded-lg bg-white/80 px-2 py-0.5 text-[10px] font-semibold underline-offset-2 hover:underline dark:bg-zinc-900/60"
              >
                定位风险日
              </button>
            )}
          </div>
        )}
    </div>
  );
}
