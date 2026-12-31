import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  GitBranch,
  Landmark,
  LifeBuoy,
  Plus,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  D,
  addMonths,
  analyzeKillLineAndRescue,
  normalizeFinancingOfferQuote,
  toChartNumber,
  type Entry,
  type FinancingQuoteMode,
  type HousingFundBufferConfig,
  type Ledger,
  type LiquidAssetBufferItem,
  type LiquidityPoolConfig,
  type PrePeriod,
  type RealFinancingOffer,
  type RescueTargetLevel,
} from '@yuliu/shared';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { fastHash, getLedgerFingerprint, useDeferredCompute } from '../../lib/perfCache.js';
import { usePreferences } from '../../lib/preferences.js';
import { DatePicker, MonthPicker } from '../common/DatePicker.js';
import { ModalComputeSkeleton } from '../common/ModalLoadingState.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { SegmentedTabs } from '../common/SegmentedTabs.js';

type RescueTab = 'pool' | 'ideal' | 'real';

interface KillLineRescueModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  readOnly?: boolean;
  onSavePool?: (pool: LiquidityPoolConfig) => void;
  onApplyEntries?: (
    entriesToCreate: Array<
      Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>
    >,
    mode: 'commit' | 'choice',
  ) => void;
  onJumpToDate?: (date: string) => void;
  onClose: () => void;
}

const DEFAULT_HF: HousingFundBufferConfig = {
  enabled: false,
  withdrawableBalance: '',
  monthlyAccrual: '',
  cadence: 'once',
  maxPerWithdrawal: null,
  earliestDate: null,
};

function makeEmptyRealOffer(
  idx: number,
  drawdownDate: string,
  firstMonthKey: string,
  paydayDay: number,
): RealFinancingOffer {
  const nextMo = addMonths(drawdownDate.slice(0, 7), 1);
  return {
    id: `offer-${Date.now().toString(36)}-${idx}`,
    name: '',
    enabled: true,
    principal: '',
    periods: 12,
    quoteMode: 'apr',
    aprPct: '7.2',
    monthlyPer10k: '866.19',
    monthlyFeePct: '0.45',
    repaymentMethod: 'equal_installment',
    drawdownDate,
    firstPaymentMonth: nextMo < firstMonthKey ? firstMonthKey : nextMo,
    paymentDayOfMonth: paydayDay,
    allowEarlySettlement: true,
    earlyPenaltyPct: '0',
  };
}

