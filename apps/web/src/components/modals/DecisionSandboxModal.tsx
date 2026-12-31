import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  Briefcase,
  Car,
  CheckCircle2,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  D,
  addMonths,
  analyzeResignationWindow,
  computeSurvivalSalaryFloor,
  evaluateCareerShockScenario,
  evaluateDecisionSandbox,
  toChartNumber,
  type CareerShockKind,
  type DecisionVerdict,
  type Entry,
  type Ledger,
  type LifeDecisionSpec,
  type PrePeriod,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtDelta, fmtMoney } from '../../lib/format.js';
import { fastHash, getLedgerFingerprint, useDeferredCompute } from '../../lib/perfCache.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences } from '../../lib/preferences.js';
import { MonthPicker } from '../common/DatePicker.js';
import { ModalComputeSkeleton } from '../common/ModalLoadingState.js';

interface DecisionSandboxModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  initialKind?: LifeDecisionSpec['kind'];
  onApplyDecision: (verdict: DecisionVerdict) => void;
  onSwitchToQuickSpend?: () => void;
  onClose: () => void;
}

type DecisionPresetKind = LifeDecisionSpec['kind'];

const DECISION_TABS: Array<{
  kind: DecisionPresetKind;
  label: string;
  short: string;
  icon: typeof Car;
}> = [
  { kind: 'big_purchase', label: '买车 / 买房', short: '大额购置', icon: Car },
  { kind: 'career_break', label: '裸辞 / 降薪', short: '职业变动', icon: Briefcase },
  { kind: 'lump_sum_pk', label: '还贷 vs 投资', short: '闲钱 PK', icon: Scale },
  { kind: 'family_event', label: '结婚 / 育儿', short: '家庭大事', icon: Baby },
  { kind: 'black_swan_shock', label: '突发危机', short: '黑天鹅', icon: Zap },
];

