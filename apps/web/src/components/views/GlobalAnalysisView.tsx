import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Baby,
  Briefcase,
  Car,
  CheckCircle2,
  Dice5,
  ImageDown,
  LifeBuoy,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  computeLedgerGlobalSnapshot,
  type CheckInRecord,
  type EarlySettlementQuote,
  type Entry,
  type FullRunResponse,
  type Ledger,
  type PrePeriod,
  type RetirementProfileConfig,
  type SensitivityParamKey,
  type SensitivityResult,
} from '@yuliu/shared';
import { formatPosterAmount } from '../../lib/fateCopy.js';
import { fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';
import { getRetirementLocale } from '../../lib/retirementCopy.js';
import { RetirementPlannerModal } from '../modals/RetirementPlannerModal.js';
import { ToolsView } from './ToolsView.js';

export type GlobalAnalysisLens = 'retire' | 'risk' | 'decisions' | 'share';

export interface GlobalAnalysisViewProps {
  initialLens?: GlobalAnalysisLens;
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  runData: FullRunResponse;
  checkIns?: CheckInRecord[];
  readOnly?: boolean;
  getSensitivity: (param: SensitivityParamKey, values?: string[]) => SensitivityResult | null;
  getEntrySensitivity?: (entryId: string, values?: string[]) => SensitivityResult | null;
  getEarlySettlement: (
    financingEntryId: string,
    targetMonthKey: string,
  ) => EarlySettlementQuote | null;
  onSaveRetirementProfile?: (profile: RetirementProfileConfig) => void;
  onUpdateBirthDate?: (birthDate: string | null) => void;
  onApplyRetirementToLedger?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
    summaryNote: string,
  ) => void;
  onOpenQuickSpendCheck?: () => void;
  onOpenKillLineRescue?: () => void;
  onOpenDecisionSandbox?: () => void;
  onOpenStressCheckup?: () => void;
  onOpenCheckIn?: () => void;
  onOpenFateQuiz?: (mode?: 'quiz' | 'ledger') => void;
  onOpenPoster?: () => void;
  onBack?: () => void;
}