export function KillLineRescueModal({
  ledger,
  prePeriod,
  entries,
  readOnly = false,
  onSavePool,
  onApplyEntries,
  onJumpToDate,
  onClose,
}: KillLineRescueModalProps) {
  const { resolvedTheme, currencySymbol } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const firstMonthKey = prePeriod.endDate.slice(0, 7);

  // Local editable LiquidityPoolConfig synced to ledger on demand
  const [pool, setPool] = useState<LiquidityPoolConfig>(() => ({
    killLineMode: ledger.liquidityPool?.killLineMode,
    customKillLineFloor: ledger.liquidityPool?.customKillLineFloor ?? '0',
    housingFund: ledger.liquidityPool?.housingFund
      ? { ...DEFAULT_HF, ...ledger.liquidityPool.housingFund }
      : { ...DEFAULT_HF },
    liquidAssets: ledger.liquidityPool?.liquidAssets
      ? ledger.liquidityPool.liquidAssets.map((a) => ({ ...a }))
      : [],
    pauseDcaDuringShortfall: Boolean(ledger.liquidityPool?.pauseDcaDuringShortfall),
    realOffers: ledger.liquidityPool?.realOffers
      ? ledger.liquidityPool.realOffers.map((o) => ({ ...o }))
      : [],
  }));

  const [targetLevel, setTargetLevel] = useState<RescueTargetLevel>('kill_line');
  const [idealAprPct, setIdealAprPct] = useState('6.0');
  const [idealDrawdownDate, setIdealDrawdownDate] = useState<string>('');
  const [activateHf, setActivateHf] = useState<boolean>(() =>
    Boolean(ledger.liquidityPool?.housingFund?.enabled),
  );
  const [activateAssets, setActivateAssets] = useState<boolean>(() =>
    Boolean(ledger.liquidityPool?.liquidAssets?.some((a) => a.enabled)),
  );
  const [activatePauseDca, setActivatePauseDca] = useState<boolean>(() =>
    Boolean(ledger.liquidityPool?.pauseDcaDuringShortfall),
  );

  const hasInvestments = useMemo(
    () => entries.some((e) => e.isActive && e.kind === 'investment'),
    [entries],
  );

  const rescueKey = useMemo(() => {
    const fp = getLedgerFingerprint(ledger, prePeriod, entries);
    const optSig = fastHash(
      JSON.stringify({
        pool,
        targetLevel,
        idealDrawdownDate,
        idealAprPct,
        activateHf,
        activateAssets,
        activatePauseDca,
      }),
    );
    return `rescue:${fp}:${optSig}`;
  }, [
    ledger,
    prePeriod,
    entries,
    pool,
    targetLevel,
    idealDrawdownDate,
    idealAprPct,
    activateHf,
    activateAssets,
    activatePauseDca,
  ]);

  const { data: report } = useDeferredCompute(rescueKey, () =>
    analyzeKillLineAndRescue(ledger, prePeriod, entries, {
      pool,
      targetLevel,
      idealDrawdownDate: idealDrawdownDate || undefined,
      idealAprPct,
      activateHousingFund: activateHf,
      activateLiquidAssets: activateAssets,
      activatePauseDca,
      realOffers: pool.realOffers,
    }),
  );

  const diagnosis = report?.diagnosis ?? null;
  const ownBuffer = report?.ownBuffer ?? null;
  const idealMatrix = report?.idealMatrix ?? null;
  const realEval = report?.realEval ?? null;
  const overlaySeries = report?.overlaySeries ?? [];

  const [tab, setTab] = useState<RescueTab>(() => {
    if ((ledger.liquidityPool?.realOffers ?? []).some((o) => o.enabled && D(o.principal || '0').gt(0))) {
      return 'real';
    }
    return 'pool';
  });
  const autoTabSetRef = useRef(false);
  useEffect(() => {
    if (autoTabSetRef.current || !diagnosis) return;
    autoTabSetRef.current = true;
    if (
      !(ledger.liquidityPool?.realOffers ?? []).some((o) => o.enabled && D(o.principal || '0').gt(0)) &&
      (diagnosis.breachesKillLine || diagnosis.breachesReserve)
    ) {
      setTab('ideal');
    }
  }, [diagnosis, ledger.liquidityPool]);

  const persistPool = (next: LiquidityPoolConfig) => {
    setPool(next);
    if (!readOnly && onSavePool) {
      onSavePool(next);
    }
  };

  const updateHousingFund = (patch: Partial<HousingFundBufferConfig>) => {
    const nextHf: HousingFundBufferConfig = {
      ...(pool.housingFund ?? DEFAULT_HF),
      ...patch,
    };
    const nextPool = { ...pool, housingFund: nextHf };
    if (patch.enabled !== undefined) setActivateHf(patch.enabled);
    persistPool(nextPool);
  };

  const addLiquidAsset = () => {
    const item: LiquidAssetBufferItem = {
      id: `la-${Date.now().toString(36)}`,
      name: '',
      amount: '',
      haircutPct: 100,
      availableDate: diagnosis?.recommendedDrawdownDate ?? ledger.startDate,
      enabled: true,
    };
    setActivateAssets(true);
    persistPool({ ...pool, liquidAssets: [...(pool.liquidAssets ?? []), item] });
  };

  const updateLiquidAsset = (id: string, patch: Partial<LiquidAssetBufferItem>) => {
    const next = (pool.liquidAssets ?? []).map((a) => (a.id === id ? { ...a, ...patch } : a));
    persistPool({ ...pool, liquidAssets: next });
  };

  const removeLiquidAsset = (id: string) => {
    const next = (pool.liquidAssets ?? []).filter((a) => a.id !== id);
    persistPool({ ...pool, liquidAssets: next });
  };

  const ensureAtLeastOneRealOffer = () => {
    if ((pool.realOffers ?? []).length > 0) return;
    const offer = makeEmptyRealOffer(
      0,
      idealDrawdownDate || diagnosis?.recommendedDrawdownDate || ledger.startDate,
      firstMonthKey,
      ledger.paydayDay,
    );
    persistPool({ ...pool, realOffers: [offer] });
  };

  const addRealOffer = () => {
    const list = pool.realOffers ?? [];
    if (list.length >= 2) return;
    const offer = makeEmptyRealOffer(
      list.length,
      idealDrawdownDate || diagnosis?.recommendedDrawdownDate || ledger.startDate,
      firstMonthKey,
      ledger.paydayDay,
    );
    persistPool({ ...pool, realOffers: [...list, offer] });
  };

  const updateRealOffer = (id: string, patch: Partial<RealFinancingOffer>) => {
    const next = (pool.realOffers ?? []).map((o) => {
      if (o.id !== id) return o;
      const merged = { ...o, ...patch };
      // Keep firstPaymentMonth synced when drawdownDate shifts
      if (patch.drawdownDate && patch.drawdownDate !== o.drawdownDate && !patch.firstPaymentMonth) {
        const nextMo = addMonths(patch.drawdownDate.slice(0, 7), 1);
        merged.firstPaymentMonth = nextMo < firstMonthKey ? firstMonthKey : nextMo;
      }
      return merged;
    });
    persistPool({ ...pool, realOffers: next });
  };

  const removeRealOffer = (id: string) => {
    const next = (pool.realOffers ?? []).filter((o) => o.id !== id);
    persistPool({ ...pool, realOffers: next });
  };

  const loadIdealIntoReal = (suggested: RealFinancingOffer) => {
    const copy: RealFinancingOffer = {
      ...suggested,
      id: `offer-${Date.now().toString(36)}`,
      name: '',
    };
    const existing = pool.realOffers ?? [];
    const nextOffers = existing.length <= 1 ? [copy] : [copy, existing[1]];
    persistPool({ ...pool, realOffers: nextOffers });
    setTab('real');
  };

  // Assemble ready-to-persist entries (own buffers + active real offers)
  const persistableEntries = useMemo(() => {
    if (!ownBuffer || !realEval) return [];
    const list: Array<
      Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>
    > = [];
    for (const syn of ownBuffer.syntheticEntries) {
      list.push({
        kind: syn.kind,
        name: syn.name,
        source: syn.source,
        isActive: true,
        confirmedStatus: 'assumed',
        branchMode: 'certain',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: syn.notes,
        payload: syn.payload,
      });
    }
    for (const fin of realEval.financingEntryInputs) {
      list.push(fin);
    }
    return list;
  }, [ownBuffer, realEval]);

  const handleApply = (mode: 'commit' | 'choice') => {
    if (!onApplyEntries || persistableEntries.length === 0 || readOnly) return;
    const prepared = persistableEntries.map((item) =>
      mode === 'choice'
        ? {
            ...item,
            branchMode: 'choice' as const,
            probability: 50,
            confirmedStatus: 'assumed' as const,
            altAmount: '0',
          }
        : {
            ...item,
            branchMode: 'certain' as const,
            probability: 100,
            confirmedStatus: 'confirmed' as const,
            altAmount: null,
          },
    );
    onApplyEntries(prepared, mode);
    onClose();
  };

  const chartData = useMemo(
    () =>
      overlaySeries.slice(0, Math.min(overlaySeries.length, 37)).map((pt) => ({
        shortLabel: pt.periodIndex === 0 ? '过渡' : `${pt.periodIndex}月`,
        label: pt.label,
        base: toChartNumber(pt.baselineClosing),
        own: toChartNumber(pt.ownBufferClosing),
        real: toChartNumber(pt.realRescueClosing),
      })),
    [overlaySeries],
  );

  const reserveVal = diagnosis ? toChartNumber(diagnosis.reserveLine) : 0;
  const killVal = diagnosis ? toChartNumber(diagnosis.hardKillLine) : 0;
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';
  const tealColor = isDark ? '#2DD4BF' : '#0F766E';
  const roseColor = isDark ? '#FB7185' : '#E11D48';
  const violetColor = isDark ? '#A78BFA' : '#7C3AED';
  const amberColor = isDark ? '#FBBF24' : '#D97706';

  const realVerdictMeta = (() => {
    if (!realEval || realEval.verdict === 'solved_full') {
      return {
        wrap: 'border-teal-200/90 bg-teal-50/75 text-teal-950 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-100',
        badge: 'bg-teal-600 text-white',
        lineColor: tealColor,
        headline: '完全解危 · 全程守住备用金与斩杀线',
        sub: '当前真实融资条件（含已勾选自有缓冲）已彻底消除现金缺口且不反噬后续月份',
        Icon: ShieldCheck,
      };
    }
    if (realEval.verdict === 'solved_kill_only') {
      return {
        wrap: 'border-amber-200/90 bg-amber-50/80 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-100',
        badge: 'bg-amber-600 text-white',
        lineColor: amberColor,
        headline: '保住不断流 · 但仍触及备用金底线',
        sub: `全程余额不穿底，但仍有 ${realEval.belowReserveDays} 天动用备用金（备用差额 ${fmtMoney(realEval.residualReserveShortfall)}）`,
        Icon: AlertTriangle,
      };
    }
    if (realEval.verdict === 'backlash') {
      return {
        wrap: 'border-rose-200/90 bg-rose-50/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-100',
        badge: 'bg-rose-600 text-white',
        lineColor: roseColor,
        headline: '二次月供反噬预警 · 眼前渡过但后续穿底',
        sub: `原有缺口日已缓解，但新增月供将在 ${realEval.backlashDate} 把现金再次压穿斩杀线`,
        Icon: ShieldAlert,
      };
    }
    return {
      wrap: 'border-rose-200/90 bg-rose-50/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-100',
      badge: 'bg-rose-600 text-white',
      lineColor: roseColor,
      headline: '真实额度仍有残余缺口 · 需补充缓冲或组合通道',
      sub: `距硬斩杀线仍差 ${fmtMoney(realEval.residualKillDeficit)}，可叠加公积金/自有缓冲或新增第 2 笔通道`,
      Icon: ShieldAlert,
    };
  })();

  const RealVerdictIcon = realVerdictMeta.Icon;
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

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
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel safe-bottom surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[980px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  diagnosis?.status === 'breached'
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
                    : diagnosis?.status === 'caution'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                      : 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                }`}
              >
                <LifeBuoy className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  斩杀线防御与流动性缓冲
                </h3>
                <p className="truncate text-[11px] text-zinc-400">
                  自动核算斩杀线与月刚性底线，联立公积金、自有缓冲与融资反推/真实授信精算
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        {!diagnosis || !ownBuffer || !idealMatrix || !realEval ? (
          <div className="sheet-scroll flex-1 overflow-y-auto">
            <ModalComputeSkeleton label="正在扫描斩杀线暗礁与自有流动性解危方案..." />
          </div>
        ) : (
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* 1. Auto-Computed Kill-Line Panorama Strip (4 Cards) */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 tabular-nums">
            {/* Card 1: Kill-Line Status */}
            <div
              className={`rounded-xl border p-3 ${
                diagnosis.status === 'breached'
                  ? 'border-rose-200/90 bg-rose-50/65 dark:border-rose-500/30 dark:bg-rose-500/10'
                  : diagnosis.status === 'caution'
                    ? 'border-amber-200/90 bg-amber-50/65 dark:border-amber-500/30 dark:bg-amber-500/10'
                    : 'border-teal-200/90 bg-teal-50/55 dark:border-teal-500/30 dark:bg-teal-500/10'
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-500 dark:text-zinc-400">斩杀线判定</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    diagnosis.status === 'breached'
                      ? 'bg-rose-600 text-white'
                      : diagnosis.status === 'caution'
                        ? 'bg-amber-600 text-white'
                        : 'bg-teal-600 text-white'
                  }`}
                >
                  {diagnosis.status === 'breached'
                    ? '触及斩杀线'
                    : diagnosis.status === 'caution'
                      ? '触及警戒线'
                      : '安全通过'}
                </span>
              </div>
              <div
                className={`mt-1 text-base font-bold ${
                  diagnosis.status === 'breached'
                    ? 'text-rose-600 dark:text-rose-400'
                    : diagnosis.status === 'caution'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-teal-700 dark:text-teal-400'
                }`}
              >
                {diagnosis.breachesKillLine
                  ? `-${fmtMoney(diagnosis.maxCashDeficit)}`
                  : diagnosis.breachesReserve
                    ? `-${fmtMoney(diagnosis.maxReserveShortfall)}`
                    : `+${fmtMoney(diagnosis.cashHeadroomToKillLine)}`}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                {diagnosis.breachesKillLine && diagnosis.firstKillBreachDate
                  ? `首破 ${diagnosis.firstKillBreachDate} · 缺口 ${diagnosis.killBreachDays} 天`
                  : `最低日 ${diagnosis.minCashDate}`}
              </div>
            </div>

            {/* Card 2: Auto-Calculated Personal Kill-Line */}
            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-[11px] text-zinc-400">自动计算个人斩杀线</div>
              <div className="mt-1 text-base font-bold text-rose-600 dark:text-rose-400">
                {fmtMoney(diagnosis.hardKillLine)}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-zinc-400" title={diagnosis.killLineFormula}>
                {diagnosis.killLineFormula}
              </div>
            </div>

            {/* Card 3: Comprehensive Liquidity Cushion */}
            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-[11px] text-zinc-400">含自有缓冲综合余量</div>
              <div
                className={`mt-1 text-base font-bold ${
                  D(diagnosis.comprehensiveMinCushion).lt(0)
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-violet-700 dark:text-violet-300'
                }`}
              >
                {fmtMoney(diagnosis.comprehensiveMinCushion)}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-zinc-400">
                {diagnosis.coveredByOwnPool
                  ? '自有缓冲池已可兜底，无需恐慌'
                  : D(diagnosis.totalOwnLiquidityRegistered).gt(0)
                    ? `已登记自有缓冲 ${fmtMoney(diagnosis.totalOwnLiquidityRegistered)}`
                    : '尚未登记公积金或自有缓冲'}
              </div>
            </div>

            {/* Card 4: Next Natural Relief Turning Point */}
            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="text-[11px] text-zinc-400">自然回血拐点</div>
              <div className="mt-1 text-base font-bold text-teal-700 dark:text-teal-400">
                {diagnosis.nextReliefTurningPoint
                  ? `第 ${diagnosis.nextReliefTurningPoint.periodIndex} 月释放`
                  : '暂无分期到期'}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-zinc-400">
                {diagnosis.nextReliefTurningPoint
                  ? `每月少还 +${fmtMoney(diagnosis.nextReliefTurningPoint.releasedAmount)}`
                  : `当前硬斩杀线 ${fmtMoney(diagnosis.hardKillLine)}`}
              </div>
            </div>
          </div>

          {/* 2. 3-Stage Mode Switcher */}
          <SegmentedTabs
            variant="grid"
            value={tab}
            onChange={(nextTab) => {
              setTab(nextTab);
              if (nextTab === 'real') ensureAtLeastOneRealOffer();
            }}
            items={[
              {
                id: 'pool',
                label: '自有缓冲池',
                icon: <Wallet className="h-3.5 w-3.5" />,
              },
              {
                id: 'ideal',
                label: '理想融资反推',
                icon: <Calculator className="h-3.5 w-3.5" />,
              },
              {
                id: 'real',
                label: '真实授信精算',
                icon: <Landmark className="h-3.5 w-3.5" />,
              },
            ]}
          />

          {/* ==================== TAB 1: OWN LIQUIDITY BUFFER POOL ==================== */}
          {tab === 'pool' && (
            <div className="animate-field-swap space-y-4">
              {/* Auto-Calculated Kill-Line Formula Mode Selector */}
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3.5 space-y-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                      斩杀线口径（按账本月生存支出自动测算，出现资金断层即触发报警）
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                      {`当前口径：${diagnosis.killLineFormula} = ${fmtMoney(diagnosis.hardKillLine)} · 断薪参考 1 月生存费 ${fmtMoney(diagnosis.monthlySurvivalOutflow)}（可扛约 ${diagnosis.survivalRunwayDays} 天）`}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 tabular-nums">
                  {(
                    [
                      {
                        id: 'auto_survival' as const,
                        label: '月生存斩杀线（默认）',
                        val: fmtMoney(diagnosis.monthlySurvivalOutflow),
                      },
                      {
                        id: 'auto_full_rigid' as const,
                        label: '全刚性严格压测',
                        val: fmtMoney(diagnosis.avgMonthlyRigidOutflow),
                      },
                      {
                        id: 'custom' as const,
                        label: '自定义硬底线',
                        val: fmtMoney(pool.customKillLineFloor || '0'),
                      },
                      {
                        id: 'zero' as const,
                        label: '仅看归零线',
                        val: fmtMoney('0'),
                      },
                    ] as const
                  ).map((opt) => {
                    const active = diagnosis.killLineMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={readOnly}
                        onClick={() =>
                          persistPool({
                            ...pool,
                            killLineMode: opt.id,
                            customKillLineFloor:
                              opt.id === 'custom' && D(pool.customKillLineFloor || '0').lte(0)
                                ? diagnosis.monthlySurvivalOutflow
                                : pool.customKillLineFloor,
                          })
                        }
                        className={`btn-press rounded-xl border p-2 text-left transition ${
                          active
                            ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                            : 'border-zinc-200/85 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300'
                        }`}
                      >
                        <div className={`text-[10px] ${active ? 'opacity-80' : 'text-zinc-400'}`}>
                          {opt.label}
                        </div>
                        <div className="mt-0.5 text-xs font-bold">{opt.val}</div>
                      </button>
                    );
                  })}
                </div>
                {diagnosis.killLineMode === 'custom' && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] text-zinc-500">自定义底线金额</span>
                    <div className="relative inline-flex items-center">
                      <span className="pointer-events-none absolute left-2 top-1/2 z-10 -translate-y-1/2 text-[11px] text-zinc-400">
                        {currencySymbol}
                      </span>
                      <MoneyMathInput
                        showMathBar={false}
                        disabled={readOnly}
                        value={pool.customKillLineFloor ?? '0'}
                        onValueChange={(v) =>
                          persistPool({
                            ...pool,
                            killLineMode: 'custom',
                            customKillLineFloor: v || '0',
                          })
                        }
                        className="h-7 w-[118px] rounded-lg border border-zinc-200 bg-white pl-5 pr-2 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Housing Fund Pool */}
                <div className="rounded-xl border border-zinc-200/85 bg-white p-4 space-y-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                        <Landmark className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          公积金可提缓冲（优先 · 零利息）
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          仅用于应急解危测算，未写入前不影响账本余额
                        </div>
                      </div>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium">
                      <span className="text-zinc-500">纳入测算</span>
                      <input
                        type="checkbox"
                        checked={Boolean(pool.housingFund?.enabled) && activateHf}
                        onChange={(e) =>
                          updateHousingFund({ enabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-teal-600"
                      />
                    </label>
                  </div>

                  {diagnosis.hasExistingHousingFundEntry && (
                    <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      账本中已有公积金入账条目，请只填写尚未入账的剩余可提额度，避免重复计算
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="text-[11px] text-zinc-500">当前可提余额</span>
                      <input
                        type="number"
                        min="0"
                        placeholder="如 3000"
                        value={pool.housingFund?.withdrawableBalance ?? ''}
                        onChange={(e) =>
                          updateHousingFund({
                            enabled: true,
                            withdrawableBalance: e.target.value,
                          })
                        }
                        className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-500">每月新增缴存（选填）</span>
                      <input
                        type="number"
                        min="0"
                        placeholder="如 510"
                        value={pool.housingFund?.monthlyAccrual ?? ''}
                        onChange={(e) =>
                          updateHousingFund({
                            monthlyAccrual: e.target.value,
                          })
                        }
                        className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="block text-[11px] text-zinc-500">提取频次</span>
                      <div className="mt-1 grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'once', label: '单次' },
                            { id: 'quarterly', label: '按季' },
                            { id: 'monthly', label: '按月' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateHousingFund({ cadence: opt.id })}
                            className={`rounded-lg py-1 text-[11px] font-medium transition ${
                              (pool.housingFund?.cadence ?? 'once') === opt.id
                                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="block text-[11px] text-zinc-500">最早到账日</span>
                      <DatePicker
                        size="sm"
                        value={pool.housingFund?.earliestDate || diagnosis.recommendedDrawdownDate}
                        onChange={(d) => updateHousingFund({ earliestDate: d })}
                        className="mt-1 w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Other Own Liquid Assets + Pause DCA */}
                <div className="rounded-xl border border-zinc-200/85 bg-white p-4 space-y-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                        <Wallet className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          其他自有可变现缓冲
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          定期存款、押金可退、应急储蓄或闲置变现
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={addLiquidAsset}
                      className="btn-press inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      <Plus className="h-3 w-3" />
                      <span>添加一项</span>
                    </button>
                  </div>

                  {(pool.liquidAssets ?? []).length === 0 ? (
                    <div className="rounded-lg border border-dashed border-zinc-200 px-3 py-5 text-center text-[11px] text-zinc-400 dark:border-zinc-800">
                      暂未登记其他可变现缓冲资产，点击右上角按需添加
                    </div>
                  ) : (
                    <div className="max-h-[160px] space-y-2 overflow-y-auto pr-0.5">
                      {(pool.liquidAssets ?? []).map((item) => (
                        <div
                          key={item.id}
                          className="grid grid-cols-12 items-center gap-1.5 rounded-lg bg-zinc-50 p-2 dark:bg-zinc-950/60"
                        >
                          <input
                            type="checkbox"
                            checked={item.enabled && activateAssets}
                            onChange={(e) => {
                              setActivateAssets(true);
                              updateLiquidAsset(item.id, { enabled: e.target.checked });
                            }}
                            className="col-span-1 h-3.5 w-3.5 accent-violet-600"
                          />
                          <input
                            type="text"
                            placeholder="如：定期/押金"
                            value={item.name}
                            onChange={(e) => updateLiquidAsset(item.id, { name: e.target.value })}
                            className="col-span-4 h-7 rounded-md border border-zinc-200 bg-white px-2 text-[11px] dark:border-zinc-700 dark:bg-zinc-900"
                          />
                          <input
                            type="number"
                            min="0"
                            placeholder="金额"
                            value={item.amount}
                            onChange={(e) => updateLiquidAsset(item.id, { amount: e.target.value })}
                            className="col-span-3 h-7 rounded-md border border-zinc-200 bg-white px-2 text-[11px] font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                          />
                          <input
                            type="number"
                            min="1"
                            max="100"
                            title="可变现比例 %"
                            value={item.haircutPct}
                            onChange={(e) =>
                              updateLiquidAsset(item.id, {
                                haircutPct: Math.max(1, Math.min(100, Number(e.target.value) || 100)),
                              })
                            }
                            className="col-span-3 h-7 rounded-md border border-zinc-200 bg-white px-2 text-[11px] tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                          />
                          <button
                            type="button"
                            onClick={() => removeLiquidAsset(item.id)}
                            className="col-span-1 flex justify-center text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {hasInvestments && (
                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-violet-200/80 bg-violet-50/50 px-3 py-2 text-[11px] dark:border-violet-500/25 dark:bg-violet-500/10">
                      <div>
                        <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                          缺口期自动暂停定投扣款
                        </div>
                        <div className="text-[10px] text-zinc-500 tabular-nums">
                          {ownBuffer.dcaPausedMonths > 0
                            ? `可暂停 ${ownBuffer.dcaPausedMonths} 期，释放现金 ${fmtMoney(ownBuffer.dcaCashSaved)}`
                            : '余额紧张时优先保现金，不强行定投'}
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={activatePauseDca}
                        onChange={(e) => {
                          setActivatePauseDca(e.target.checked);
                          persistPool({ ...pool, pauseDcaDuringShortfall: e.target.checked });
                        }}
                        className="h-4 w-4 accent-violet-600"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Own Buffer Impact Banner */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs tabular-nums ${
                  ownBuffer.solvesReserveAlone
                    ? 'border-teal-200/90 bg-teal-50/70 text-teal-950 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-100'
                    : ownBuffer.solvesKillLineAlone
                      ? 'border-amber-200/90 bg-amber-50/75 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-100'
                      : 'border-rose-200/90 bg-rose-50/70 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-100'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-bold">
                    {ownBuffer.solvesReserveAlone
                      ? '自有缓冲已足够守住备用金底线，无需额外有息融资'
                      : ownBuffer.solvesKillLineAlone
                        ? `自有缓冲已避免穿底，仅触及备用金（差额 ${fmtMoney(ownBuffer.residualReserveShortfall)}）`
                        : `盘活自有缓冲后仍有现金缺口 ${fmtMoney(ownBuffer.residualKillDeficit)}`}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] opacity-85">
                    <span>{`释放现金 +${fmtMoney(ownBuffer.totalCashFreed)}`}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <span>最低余额</span>
                      <span>{fmtMoney(ownBuffer.minCashBefore)}</span>
                      <ArrowRight className="h-3 w-3" />
                      <strong>{fmtMoney(ownBuffer.minCashAfter)}</strong>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('ideal')}
                  className="btn-press inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <span>查看理想融资反推</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: STAGE A — IDEAL FINANCING FEASIBILITY MATRIX ==================== */}
          {tab === 'ideal' && (
            <div className="animate-field-swap space-y-4">
              {/* Stage A Solver Controls */}
              <div className="grid gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3.5 text-xs sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                <div>
                  <span className="block text-[11px] font-medium text-zinc-500">解危目标水位</span>
                  <div className="mt-1.5 grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => setTargetLevel('kill_line')}
                      className={`rounded-lg py-1.5 text-[10px] font-semibold transition ${
                        targetLevel === 'kill_line'
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                      }`}
                    >
                      守住斩杀线
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetLevel('reserve')}
                      className={`rounded-lg py-1.5 text-[10px] font-semibold transition ${
                        targetLevel === 'reserve'
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                      }`}
                    >
                      守住备用金
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetLevel('zero')}
                      className={`rounded-lg py-1.5 text-[10px] font-semibold transition ${
                        targetLevel === 'zero'
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                      }`}
                    >
                      仅保不归零
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-zinc-500">
                    放款日期（自动卡在缺口前）
                  </span>
                  <DatePicker
                    size="sm"
                    value={idealDrawdownDate || diagnosis.recommendedDrawdownDate}
                    onChange={setIdealDrawdownDate}
                    className="mt-1.5 w-full"
                  />
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-zinc-500">
                    参考年化利率 %
                  </span>
                  <div className="mt-1.5 flex items-center gap-1 tabular-nums">
                    {['4.0', '6.0', '9.0', '12.0'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setIdealAprPct(r)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                          idealAprPct === r
                            ? 'bg-teal-600 text-white'
                            : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                        }`}
                      >
                        {`${r}%`}
                      </button>
                    ))}
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="36"
                      value={idealAprPct}
                      onChange={(e) => setIdealAprPct(e.target.value)}
                      className="h-7 w-[58px] rounded-lg border border-zinc-200 bg-white px-1.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </div>
                </div>
              </div>

              {ownBuffer.activated && D(ownBuffer.totalCashFreed).gt(0) && (
                <div className="flex items-center justify-between rounded-xl border border-violet-200/80 bg-violet-50/55 px-3.5 py-2 text-[11px] text-violet-900 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200 tabular-nums">
                  <span>
                    {`已先扣除自有缓冲释放 +${fmtMoney(ownBuffer.totalCashFreed)}，以下为剩余净缺口的最小融资解`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('pool')}
                    className="font-semibold underline"
                  >
                    调整缓冲池
                  </button>
                </div>
              )}

              {/* Already Solved Check */}
              {idealMatrix.every((m) => m.feasible && m.minPrincipal === '0.00') ? (
                <div className="rounded-2xl border border-teal-200/90 bg-teal-50/70 p-5 text-center space-y-2.5 dark:border-teal-500/35 dark:bg-teal-500/15">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-600 text-white">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-teal-950 dark:text-teal-100">
                    当前轨迹已满足目标防线，无需新增有息融资
                  </div>
                  <p className="text-xs text-teal-800/80 dark:text-teal-200/80">
                    若想测试某笔真实授信或提前演练极端缺口，仍可直接切至「真实授信二次精算」
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      ensureAtLeastOneRealOffer();
                      setTab('real');
                    }}
                    className="btn-press rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    进入真实授信演练
                  </button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 tabular-nums">
                  {idealMatrix.map((opt) => (
                    <div
                      key={opt.periods}
                      className={`rounded-2xl border p-4 space-y-3 ${
                        opt.feasible
                          ? 'border-zinc-200/85 bg-white dark:border-zinc-800 dark:bg-zinc-900/55'
                          : 'border-rose-200/80 bg-rose-50/45 dark:border-rose-500/25 dark:bg-rose-500/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {`分 ${opt.periods} 期方案`}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            opt.feasible
                              ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300'
                          }`}
                        >
                          {opt.feasible ? '可行解' : '无可行解 · 月供反噬'}
                        </span>
                      </div>

                      {opt.feasible && opt.minPrincipal ? (
                        <>
                          <div>
                            <div className="text-[11px] text-zinc-400">
                              最低必要借款本金（已计入月供反噬）
                            </div>
                            <div className="mt-0.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                              {fmtMoney(opt.minPrincipal)}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-50 p-2.5 text-[11px] dark:bg-zinc-950/60">
                            <div>
                              <div className="text-[10px] text-zinc-400">对应月供</div>
                              <div className="mt-0.5 font-bold text-zinc-800 dark:text-zinc-100">
                                {fmtMoney(opt.monthlyPayment!)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-zinc-400">满期总息</div>
                              <div className="mt-0.5 font-bold text-amber-700 dark:text-amber-300">
                                {fmtMoney(opt.totalInterest!)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-zinc-400">利率上限</div>
                              <div className="mt-0.5 font-bold text-teal-700 dark:text-teal-400">
                                {`${opt.maxTolerableAprPct}%`}
                              </div>
                            </div>
                          </div>

                          {opt.suggestedOffer && (
                            <button
                              type="button"
                              onClick={() => loadIdealIntoReal(opt.suggestedOffer!)}
                              className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                            >
                              <span>以此带入真实授信精算</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="space-y-2 py-2 text-xs text-rose-700 dark:text-rose-300">
                          <div className="font-semibold">
                            {`该期数月供过重，继续加借仍会在 ${opt.backlashDate} 压穿防线`}
                          </div>
                          <div className="text-[11px] opacity-80">
                            请拉长分期期数，或先在「自有缓冲池」叠加公积金降低借款本金
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-zinc-400">
                仅做纯数学日级现金流可行域反推，不推荐任何金融机构或借贷产品。真实获批额度/利率受限时，请切至「真实授信二次精算」。
              </p>
            </div>
          )}

          {/* ==================== TAB 3: STAGE B — REAL FINANCING OFFER SECONDARY ANALYSIS ==================== */}
          {tab === 'real' && (
            <div className="animate-field-swap grid gap-5 lg:grid-cols-12">
              {/* Left 5 cols: 1–2 Real Financing Channel Inputs */}
              <div className="space-y-3 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">
                    填入真实能拿到的授信条件（1–2 笔）
                  </span>
                  {(pool.realOffers ?? []).length < 2 && (
                    <button
                      type="button"
                      onClick={addRealOffer}
                      className="btn-press inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      <Plus className="h-3 w-3" />
                      <span>新增组合通道</span>
                    </button>
                  )}
                </div>

                {(pool.realOffers ?? []).map((offer, idx) => {
                  const norm = normalizeFinancingOfferQuote(offer, firstMonthKey);
                  return (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-zinc-200/85 bg-zinc-50/75 p-3.5 space-y-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={offer.enabled}
                            onChange={(e) =>
                              updateRealOffer(offer.id, { enabled: e.target.checked })
                            }
                            className="h-3.5 w-3.5 accent-teal-600"
                          />
                          <input
                            type="text"
                            value={offer.name}
                            onChange={(e) => updateRealOffer(offer.id, { name: e.target.value })}
                            placeholder={`真实融资通道 ${idx + 1}`}
                            className="min-w-0 flex-1 bg-transparent text-xs font-bold text-zinc-900 focus:outline-none dark:text-zinc-100"
                          />
                        </div>
                        {(pool.realOffers ?? []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRealOffer(offer.id)}
                            className="text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="block">
                          <span className="text-[11px] text-zinc-500">实际可借本金 *</span>
                          <div className="relative mt-1">
                            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                              {currencySymbol}
                            </span>
                            <input
                              type="number"
                              min="0"
                              placeholder="如 10000"
                              value={offer.principal}
                              onChange={(e) =>
                                updateRealOffer(offer.id, { principal: e.target.value })
                              }
                              className="h-8 w-full rounded-lg border border-zinc-300 bg-white pl-6 pr-2 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                            />
                          </div>
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-zinc-500">实际期数（月）</span>
                          <input
                            type="number"
                            min="1"
                            max="120"
                            value={offer.periods}
                            onChange={(e) =>
                              updateRealOffer(offer.id, {
                                periods: Math.max(1, Math.min(120, Number(e.target.value) || 12)),
                              })
                            }
                            className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        </label>
                      </div>

                      {/* 3-Mode Quote Selector */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-500">
                          <span>实际利率/费率口径</span>
                          <span className="font-semibold text-teal-700 tabular-nums dark:text-teal-400">
                            {`折算真实年化 ${norm.effectiveAprPct}%`}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: 'apr' as FinancingQuoteMode, label: '年化 APR %' },
                              { id: 'monthly_per_10k' as FinancingQuoteMode, label: '每万元月供' },
                              { id: 'monthly_fee_pct' as FinancingQuoteMode, label: '月费率 %' },
                            ] as const
                          ).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => updateRealOffer(offer.id, { quoteMode: m.id })}
                              className={`rounded-lg py-1 text-[10px] font-semibold transition ${
                                offer.quoteMode === m.id
                                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>

                        {offer.quoteMode === 'apr' && (
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            placeholder="如 7.2"
                            value={offer.aprPct}
                            onChange={(e) => updateRealOffer(offer.id, { aprPct: e.target.value })}
                            className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        )}
                        {offer.quoteMode === 'monthly_per_10k' && (
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="如 491.67（每借1万每月还）"
                            value={offer.monthlyPer10k}
                            onChange={(e) =>
                              updateRealOffer(offer.id, { monthlyPer10k: e.target.value })
                            }
                            className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        )}
                        {offer.quoteMode === 'monthly_fee_pct' && (
                          <input
                            type="number"
                            step="0.05"
                            min="0"
                            placeholder="如 0.45（每月费率 %）"
                            value={offer.monthlyFeePct}
                            onChange={(e) =>
                              updateRealOffer(offer.id, { monthlyFeePct: e.target.value })
                            }
                            className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        )}
                      </div>

                      {/* Repayment Method + Dates */}
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'equal_installment', label: '等额本息' },
                            { id: 'equal_principal', label: '等额本金' },
                            { id: 'interest_only', label: '先息后本' },
                          ] as const
                        ).map((rm) => (
                          <button
                            key={rm.id}
                            type="button"
                            onClick={() => updateRealOffer(offer.id, { repaymentMethod: rm.id })}
                            className={`rounded-lg py-1 text-[10px] font-medium transition ${
                              offer.repaymentMethod === rm.id
                                ? 'bg-teal-600 text-white'
                                : 'bg-white text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                            }`}
                          >
                            {rm.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="block text-[10px] text-zinc-400">实际放款日</span>
                          <DatePicker
                            size="xs"
                            value={offer.drawdownDate}
                            onChange={(d) => updateRealOffer(offer.id, { drawdownDate: d })}
                            className="mt-1 w-full"
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] text-zinc-400">首期还款月</span>
                          <MonthPicker
                            size="xs"
                            value={offer.firstPaymentMonth}
                            onChange={(ym) => updateRealOffer(offer.id, { firstPaymentMonth: ym })}
                            className="mt-1 w-full"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-zinc-200/70 pt-2 text-[11px] dark:border-zinc-800">
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={offer.allowEarlySettlement}
                            onChange={(e) =>
                              updateRealOffer(offer.id, { allowEarlySettlement: e.target.checked })
                            }
                            className="h-3.5 w-3.5 accent-teal-600"
                          />
                          <span className="text-zinc-600 dark:text-zinc-300">支持提前结清</span>
                        </label>
                        {offer.allowEarlySettlement && (
                          <div className="flex items-center gap-1 tabular-nums">
                            <span className="text-[10px] text-zinc-400">违约金 %</span>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={offer.earlyPenaltyPct}
                              onChange={(e) =>
                                updateRealOffer(offer.id, { earlyPenaltyPct: e.target.value })
                              }
                              className="h-6 w-[52px] rounded-md border border-zinc-200 bg-white px-1.5 text-[11px] font-semibold dark:border-zinc-700 dark:bg-zinc-950"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Quick Own Buffer Combination Checkboxes */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200/75 bg-white px-3 py-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/40">
                  <span className="text-zinc-400">叠加自有缓冲：</span>
                  {D(pool.housingFund?.withdrawableBalance || '0').gt(0) && (
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={activateHf}
                        onChange={(e) => setActivateHf(e.target.checked)}
                        className="h-3.5 w-3.5 accent-teal-600"
                      />
                      <span>公积金</span>
                    </label>
                  )}
                  {(pool.liquidAssets ?? []).some((a) => D(a.amount || '0').gt(0)) && (
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={activateAssets}
                        onChange={(e) => setActivateAssets(e.target.checked)}
                        className="h-3.5 w-3.5 accent-violet-600"
                      />
                      <span>可变现资产</span>
                    </label>
                  )}
                  {hasInvestments && (
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={activatePauseDca}
                        onChange={(e) => setActivatePauseDca(e.target.checked)}
                        className="h-3.5 w-3.5 accent-violet-600"
                      />
                      <span>缺口停定投</span>
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('pool')}
                    className="ml-auto text-teal-700 hover:underline dark:text-teal-400"
                  >
                    配置缓冲池
                  </button>
                </div>
              </div>

              {/* Right 7 cols: Deep Reality Analysis + Turning-Point Early Settlement + 3-Curve Chart */}
              <div className="space-y-3.5 lg:col-span-7">
                {realEval.activeOfferCount === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/60 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                    <Sparkles className="h-6 w-6 text-teal-600 dark:text-teal-400" />
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      在左侧填入真实获批金额与报价，即可执行二次深度精算
                    </div>
                    <p className="max-w-sm text-xs text-zinc-400">
                      支持年化 APR / 每万元月供 / 月费率自动换算真实年化，自动检测月供二次反噬、定位残余缺口与拐点提前结清省息路线
                    </p>
                  </div>
                ) : (
                  <>
                    {/* 4-Tier Verdict Banner */}
                    <div className={`rounded-2xl border p-3.5 ${realVerdictMeta.wrap}`}>
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${realVerdictMeta.badge}`}
                        >
                          <RealVerdictIcon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold leading-snug">
                            {realVerdictMeta.headline}
                          </div>
                          <div className="mt-0.5 text-[11px] opacity-85">{realVerdictMeta.sub}</div>
                        </div>
                      </div>
                    </div>

                    {/* 2×2 Reality Metrics */}
                    <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                      <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                        <div className="text-[11px] text-zinc-400">真实融资总本金</div>
                        <div className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-100">
                          {fmtMoney(realEval.totalPrincipal)}
                        </div>
                        <div className="mt-0.5 text-[10px] text-zinc-400">
                          {`加权真实年化 ${realEval.weightedEffectiveAprPct}%`}
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                        <div className="text-[11px] text-zinc-400">峰值新增月供</div>
                        <div className="mt-1 text-base font-bold text-amber-700 dark:text-amber-300">
                          {`${fmtMoney(realEval.peakMonthlyPayment)}/月`}
                        </div>
                        <div className="mt-0.5 text-[10px] text-zinc-400">
                          {`满期总利息 ${fmtMoney(realEval.totalInterest)}`}
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                        <div className="text-[11px] text-zinc-400">解危后全程最低余额</div>
                        <div
                          className={`mt-1 text-base font-bold ${
                            D(realEval.minCashAfter).lt(D(diagnosis.hardKillLine))
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {fmtMoney(realEval.minCashAfter)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (onJumpToDate) {
                              onJumpToDate(realEval.minDateAfter);
                              onClose();
                            }
                          }}
                          className="mt-0.5 text-[10px] text-zinc-400 hover:underline"
                        >
                          {`最低日 ${realEval.minDateAfter}`}
                        </button>
                      </div>

                      <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                        <div className="text-[11px] text-zinc-400">解危后最低可花缓冲</div>
                        <div
                          className={`mt-1 text-base font-bold ${
                            D(realEval.minAvailAfter).lt(0)
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          {fmtMoney(realEval.minAvailAfter)}
                        </div>
                        <div className="mt-0.5 text-[10px] text-zinc-400">
                          {`备用金线 ${fmtMoney(diagnosis.reserveLine)}`}
                        </div>
                      </div>
                    </div>

                    {/* Residual Gap & Colliding Bills Box */}
                    {(realEval.verdict === 'residual_gap' || realEval.verdict === 'backlash') && (
                      <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3 space-y-2 text-xs dark:border-rose-500/25 dark:bg-rose-500/10">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-rose-900 dark:text-rose-200">
                            残余缺口定位与叠加账单
                          </span>
                          <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 tabular-nums dark:bg-rose-500/25 dark:text-rose-200">
                            {`还差 ${fmtMoney(realEval.residualKillDeficit)}`}
                          </span>
                        </div>
                        {realEval.residualConflicts.length > 0 && (
                          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 tabular-nums">
                            {realEval.residualConflicts.map((c, idx) => (
                              <div
                                key={`${c.date}-${c.title}-${idx}`}
                                className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] dark:bg-zinc-950/70"
                              >
                                <span className="min-w-0 truncate text-zinc-700 dark:text-zinc-300">
                                  <span className="mr-1.5 font-mono text-[10px] text-zinc-400">
                                    {c.date.slice(5)}
                                  </span>
                                  <span>{c.title}</span>
                                </span>
                                <span className="shrink-0 font-semibold text-rose-600 dark:text-rose-400">
                                  {`-${fmtMoney(c.amount)}`}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Turning-Point Early Settlement Savings Route */}
                    {realEval.earlySettlementRoute && (
                      <div className="rounded-xl border border-violet-200/85 bg-violet-50/55 p-3.5 space-y-2 text-xs tabular-nums dark:border-violet-500/30 dark:bg-violet-500/10">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-bold text-violet-900 dark:text-violet-200">
                            <TrendingUp className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                            <span>拐点提前结清省息路线</span>
                          </span>
                          <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {`预计省息 ${fmtMoney(realEval.earlySettlementRoute.interestSaved)}`}
                          </span>
                        </div>
                        <div className="text-[11px] text-violet-900/85 dark:text-violet-200/85">
                          {`第 ${realEval.earlySettlementRoute.periodIndex} 月 (${realEval.earlySettlementRoute.recommendedMonth}) 现金充裕后可提前结清，结清后全程仍守住备用金`}
                        </div>
                        <div className="grid grid-cols-3 gap-2 rounded-lg bg-white/85 p-2 text-[11px] dark:bg-zinc-950/60">
                          <div>
                            <div className="text-[10px] text-zinc-400">结清需付</div>
                            <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
                              {fmtMoney(realEval.earlySettlementRoute.totalPayoffCost)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-zinc-400">已付利息</div>
                            <div className="mt-0.5 font-bold text-zinc-700 dark:text-zinc-300">
                              {fmtMoney(realEval.earlySettlementRoute.interestPaidSoFar)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-zinc-400">结清后余额</div>
                            <div className="mt-0.5 font-bold text-teal-700 dark:text-teal-400">
                              {fmtMoney(realEval.earlySettlementRoute.cashAfterSettlement)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 3-Curve Comparison Chart */}
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-400">
                        <span>三轨余额对比（原轨迹 vs 自有缓冲 vs 真实融资方案）</span>
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-[2px] w-3 border-t-2 border-dashed border-rose-500" />
                            <span>原轨迹</span>
                          </span>
                          {ownBuffer.activated && (
                            <span className="inline-flex items-center gap-1">
                              <span className="h-[2px] w-3 border-t-2 border-dashed border-violet-500" />
                              <span>自有缓冲</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="h-[2px] w-3"
                              style={{ backgroundColor: realVerdictMeta.lineColor }}
                            />
                            <span>解危方案</span>
                          </span>
                        </div>
                      </div>
                      <div style={{ width: '100%', height: 155 }}>
                        <ResponsiveContainer>
                          <ComposedChart
                            data={chartData}
                            margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="2 4" stroke={gridStroke} vertical={false} />
                            <XAxis
                              dataKey="shortLabel"
                              minTickGap={22}
                              tick={{ fontSize: 10, fill: axisColor }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <YAxis
                              tickFormatter={(v) => fmtCompactMoney(v)}
                              tick={{ fontSize: 10, fill: axisColor }}
                              tickLine={false}
                              axisLine={false}
                              width={52}
                            />
                            <Tooltip
                              content={({ active, payload }) => {
                                if (!active || !payload || payload.length === 0) return null;
                                const row = payload[0].payload as {
                                  label: string;
                                  base: number;
                                  own: number;
                                  real: number;
                                };
                                return (
                                  <div className="surface-elevated rounded-lg p-2 text-[11px] tabular-nums">
                                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                                      {row.label}
                                    </div>
                                    <div className="mt-1 flex justify-between gap-4 text-rose-600 dark:text-rose-400">
                                      <span>原轨迹</span>
                                      <span>{fmtMoney(row.base)}</span>
                                    </div>
                                    {ownBuffer.activated && (
                                      <div className="flex justify-between gap-4 text-violet-600 dark:text-violet-400">
                                        <span>自有缓冲后</span>
                                        <span>{fmtMoney(row.own)}</span>
                                      </div>
                                    )}
                                    <div className="flex justify-between gap-4 font-bold text-teal-700 dark:text-teal-400">
                                      <span>解危方案</span>
                                      <span>{fmtMoney(row.real)}</span>
                                    </div>
                                  </div>
                                );
                              }}
                            />
                            <ReferenceLine
                              y={killVal}
                              stroke={roseColor}
                              strokeOpacity={0.75}
                              strokeWidth={1.2}
                            />
                            {reserveVal > killVal && (
                              <ReferenceLine
                                y={reserveVal}
                                stroke={amberColor}
                                strokeOpacity={0.65}
                                strokeDasharray="3 3"
                                strokeWidth={1.1}
                              />
                            )}
                            <Line
                              type="monotone"
                              dataKey="base"
                              stroke={roseColor}
                              strokeOpacity={0.65}
                              strokeWidth={1.5}
                              strokeDasharray="4 4"
                              dot={false}
                              isAnimationActive={false}
                            />
                            {ownBuffer.activated && (
                              <Line
                                type="monotone"
                                dataKey="own"
                                stroke={violetColor}
                                strokeWidth={1.6}
                                strokeDasharray="4 3"
                                dot={false}
                                isAnimationActive={false}
                              />
                            )}
                            <Line
                              type="monotone"
                              dataKey="real"
                              stroke={realVerdictMeta.lineColor}
                              strokeWidth={2.3}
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
            </div>
          )}
        </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <div className="inline-flex items-center gap-1.5 text-[11px]">
            <CheckCircle2
              className={`h-3.5 w-3.5 ${
                (realEval?.identityPassed ?? true)
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            />
            <span className="text-zinc-500 dark:text-zinc-400">
              {realEval ? (realEval.identityPassed ? '逐期恒等式校验通过' : '恒等式校验异常') : '正在校验恒等式...'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-press rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              无痕关闭
            </button>
            {!readOnly && onApplyEntries && persistableEntries.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => handleApply('choice')}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>加入「做/不做」抉择</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleApply('commit')}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>{`写入账本 (${persistableEntries.length} 项)`}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