export function DecisionSandboxModal({
  ledger,
  prePeriod,
  entries,
  initialKind = 'big_purchase',
  onApplyDecision,
  onSwitchToQuickSpend,
  onClose,
}: DecisionSandboxModalProps) {
  const { resolvedTheme, tr } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const isDark = resolvedTheme === 'dark';
  const firstMonth = prePeriod.endDate.slice(0, 7);
  const defaultActionMonth = addMonths(firstMonth, 3);

  const [kind, setKind] = useState<DecisionPresetKind>(initialKind);
  const [chartMetric, setChartMetric] = useState<'networth' | 'cash'>('cash');

  // Shared flexible inputs per decision preset (localized on open via active language!)
  const [bpTitle, setBpTitle] = useState(() => tr('购买新能源车'));
  const [bpMonth, setBpMonth] = useState(defaultActionMonth);
  const [bpPrice, setBpPrice] = useState('200000');
  const [bpDown, setBpDown] = useState('60000');
  const [bpPeriods, setBpPeriods] = useState('36');
  const [bpApr, setBpApr] = useState('3.5');

  const [cbMonth, setCbMonth] = useState(defaultActionMonth);
  const [cbMonths, setCbMonths] = useState('6');
  const [cbRatio, setCbRatio] = useState('0');
  const [cbCutLiving, setCbCutLiving] = useState('20');
  const [cbSeverance, setCbSeverance] = useState('0');
  const [cbPauseInv, setCbPauseInv] = useState(true);

  // Workplace Shock Shield controls (4 real scenarios + Survival Salary Floor!)
  const [shockPreset, setShockPreset] = useState<CareerShockKind>('layoff');
  const [cbUiMonthly, setCbUiMonthly] = useState('2000');
  const [cbUiMonths, setCbUiMonths] = useState('6');
  const [cbSelfSocial, setCbSelfSocial] = useState('1200');
  const [cbUseHf, setCbUseHf] = useState(false);
  const [cbPayCutPct, setCbPayCutPct] = useState('35');
  const [cbStudyMonths, setCbStudyMonths] = useState('4');
  const [cbRampMonths, setCbRampMonths] = useState('4');
  const [cbRampPct, setCbRampPct] = useState('45');
  const [cbPostPivotPct, setCbPostPivotPct] = useState('100');
  const [cbTransitionCost, setCbTransitionCost] = useState('4000');
  const [cbLostSharePct, setCbLostSharePct] = useState('50');

  const ledgerFp = useMemo(
    () => getLedgerFingerprint(ledger, prePeriod, entries),
    [ledger, prePeriod, entries],
  );

  const survivalKey = kind === 'career_break' ? `survival_floor:${ledgerFp}` : null;
  const { data: survivalFloor } = useDeferredCompute(survivalKey, () =>
    computeSurvivalSalaryFloor(ledger, prePeriod, entries),
  );

  const shockSpecObj = useMemo(
    () => ({
      kind: shockPreset,
      startMonth: cbMonth,
      gapMonths: Math.max(1, Number(cbMonths) || 6),
      severanceAmount: cbSeverance || '0',
      unemploymentBenefitMonthly: cbUiMonthly || '0',
      unemploymentBenefitMonths: Math.max(0, Number(cbUiMonths) || 0),
      selfPaySocialMonthly: cbSelfSocial || '0',
      payCutPct: Math.max(5, Math.min(90, Number(cbPayCutPct) || 35)),
      studyMonths: Math.max(1, Number(cbStudyMonths) || 4),
      rampMonths: Math.max(0, Number(cbRampMonths) || 4),
      rampIncomePct: Math.max(0, Math.min(100, Number(cbRampPct) || 45)),
      postPivotIncomePct: Math.max(20, Math.min(200, Number(cbPostPivotPct) || 100)),
      transitionCost: cbTransitionCost || '0',
      lostIncomeSharePct: Math.max(10, Math.min(90, Number(cbLostSharePct) || 50)),
      cutLivingPct: Math.max(0, Math.min(60, Number(cbCutLiving) || 0)),
      pauseInvestments: cbPauseInv,
      useHousingFundBuffer: cbUseHf,
    }),
    [
      shockPreset,
      cbMonth,
      cbMonths,
      cbSeverance,
      cbUiMonthly,
      cbUiMonths,
      cbSelfSocial,
      cbPayCutPct,
      cbStudyMonths,
      cbRampMonths,
      cbRampPct,
      cbPostPivotPct,
      cbTransitionCost,
      cbLostSharePct,
      cbCutLiving,
      cbPauseInv,
      cbUseHf,
    ],
  );

  const careerShockKey =
    kind === 'career_break'
      ? `career_shock:${ledgerFp}:${fastHash(JSON.stringify(shockSpecObj))}`
      : null;
  const { data: careerShockReport } = useDeferredCompute(careerShockKey, () =>
    evaluateCareerShockScenario(ledger, prePeriod, entries, shockSpecObj),
  );

  const resignGap = Math.max(1, Number(cbMonths) || 3);
  const resignCut = Math.max(0, Math.min(80, Number(cbCutLiving) || 0));
  const resignSev = cbSeverance || '0';
  const resignKey =
    kind === 'career_break'
      ? `resign:${ledgerFp}:${resignGap}:${resignSev}:${resignCut}:${cbPauseInv ? 1 : 0}`
      : null;
  const { data: resignationReport } = useDeferredCompute(resignKey, () =>
    analyzeResignationWindow(ledger, prePeriod, entries, {
      gapMonths: resignGap,
      severanceAmount: resignSev,
      cutLivingPct: resignCut,
      pauseInvestments: cbPauseInv,
    }),
  );

  const [pkMonth, setPkMonth] = useState(defaultActionMonth);
  const [pkCash, setPkCash] = useState('100000');
  const [pkInvRate, setPkInvRate] = useState('7.5');
  const [pkDebtRate, setPkDebtRate] = useState('3.6');

  const [famTitle, setFamTitle] = useState(() => tr('迎接新生命'));
  const [famMonth, setFamMonth] = useState(addMonths(firstMonth, 6));
  const [famInit, setFamInit] = useState('30000');
  const [famMonthly, setFamMonthly] = useState('3500');
  const [famDuration, setFamDuration] = useState('36');

  const [shkMonth, setShkMonth] = useState(addMonths(firstMonth, 2));
  const [shkExpense, setShkExpense] = useState('50000');
  const [shkDrop, setShkDrop] = useState('-25');

  const spec: LifeDecisionSpec = useMemo(() => {
    if (kind === 'big_purchase') {
      return {
        kind: 'big_purchase',
        title: bpTitle.trim() || '大额购置',
        purchaseMonth: bpMonth,
        totalPrice: bpPrice || '0',
        downPayment: bpDown || '0',
        loanPeriods: Math.max(0, Number(bpPeriods) || 0),
        annualRatePct: bpApr || '0',
      };
    }
    if (kind === 'career_break') {
      const r = Math.max(0, Math.min(100, Number(cbRatio) || 0));
      return {
        kind: 'career_break',
        title: r === 0 ? `裸辞休息 ${cbMonths} 个月` : `降薪至 ${r}%（${cbMonths} 个月）`,
        startMonth: cbMonth,
        durationMonths: Math.max(1, Number(cbMonths) || 1),
        incomeRatioPct: r,
        cutLivingPct: Math.max(0, Math.min(90, Number(cbCutLiving) || 0)),
        severanceAmount: cbSeverance || '0',
        pauseInvestments: cbPauseInv,
      };
    }
    if (kind === 'lump_sum_pk') {
      return {
        kind: 'lump_sum_pk',
        title: '闲钱提前还贷 vs 复利投资',
        actionMonth: pkMonth,
        spareCash: pkCash || '0',
        investReturnPct: pkInvRate || '7',
        debtRatePct: pkDebtRate || '3.5',
      };
    }
    if (kind === 'family_event') {
      return {
        kind: 'family_event',
        title: famTitle.trim() || '家庭大事',
        startMonth: famMonth,
        initialCost: famInit || '0',
        monthlyAddedCost: famMonthly || '0',
        durationMonths: Math.max(1, Number(famDuration) || 12),
      };
    }
    return {
      kind: 'black_swan_shock',
      title: '突发医疗/资产冲击',
      shockMonth: shkMonth,
      shockExpense: shkExpense || '0',
      marketDropPct: shkDrop || '0',
    };
  }, [
    kind,
    bpTitle,
    bpMonth,
    bpPrice,
    bpDown,
    bpPeriods,
    bpApr,
    cbMonth,
    cbMonths,
    cbRatio,
    cbCutLiving,
    pkMonth,
    pkCash,
    pkInvRate,
    pkDebtRate,
    famTitle,
    famMonth,
    famInit,
    famMonthly,
    famDuration,
    shkMonth,
    shkExpense,
    shkDrop,
  ]);

  const verdictKey = useMemo(
    () => `sandbox:${ledgerFp}:${fastHash(JSON.stringify(spec))}`,
    [ledgerFp, spec],
  );
  const { data: verdict } = useDeferredCompute(verdictKey, () =>
    evaluateDecisionSandbox(ledger, prePeriod, entries, spec),
  );

  const chartData = useMemo(
    () =>
      (verdict?.overlaySeries ?? []).map((pt) => ({
        shortLabel: pt.periodIndex === 0 ? '过渡' : `${pt.periodIndex}月`,
        label: pt.label,
        base: toChartNumber(chartMetric === 'cash' ? pt.baseCash : pt.baseNetWorth),
        decision: toChartNumber(chartMetric === 'cash' ? pt.decisionCash : pt.decisionNetWorth),
        alt: pt.altNetWorth ? toChartNumber(pt.altNetWorth) : undefined,
      })),
    [verdict, chartMetric],
  );

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';

  const toneStyles =
    verdict?.verdictTone === 'safe'
      ? {
          wrap: 'border-teal-200/80 bg-teal-50/70 text-teal-900 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-200',
          icon: CheckCircle2,
          lineColor: isDark ? '#2DD4BF' : '#0F766E',
        }
      : verdict?.verdictTone === 'caution'
        ? {
            wrap: 'border-amber-200/80 bg-amber-50/70 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
            icon: AlertTriangle,
            lineColor: isDark ? '#FBBF24' : '#D97706',
          }
        : {
            wrap: 'border-rose-200/80 bg-rose-50/80 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200',
            icon: ShieldAlert,
            lineColor: isDark ? '#FB7185' : '#DC2626',
          };
  const ToneIcon = toneStyles.icon;

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[920px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  人生重大决策沙盘 · 平行宇宙对比
                </h3>
                <p className="text-[11px] text-zinc-400">
                  在不动真实账本的前提下，1 秒测清任何重大决策对未来现金流与净资产的真实影响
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
          {onSwitchToQuickSpend && (
            <div className="grid grid-cols-2 gap-1 border-b border-zinc-100 bg-zinc-50/75 px-4 py-1.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <button
                type="button"
                onClick={onSwitchToQuickSpend}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-white/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                <span className="truncate">刷卡/分期能花吗</span>
              </button>
              <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="truncate">买车/裸辞/大额沙盘</span>
              </div>
            </div>
          )}
        </div>

        {/* 5 Preset Tabs */}
        <div className="scroll-rail flex gap-1.5 overflow-x-auto border-b border-zinc-100 bg-zinc-50/70 px-5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
          {DECISION_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = kind === tab.kind;
            return (
              <button
                key={tab.kind}
                type="button"
                onClick={() => {
                  setKind(tab.kind);
                  if (tab.kind === 'lump_sum_pk') setChartMetric('networth');
                }}
                className={`btn-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Dynamic Inputs Panel */}
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            {kind === 'big_purchase' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                <label className="col-span-2 block">
                  <span className="text-[11px] text-zinc-500">购置项目</span>
                  <input
                    type="text"
                    value={bpTitle}
                    onChange={(e) => setBpTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div className="block">
                  <span className="text-[11px] text-zinc-500">购置月份</span>
                  <MonthPicker
                    size="sm"
                    value={bpMonth}
                    onChange={setBpMonth}
                    className="mt-1 w-full"
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">总价 (¥)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={bpPrice}
                    onChange={(e) => setBpPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">首付 (¥ · 全款填总价)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={bpDown}
                    onChange={(e) => setBpDown(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">贷(期)</span>
                    <input
                      type="number"
                      min={0}
                      max={360}
                      value={bpPeriods}
                      onChange={(e) => setBpPeriods(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">利率%</span>
                    <input
                      type="number"
                      step="0.1"
                      value={bpApr}
                      onChange={(e) => setBpApr(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                </div>
              </div>
            )}

            {kind === 'career_break' && (
              <div className="space-y-3">
                {/* Survival Salary Floor Anchor Banner (Instant Psychological Relief!) */}
                {survivalFloor && D(survivalFloor.currentSurvivalFloor).gt(0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-[11px] tabular-nums dark:border-emerald-500/30 dark:bg-emerald-500/10">
                    <div className="space-y-0.5">
                      <div className="font-bold text-emerald-950 dark:text-emerald-200">
                        {survivalFloor.hasDebtDrop
                          ? `你的保命最低月薪红线：当前 ${fmtMoney(survivalFloor.currentSurvivalFloor)} → 清债后仅需 ${fmtMoney(survivalFloor.postDebtSurvivalFloor)}`
                          : `你的保命最低月薪红线：${fmtMoney(survivalFloor.currentSurvivalFloor)} / 月`}
                      </div>
                      <div className="text-emerald-800/85 dark:text-emerald-300/85">
                        {survivalFloor.hasDebtDrop && survivalFloor.postDebtFloorRatioPct !== null
                          ? `清债后哪怕被迫降薪换岗，只要税后拿到当前薪资的 ${survivalFloor.postDebtFloorRatioPct}% 就能稳稳活下去、不抽干存款`
                          : '覆盖房租、基本生活与必还月供的最低到手线——看清底线，就不必被未知焦虑绑架'}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4 Workplace Shock Scenario Tabs */}
                <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-white/85 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-100">
                      职场抗冲击实算（4 剧本）
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'layoff' as const, label: '突然被裁 (N+1+失业金)' },
                          { id: 'pay_cut' as const, label: 'AI/结构降薪' },
                          { id: 'ai_pivot_jcurve' as const, label: 'AI转型 J 型曲线' },
                          { id: 'single_pillar_loss' as const, label: '家庭单支柱失速' },
                        ]
                      ).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => setShockPreset(sc.id)}
                          className={`btn-press rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                            shockPreset === sc.id
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Workplace Shock Runway Verdict Strip */}
                  {careerShockReport && (
                    <div
                      className={`rounded-xl px-3 py-2.5 text-[11px] tabular-nums space-y-1 ${
                        careerShockReport.survivesWithoutGap
                          ? 'bg-teal-50/85 text-teal-900 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-200 dark:ring-teal-500/35'
                          : 'bg-amber-50/90 text-amber-950 ring-1 ring-amber-200/85 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/35'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                        <span>
                          {careerShockReport.survivesWithoutGap
                            ? `安全穿越冲击 · 全程不断流（最低仍余 ${fmtMoney(careerShockReport.minCashDuringHorizon)}）`
                            : `当前账本可稳扛 ${careerShockReport.runwayDays} 天（约 ${careerShockReport.runwayMonths} 个月）· ${careerShockReport.firstZeroDate ?? ''} 见底`}
                        </span>
                        {careerShockReport.hemorrhageKitExtraDays > 0 && (
                          <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-zinc-900/70 dark:text-teal-300">
                            {`止血三件套多撑 +${careerShockReport.hemorrhageKitExtraDays} 天`}
                          </span>
                        )}
                      </div>
                      <div className="opacity-85">
                        {careerShockReport.survivesWithoutGap
                          ? `冲击期月均现金流 ${fmtDelta(careerShockReport.avgMonthlyNetDuringShock)} · 期末净资产影响 ${fmtDelta(careerShockReport.endingNetWorthDelta)}`
                          : `冲击期月均失血 ${fmtDelta(careerShockReport.avgMonthlyNetDuringShock)} · 补足 ${fmtMoney(careerShockReport.cashRequiredToSurvive)} 缓冲即可彻底不断流`}
                      </div>
                    </div>
                  )}

                  {/* Tailored Controls per Shock Preset */}
                  {shockPreset === 'layoff' && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">失业保险金 (¥/月)</span>
                        <input
                          type="number"
                          min={0}
                          value={cbUiMonthly}
                          onChange={(e) => setCbUiMonthly(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">领取失业金月数</span>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={cbUiMonths}
                          onChange={(e) => setCbUiMonths(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">自缴医保社保 (¥/月)</span>
                        <input
                          type="number"
                          min={0}
                          value={cbSelfSocial}
                          onChange={(e) => setCbSelfSocial(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <div className="flex items-end pb-1">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                          <input
                            type="checkbox"
                            checked={cbUseHf}
                            onChange={(e) => setCbUseHf(e.target.checked)}
                            className="h-3.5 w-3.5 accent-teal-600"
                          />
                          <span>动用公积金兜底</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {shockPreset === 'pay_cut' && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="text-zinc-500">永久结构性降薪幅度：</span>
                      {['20', '35', '50'].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            setCbPayCutPct(pct);
                            setCbRatio(String(100 - Number(pct)));
                          }}
                          className={`btn-press rounded-lg px-2.5 py-1 font-bold tabular-nums ${
                            cbPayCutPct === pct
                              ? 'bg-rose-600 text-white'
                              : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {`降薪 -${pct}%`}
                        </button>
                      ))}
                    </div>
                  )}

                  {shockPreset === 'ai_pivot_jcurve' && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">脱产学习 (月)</span>
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={cbStudyMonths}
                          onChange={(e) => setCbStudyMonths(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">爬坡期 (月)</span>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={cbRampMonths}
                          onChange={(e) => setCbRampMonths(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">爬坡收入 %</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={cbRampPct}
                          onChange={(e) => setCbRampPct(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">转型后收入 %</span>
                        <input
                          type="number"
                          min={30}
                          max={200}
                          value={cbPostPivotPct}
                          onChange={(e) => setCbPostPivotPct(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">学习/设备投入</span>
                        <input
                          type="number"
                          min={0}
                          value={cbTransitionCost}
                          onChange={(e) => setCbTransitionCost(e.target.value)}
                          className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    </div>
                  )}

                  {shockPreset === 'single_pillar_loss' && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="text-zinc-500">单方停薪占家庭月收入比例：</span>
                      {['30', '50', '70'].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setCbLostSharePct(pct)}
                          className={`btn-press rounded-lg px-2.5 py-1 font-bold tabular-nums ${
                            cbLostSharePct === pct
                              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                              : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {`失去 ${pct}% 收入`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Auto-Solved Earliest Safe Resignation Window Banner */}
                {resignationReport && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-[11px] tabular-nums ${
                      resignationReport.canResignNow
                        ? 'bg-teal-50/90 text-teal-900 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-200 dark:ring-teal-500/35'
                        : resignationReport.earliestSafeMonthKey
                          ? 'bg-sky-50/90 text-sky-900 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:ring-sky-500/35'
                          : 'bg-amber-50/90 text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/35'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-bold">
                        {resignationReport.canResignNow
                          ? `现在即可安全离职 · 扛住 ${resignationReport.gapMonths} 个月空窗（最低仍余 ${fmtMoney(resignationReport.nowMinCashDuringGap)}）`
                          : resignationReport.earliestSafeMonthKey
                            ? `最早安全离职窗口：${resignationReport.earliestSafeMonthKey}${
                                resignationReport.earliestSafeAge !== null
                                  ? ` (${resignationReport.earliestSafeAge}岁)`
                                  : ''
                              } · 第 ${resignationReport.earliestSafePeriodIndex} 月`
                            : `未来扫描期内暂无法仅靠现金扛住 ${resignationReport.gapMonths} 个月空窗`}
                      </div>
                      <div className="opacity-85">
                        {resignationReport.canResignNow
                          ? `当月手头现金可覆盖连续 ${resignationReport.gapMonths} 个月无薪开销且全程不断流`
                          : resignationReport.earliestSafeMonthKey
                            ? `若立刻离职还差 ${fmtMoney(resignationReport.nowShortfall)} 缓冲；到 ${resignationReport.earliestSafeMonthKey} 手头将有 ${fmtMoney(resignationReport.cashAtDeparture ?? '0')}，全程不断流`
                            : `若今日离职空窗 ${resignationReport.gapMonths} 个月，现金缺口约 ${fmtMoney(resignationReport.nowShortfall)}，可勾选 N+1 赔偿或降低开支`}
                      </div>
                    </div>
                    {resignationReport.earliestSafeMonthKey &&
                      cbMonth !== resignationReport.earliestSafeMonthKey && (
                        <button
                          type="button"
                          onClick={() => {
                            setCbMonth(resignationReport.earliestSafeMonthKey!);
                            setCbRatio('0');
                          }}
                          className="btn-press shrink-0 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                        >
                          填入该月验证
                        </button>
                      )}
                  </div>
                )}

                {/* Quick Gap Duration & Severance Chips */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-zinc-400">空窗目标：</span>
                    {[
                      { m: '3', label: '3个月换工作' },
                      { m: '6', label: '6个月休整' },
                      { m: '12', label: '12个月 Gap' },
                    ].map((opt) => (
                      <button
                        key={opt.m}
                        type="button"
                        onClick={() => setCbMonths(opt.m)}
                        className={`btn-press rounded-lg px-2 py-0.5 font-semibold transition ${
                          cbMonths === opt.m
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCbSeverance('0')}
                      className={`btn-press rounded-lg px-2 py-0.5 font-medium ${
                        D(cbSeverance || '0').lte(0)
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                      }`}
                    >
                      主动裸辞
                    </button>
                    {resignationReport && D(resignationReport.monthlySalaryEstimate).gt(0) && (
                      <button
                        type="button"
                        onClick={() =>
                          setCbSeverance(
                            D(resignationReport.monthlySalaryEstimate).mul(2).toFixed(0),
                          )
                        }
                        className={`btn-press rounded-lg px-2 py-0.5 font-medium ${
                          D(cbSeverance || '0').gt(0)
                            ? 'bg-teal-600 text-white'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        含 N+1 赔偿
                      </button>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-medium text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700">
                      <input
                        type="checkbox"
                        checked={cbPauseInv}
                        onChange={(e) => setCbPauseInv(e.target.checked)}
                        className="h-3 w-3 accent-teal-600"
                      />
                      <span>空窗期暂停定投</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="block">
                    <span className="text-[11px] text-zinc-500">离职起始月</span>
                    <MonthPicker
                      size="sm"
                      value={cbMonth}
                      onChange={setCbMonth}
                      className="mt-1 w-full"
                    />
                  </div>
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">空窗月数</span>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={cbMonths}
                      onChange={(e) => setCbMonths(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">离职补偿 / N+1</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={cbSeverance}
                      onChange={(e) => setCbSeverance(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">期间收入保留 %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={cbRatio}
                      onChange={(e) => setCbRatio(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-zinc-500">非房租开支缩减 %</span>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={cbCutLiving}
                      onChange={(e) => setCbCutLiving(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                </div>
              </div>
            )}

            {kind === 'lump_sum_pk' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="block">
                  <span className="text-[11px] text-zinc-500">操作月份</span>
                  <MonthPicker
                    size="sm"
                    value={pkMonth}
                    onChange={setPkMonth}
                    className="mt-1 w-full"
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">可用闲钱金额 (¥)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={pkCash}
                    onChange={(e) => setPkCash(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">方案 A：贷款利率 %</span>
                  <input
                    type="number"
                    step="0.1"
                    value={pkDebtRate}
                    onChange={(e) => setPkDebtRate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">方案 B：投资预期年化 %</span>
                  <input
                    type="number"
                    step="0.1"
                    value={pkInvRate}
                    onChange={(e) => setPkInvRate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>
            )}

            {kind === 'family_event' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <label className="block">
                  <span className="text-[11px] text-zinc-500">事件名称</span>
                  <input
                    type="text"
                    value={famTitle}
                    onChange={(e) => setFamTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <div className="block">
                  <span className="text-[11px] text-zinc-500">起始月份</span>
                  <MonthPicker
                    size="sm"
                    value={famMonth}
                    onChange={setFamMonth}
                    className="mt-1 w-full"
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">初期一次性支出 (¥)</span>
                  <input
                    type="number"
                    value={famInit}
                    onChange={(e) => setFamInit(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">新增月度支出 (¥)</span>
                  <input
                    type="number"
                    value={famMonthly}
                    onChange={(e) => setFamMonthly(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">持续月数</span>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={famDuration}
                    onChange={(e) => setFamDuration(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>
            )}

            {kind === 'black_swan_shock' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="block">
                  <span className="text-[11px] text-zinc-500">突发月份</span>
                  <MonthPicker
                    size="sm"
                    value={shkMonth}
                    onChange={setShkMonth}
                    className="mt-1 w-full"
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">突发大额现金支出 (¥)</span>
                  <input
                    type="number"
                    value={shkExpense}
                    onChange={(e) => setShkExpense(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-zinc-500">同步投资市场暴跌 (%)</span>
                  <input
                    type="number"
                    step="5"
                    value={shkDrop}
                    onChange={(e) => setShkDrop(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Cold, Factual Verdict Banner */}
          {!verdict ? (
            <ModalComputeSkeleton label="正在推演平行宇宙现金流与净资产对比..." />
          ) : (
            <>
          <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 ${toneStyles.wrap}`}>
            <div className="flex items-center gap-2 font-semibold">
              <ToneIcon className="h-4 w-4 shrink-0" />
              <span>{verdict.headline}</span>
            </div>
            {verdict.goalMonthsDelta !== null && verdict.goalMonthsDelta !== 0 && (
              <span className="rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-bold text-zinc-900 tabular-nums dark:bg-zinc-900/70 dark:text-zinc-100">
                投资目标{verdict.goalMonthsDelta > 0 ? `推迟 ${verdict.goalMonthsDelta} 个月` : `提前 ${Math.abs(verdict.goalMonthsDelta)} 个月`}
              </span>
            )}
          </div>

          {/* PK Head-to-Head Card when in lump_sum_pk mode */}
          {verdict.pkComparison && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div
                className={`rounded-xl border p-3.5 tabular-nums ${
                  verdict.pkComparison.winner === 'A'
                    ? 'border-teal-300 bg-teal-50/50 dark:border-teal-500/40 dark:bg-teal-500/10'
                    : 'border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {verdict.pkComparison.optionALabel}
                  </span>
                  {verdict.pkComparison.winner === 'A' && (
                    <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {`领先 +${fmtCompactMoney(verdict.pkComparison.winnerAdvantage)}`}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
                  {`期末净资产 ${fmtMoney(verdict.pkComparison.optionAFinalNetWorth)}`}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  {`全程最低可花 ${fmtMoney(verdict.pkComparison.optionAMinAvail)}`}
                </div>
              </div>

              <div
                className={`rounded-xl border p-3.5 tabular-nums ${
                  verdict.pkComparison.winner === 'B'
                    ? 'border-violet-300 bg-violet-50/50 dark:border-violet-500/40 dark:bg-violet-500/10'
                    : 'border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {verdict.pkComparison.optionBLabel}
                  </span>
                  {verdict.pkComparison.winner === 'B' && (
                    <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {`领先 +${fmtCompactMoney(verdict.pkComparison.winnerAdvantage)}`}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
                  {`期末净资产 ${fmtMoney(verdict.pkComparison.optionBFinalNetWorth)}`}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  {`全程最低可花 ${fmtMoney(verdict.pkComparison.optionBMinAvail)}`}
                </div>
              </div>
            </div>
          )}

          {/* 3-Metric Delta Strip */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 tabular-nums">
            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="text-[11px] text-zinc-400">最低可花余额（斩杀线）</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {fmtMoney(verdict.minAvailAfter)}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    D(verdict.minAvailDelta).gte(0)
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {fmtDelta(verdict.minAvailDelta)}
                </span>
              </div>
              <div className="mt-0.5 text-[10px] text-zinc-400">
                {`原轨迹 ${fmtMoney(verdict.minAvailBefore)}`}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="text-[11px] text-zinc-400">期末总净资产</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {fmtMoney(verdict.finalNetWorthAfter)}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    D(verdict.finalNetWorthDelta).gte(0)
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {fmtDelta(verdict.finalNetWorthDelta)}
                </span>
              </div>
              <div className="mt-0.5 text-[10px] text-zinc-400">
                {`原轨迹 ${fmtMoney(verdict.finalNetWorthBefore)}`}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="text-[11px] text-zinc-400">资金链穿底检测</div>
              <div className="mt-1 text-sm font-bold">
                {verdict.breachesZeroAfter ? (
                  <span className="text-rose-600 dark:text-rose-400">
                    {`⚠️ ${verdict.firstBreachDateAfter} 穿底`}
                  </span>
                ) : (
                  <span className="text-teal-700 dark:text-teal-400">全程不穿底</span>
                )}
              </div>
              <div className="mt-0.5 text-[10px] text-zinc-400">
                {`推演周期 ${ledger.horizonMonths} 个月`}
              </div>
            </div>
          </div>

          {/* Parallel-Universe Overlay Chart */}
          <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[2px] w-3.5 border-t-2 border-dashed border-zinc-400" />
                  原轨迹
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                  <span
                    className="h-[2.5px] w-3.5 rounded-full"
                    style={{ backgroundColor: kind === 'lump_sum_pk' ? '#8b5cf6' : toneStyles.lineColor }}
                  />
                  {kind === 'lump_sum_pk' ? '方案 B（投资）' : '决策后轨迹'}
                </span>
                {kind === 'lump_sum_pk' && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700 dark:text-teal-400">
                    <span className="h-[2px] w-3.5 rounded-full bg-teal-500" />
                    方案 A（还贷）
                  </span>
                )}
              </div>

              <div className="flex rounded-lg bg-zinc-100 p-0.5 text-[11px] dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setChartMetric('cash')}
                  className={`rounded-md px-2 py-0.5 font-medium transition ${
                    chartMetric === 'cash'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-zinc-500'
                  }`}
                >
                  现金余额
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('networth')}
                  className={`rounded-md px-2 py-0.5 font-medium transition ${
                    chartMetric === 'networth'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-zinc-500'
                  }`}
                >
                  总净资产
                </button>
              </div>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer>
                <ComposedChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="shortLabel"
                    minTickGap={28}
                    interval="preserveStartEnd"
                    tick={{ fontSize: 10, fill: axisColor }}
                    tickLine={false}
                    axisLine={{ stroke: gridStroke }}
                  />
                  <YAxis
                    tickFormatter={(v) => fmtCompactMoney(v)}
                    tick={{ fontSize: 10, fill: axisColor }}
                    tickLine={false}
                    axisLine={false}
                    width={62}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload as (typeof chartData)[number];
                      return (
                        <div className="surface-elevated rounded-xl p-2.5 text-[11px] tabular-nums space-y-1">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100">{pt.label}</div>
                          <div className="flex justify-between gap-4 text-zinc-400">
                            <span>原轨迹</span>
                            <span>{fmtMoney(pt.base)}</span>
                          </div>
                          <div className="flex justify-between gap-4 font-bold text-zinc-900 dark:text-zinc-50">
                            <span>{kind === 'lump_sum_pk' ? '方案 B (投资)' : '决策后'}</span>
                            <span>{fmtMoney(pt.decision)}</span>
                          </div>
                          {pt.alt !== undefined && (
                            <div className="flex justify-between gap-4 font-semibold text-teal-700 dark:text-teal-400">
                              <span>方案 A (还贷)</span>
                              <span>{fmtMoney(pt.alt)}</span>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="base"
                    stroke={isDark ? '#71717A' : '#A1A1AA'}
                    strokeWidth={1.7}
                    strokeDasharray="5 4"
                    dot={false}
                    isAnimationActive={false}
                  />
                  {kind === 'lump_sum_pk' && (
                    <Line
                      type="monotone"
                      dataKey="alt"
                      stroke={isDark ? '#2DD4BF' : '#0F766E'}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="decision"
                    stroke={kind === 'lump_sum_pk' ? '#8B5CF6' : toneStyles.lineColor}
                    strokeWidth={2.4}
                    dot={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <span className="hidden text-[11px] text-zinc-400 sm:inline">
            写入后仍支持 Ctrl+Z 一键撤销
          </span>
          <div className="flex w-full justify-end gap-2 sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="btn-press rounded-xl px-4 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              仅测算，不改动账本
            </button>
            <button
              type="button"
              disabled={!verdict}
              onClick={() => {
                if (!verdict) return;
                onApplyDecision(verdict);
                onClose();
              }}
              className="btn-press rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              正式写入我的账本
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