export function GlobalAnalysisView({
  initialLens = 'retire',
  ledger,
  prePeriod,
  entries,
  runData,
  checkIns = [],
  readOnly = false,
  getSensitivity,
  getEntrySensitivity,
  getEarlySettlement,
  onSaveRetirementProfile,
  onUpdateBirthDate,
  onApplyRetirementToLedger,
  onOpenQuickSpendCheck,
  onOpenKillLineRescue,
  onOpenDecisionSandbox,
  onOpenStressCheckup,
  onOpenCheckIn,
  onOpenFateQuiz,
  onOpenPoster,
  onBack,
}: GlobalAnalysisViewProps) {
  const { prefs, currencySymbol } = usePreferences();
  const lang = prefs.lang;
  const rPack = useMemo(() => getRetirementLocale(lang), [lang]);
  const [lens, setLens] = useState<GlobalAnalysisLens>(initialLens);

  useEffect(() => {
    setLens(initialLens);
  }, [initialLens]);

  const snapshot = useMemo(
    () =>
      computeLedgerGlobalSnapshot(
        ledger,
        prePeriod,
        entries,
        runData.monthlyViews,
        runData.run.summary.globalMinBalance,
        runData.run.summary.firstNegativeDate,
      ),
    [
      ledger,
      prePeriod,
      entries,
      runData.monthlyViews,
      runData.run.summary.globalMinBalance,
      runData.run.summary.firstNegativeDate,
    ],
  );

  const fmtAmt = (val: string | number) =>
    formatPosterAmount(val, 'full_amount', lang, currencySymbol);

  const retire = snapshot.retirement;
  const latestCheckIn = checkIns[checkIns.length - 1] ?? null;

  const lenses: Array<{ id: GlobalAnalysisLens; label: string; icon: typeof TrendingUp }> = [
    { id: 'retire', label: '退休与终身维持', icon: TrendingUp },
    { id: 'risk', label: '斩杀线与压力测试', icon: LifeBuoy },
    { id: 'decisions', label: '能花吗与决策沙盘', icon: Sparkles },
    { id: 'share', label: '现实校准与命运签', icon: ImageDown },
  ];

  return (
    <div className="space-y-5">
      {/* Unified Ledger Global Diagnostic Header (Single Source of Truth!) */}
      <section className="hero-ambient surface-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="btn-press rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  ← 返回概览
                </button>
              )}
              <h2 className="truncate text-base font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                账本全局分析
              </h2>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                实时联动当前账本
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              基于当前账本的真实余额、月收支、分期与定投统一计算，修改任意一条收支后所有分析同步更新
            </p>
          </div>
        </div>

        {/* 4 Unified Live Global Coordinates */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setLens('risk')}
            className={`btn-press rounded-2xl border p-3 text-left transition ${
              lens === 'risk'
                ? 'border-teal-400 bg-white shadow-xs dark:border-teal-500/60 dark:bg-zinc-900'
                : 'border-zinc-200/75 bg-white/75 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/50'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span>斩杀线防线</span>
              {snapshot.hitsKillLine ? (
                <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              )}
            </div>
            <div
              className={`mt-1 text-sm font-extrabold tabular-nums sm:text-base ${
                snapshot.hitsKillLine
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-teal-700 dark:text-teal-400'
              }`}
            >
              {snapshot.hitsKillLine ? '已触及预警' : '安全通过'}
            </div>
            <div className="mt-0.5 truncate text-[10px] tabular-nums text-zinc-400">
              {`底线 ${fmtMoney(snapshot.killLineAmount)} · 最低 ${runData.run.summary.globalMinDate}`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setLens('retire')}
            className={`btn-press rounded-2xl border p-3 text-left transition ${
              lens === 'retire'
                ? 'border-sky-400 bg-white shadow-xs dark:border-sky-500/60 dark:bg-zinc-900'
                : 'border-zinc-200/75 bg-white/75 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/50'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span>{`${retire.input.retireAge}岁退休可月领`}</span>
              <TrendingUp className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="mt-1 text-sm font-extrabold tabular-nums text-zinc-900 sm:text-base dark:text-zinc-50">
              {`${fmtAmt(retire.atRetire.sustainableMonthlyToday)}${rPack.perMonth}`}
            </div>
            <div className="mt-0.5 truncate text-[10px] tabular-nums text-zinc-400">
              {retire.reversePlan.earliestSafeRetireAge !== null
                ? `最早安全退 ${retire.reversePlan.earliestSafeRetireAge}岁 · 90岁胜率 ${retire.survival.monteCarlo.survivalRatePct}%`
                : `90岁存活胜率 ${retire.survival.monteCarlo.survivalRatePct}%`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setLens('risk')}
            className="btn-press rounded-2xl border border-zinc-200/75 bg-white/75 p-3 text-left transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/50"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span>抗压韧性与续航</span>
              <Dice5 className="h-3.5 w-3.5 text-violet-500" />
            </div>
            <div className="mt-1 text-sm font-extrabold tabular-nums text-zinc-900 sm:text-base dark:text-zinc-50">
              {`${snapshot.grade} 级 · ${snapshot.runwayDays} 天`}
            </div>
            <div className="mt-0.5 truncate text-[10px] tabular-nums text-zinc-400">
              {`健康评分 ${snapshot.healthScore}/100 · 零收入跑道`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setLens('share')}
            className={`btn-press rounded-2xl border p-3 text-left transition ${
              lens === 'share'
                ? 'border-violet-400 bg-white shadow-xs dark:border-violet-500/60 dark:bg-zinc-900'
                : 'border-zinc-200/75 bg-white/75 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/50'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span>校准与脱敏晒图</span>
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            </div>
            <div className="mt-1 text-sm font-extrabold text-zinc-900 sm:text-base dark:text-zinc-50">
              命运签 / 校准
            </div>
            <div className="mt-0.5 truncate text-[10px] text-zinc-400">
              {latestCheckIn
                ? `最近校准 ${latestCheckIn.date}`
                : '零金额脱敏海报 · 现实核对'}
            </div>
          </button>
        </div>

        {/* 4 Lens Segmented Switcher */}
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {lenses.map((item) => {
            const Icon = item.icon;
            const active = lens === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLens(item.id)}
                className={`btn-press flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                  active
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-white/80 text-zinc-600 ring-1 ring-zinc-200/75 hover:bg-white dark:bg-zinc-900/70 dark:text-zinc-300 dark:ring-zinc-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== LENS 1: Inline Ledger-Synced Retirement & Lifelong Sustainability ==================== */}
      {lens === 'retire' && (
        <section className="surface-card rounded-2xl p-4 sm:p-5">
          <RetirementPlannerModal
            embedded
            existingLedger={{ ledger, prePeriod, entries }}
            onSaveProfile={readOnly ? undefined : onSaveRetirementProfile}
            onUpdateBirthDate={readOnly ? undefined : onUpdateBirthDate}
            onApplyToLedger={readOnly ? undefined : onApplyRetirementToLedger}
          />
        </section>
      )}

      {/* ==================== LENS 2: Risk, Kill-Line Buffer, Stress Checkup & Sensitivity ==================== */}
      {lens === 'risk' && (
        <div className="animate-view-enter space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {onOpenKillLineRescue && (
              <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                          snapshot.hitsKillLine
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        }`}
                      >
                        <LifeBuoy className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                          斩杀线防御与流动性缓冲池
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          联立公积金、自有变现缓冲、理想融资反推与真实授信精算
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/70">
                      <div className="text-[11px] text-zinc-400">当前个人斩杀线</div>
                      <div className="mt-1 text-base font-extrabold tabular-nums text-zinc-900 dark:text-zinc-50">
                        {fmtMoney(snapshot.killLineAmount)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/70">
                      <div className="text-[11px] text-zinc-400">全程最低水位</div>
                      <div
                        className={`mt-1 text-base font-extrabold tabular-nums ${
                          snapshot.hitsKillLine
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-teal-700 dark:text-teal-400'
                        }`}
                      >
                        {fmtMoney(runData.run.summary.globalMinBalance)}
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenKillLineRescue}
                  className="btn-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <span>进入斩杀线与解危缓冲配置</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {onOpenStressCheckup && (
              <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                      <Dice5 className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        蒙特卡洛 500 次波动 & 黑天鹅体检
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        模拟牛熊随机波动、失业生存跑道与大额医疗突发承压
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/70">
                      <div className="text-[11px] text-zinc-400">综合韧性评级</div>
                      <div className="mt-1 text-base font-extrabold tabular-nums text-teal-700 dark:text-teal-400">
                        {`${snapshot.grade} 级 (${snapshot.healthScore}/100)`}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/70">
                      <div className="text-[11px] text-zinc-400">零收入体面续航</div>
                      <div className="mt-1 text-base font-extrabold tabular-nums text-zinc-900 dark:text-zinc-50">
                        {`${snapshot.runwayDays} 天`}
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenStressCheckup}
                  className="btn-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950"
                >
                  <span>展开 500 次随机波动全景体检</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Embedded Any-Entry Sensitivity Scanner & Early Loan Settlement */}
          <ToolsView
            entries={entries}
            monthlyViews={runData.monthlyViews}
            getSensitivity={getSensitivity}
            getEntrySensitivity={getEntrySensitivity}
            getEarlySettlement={getEarlySettlement}
          />
        </div>
      )}

      {/* ==================== LENS 3: Quick Spend Check & Parallel-Universe Decisions ==================== */}
      {lens === 'decisions' && (
        <div className="animate-view-enter space-y-4">
          {onOpenQuickSpendCheck && (
            <div className="surface-card flex flex-col justify-between gap-4 rounded-2xl border-teal-200/80 p-5 sm:flex-row sm:items-center dark:border-teal-500/30">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                    这笔钱能花吗？单笔消费安全反推
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    输入预期日期与金额，3 秒算出是否会击穿安全垫、最大安全上限以及最早安全购买日期
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenQuickSpendCheck}
                className="btn-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950"
              >
                <span>立即测一笔支出</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {onOpenDecisionSandbox && (
            <div className="surface-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                    人生重大决策沙盘（平行宇宙对比）
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    不改动当前真实账本，直接对比重大决策对未来现金流与净资产的影响
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenDecisionSandbox}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <span>打开沙盘推演</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {[
                  { label: '买车 / 买房', sub: '首付 + 分期对比', icon: Car },
                  { label: '裸辞 / 降薪', sub: '空窗期现金韧性', icon: Briefcase },
                  { label: '还贷 vs 投资', sub: '闲钱最优配置 PK', icon: Scale },
                  { label: '结婚 / 育儿', sub: '家庭新增开支曲线', icon: Baby },
                  { label: '突发黑天鹅', sub: '大额支出 + 回撤', icon: Zap },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={onOpenDecisionSandbox}
                      className="btn-press flex flex-col items-start rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-left transition hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-violet-500/40"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="mt-2.5 text-xs font-bold text-zinc-900 dark:text-zinc-50">
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-[10px] text-zinc-400">{item.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== LENS 4: Reality Check-In & Desensitized Fate Share Posters ==================== */}
      {lens === 'share' && (
        <div className="animate-view-enter grid grid-cols-1 gap-4 md:grid-cols-2">
          {onOpenCheckIn && !readOnly && (
            <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    <RefreshCw className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      每月 1 分钟现实校准
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      填入今天真实账户余额，立即看见预期偏差及对未来目标的蝴蝶效应
                    </p>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-zinc-50 p-3.5 text-xs dark:bg-zinc-900/70">
                  {latestCheckIn ? (
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">{`上次校准：${latestCheckIn.date}`}</span>
                      <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {`实盘 ${fmtMoney(latestCheckIn.actualCash)}`}
                      </span>
                    </div>
                  ) : (
                    <span className="text-zinc-400">暂未记录校准，点下方 1 分钟完成首次核对</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCheckIn}
                className="btn-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <span>开始现实校准</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                    脱敏命运签 & 分享海报
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    默认隐藏真实金额，只展示暗礁倒计时、跃阶日期、裸辞续航与回流二维码
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {onOpenFateQuiz && (
                <button
                  type="button"
                  onClick={() => onOpenFateQuiz('ledger')}
                  className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>生成现金流命运签</span>
                </button>
              )}
              {onOpenPoster && (
                <button
                  type="button"
                  onClick={onOpenPoster}
                  className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-bold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <ImageDown className="h-3.5 w-3.5" />
                  <span>财务体检海报</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
