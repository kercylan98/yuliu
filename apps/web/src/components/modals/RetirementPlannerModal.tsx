import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  Moon,
  ShieldAlert,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Area,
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
  addMonths,
  computeAgeFromBirthDate,
  createDefaultRetirementInput,
  evaluateRetirementPlan,
  seedRetirementInputFromLedger,
  type Entry,
  type InvestmentPayload,
  type Ledger,
  type PrePeriod,
  type RetirementPlanInput,
  type RetirementPlanReport,
  type RetirementProfileConfig,
} from '@yuliu/shared';
import { BrandMark } from '../common/BrandMark.js';
import { DatePicker } from '../common/DatePicker.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import {
  formatPosterAmount,
  type PosterAspect,
  type PosterPrivacyMode,
} from '../../lib/fateCopy.js';
import { fmtCompactMoney } from '../../lib/format.js';
import { fastHash, getOrComputeCached } from '../../lib/perfCache.js';
import { usePreferences, type LangMode } from '../../lib/preferences.js';
import { getRetirementLocale } from '../../lib/retirementCopy.js';
import { saveCanvasAsPng } from '../../lib/savePosterImage.js';
import { PosterSaveLightbox } from './PosterSaveLightbox.js';
import { RetirementPosterCanvas } from './RetirementPosterCanvas.js';

export interface RetirementPlannerModalProps {
  standalone?: boolean;
  /** Render inline inside GlobalAnalysisView (no modal backdrop, full canvas width, live ledger-synced!) */
  embedded?: boolean;
  existingLedger?: {
    ledger: Ledger;
    prePeriod: PrePeriod;
    entries: Entry[];
  } | null;
  /** Persist age / pension / stress preferences directly onto ledger.retirementProfile */
  onSaveProfile?: (patch: RetirementProfileConfig) => void;
  /** Persist owner birth date (YYYY-MM-DD) onto ledger.birthDate */
  onUpdateBirthDate?: (birthDate: string | null) => void;
  onApplyToLedger?: (
    entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
    summaryNote: string,
  ) => void;
  onSwitchToWealthGoal?: () => void;
  onClose?: () => void;
}

const LANG_OPTIONS: Array<{ id: LangMode; short: string }> = [
  { id: 'zh-CN', short: '简中' },
  { id: 'zh-TW', short: '繁中' },
  { id: 'en-US', short: 'EN' },
  { id: 'ja-JP', short: '日本語' },
  { id: 'ko-KR', short: '한국어' },
];

const RETIRE_AGE_PRESETS = [30, 35, 40, 45, 50, 55, 60];
const CLAIM_AGE_PRESETS = [55, 60, 63, 65, 67];

export function RetirementPlannerModal({
  standalone = false,
  embedded = false,
  existingLedger = null,
  onSaveProfile,
  onUpdateBirthDate,
  onApplyToLedger,
  onSwitchToWealthGoal,
  onClose,
}: RetirementPlannerModalProps) {
  const { prefs, resolvedTheme, currencySymbol, updatePrefs, tr } = usePreferences();
  const lang = prefs.lang;
  const isDark = resolvedTheme === 'dark';
  const pack = useMemo(() => getRetirementLocale(lang), [lang]);

  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose ?? (() => {}), {
      active: !standalone && !embedded,
      enableSwipeDown: !standalone && !embedded,
    });

  const [tab, setTab] = useState<'forecast' | 'plan' | 'poster'>('forecast');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chartScale, setChartScale] = useState<'real' | 'nominal'>('real');

  const ledgerDerivedInput = useMemo<RetirementPlanInput | null>(() => {
    if (!existingLedger) return null;
    const base = seedRetirementInputFromLedger(
      existingLedger.ledger,
      existingLedger.prePeriod,
      existingLedger.entries,
    );
    if (!existingLedger.ledger.retirementProfile?.pensionMode && (lang === 'en-US' || lang === 'ja-JP' || lang === 'ko-KR')) {
      base.pensionMode = 'direct';
    }
    return base;
  }, [existingLedger, lang]);

  const [input, setInput] = useState<RetirementPlanInput>(() => {
    if (ledgerDerivedInput) return ledgerDerivedInput;
    const base = createDefaultRetirementInput();
    if (lang === 'en-US' || lang === 'ja-JP' || lang === 'ko-KR') {
      base.pensionMode = 'direct';
    }
    return base;
  });

  // Live-sync with active Ledger changes whenever user edits entries or switches ledgers!
  useEffect(() => {
    if (ledgerDerivedInput) {
      setInput(ledgerDerivedInput);
    }
  }, [ledgerDerivedInput]);

  // Poster Studio controls
  const [privacy, setPrivacy] = useState<PosterPrivacyMode>('zero_money');
  const [aspect, setAspect] = useState<PosterAspect>('portrait');
  const [posterTheme, setPosterTheme] = useState<'dark' | 'light'>(isDark ? 'dark' : 'light');
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [savingPng, setSavingPng] = useState(false);
  const [lightboxData, setLightboxData] = useState<{ dataUrl: string; filename: string } | null>(
    null,
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const report = useMemo<RetirementPlanReport>(
    () =>
      getOrComputeCached(`retire:${fastHash(JSON.stringify(input))}`, () =>
        evaluateRetirementPlan(input),
      ),
    [input],
  );

  const patchInput = (patch: Partial<RetirementPlanInput>) => {
    setInput((prev) => {
      const next = { ...prev, ...patch };
      if (next.retireAge < next.currentAge) {
        next.retireAge = next.currentAge;
      }
      if (next.lifeExpectancy < Math.max(next.retireAge, next.pensionStartAge) + 5) {
        next.lifeExpectancy = Math.min(105, Math.max(next.retireAge, next.pensionStartAge) + 5);
      }
      if (onSaveProfile && existingLedger) {
        const curSaved = existingLedger.ledger.retirementProfile ?? {};
        const nextProfile: RetirementProfileConfig = {
          ...curSaved,
          currentAge: next.currentAge,
          retireAge: next.retireAge,
          pensionStartAge: next.pensionStartAge,
          lifeExpectancy: next.lifeExpectancy,
          postRetireReturnPct: next.postRetireReturnPct,
          inflationPct: next.inflationPct,
          pensionMode: next.pensionMode,
          directMonthlyPensionToday: next.directMonthlyPensionToday,
          cnLocalAvgWage: next.cnLocalAvgWage,
          cnContribIndex: next.cnContribIndex,
          cnPaidYearsNow: next.cnPaidYearsNow,
          cnMinContribYears: next.cnMinContribYears,
          cnPersonalAccountNow: next.cnPersonalAccountNow,
          cnMonthlyPersonalContrib: next.cnMonthlyPersonalContrib,
          cnSelfPayBridgeToMinYears: next.cnSelfPayBridgeToMinYears,
          cnBridgeSelfPayMonthlyToday: next.cnBridgeSelfPayMonthlyToday,
          bridgeSideIncomeToday: next.bridgeSideIncomeToday,
          healthcareStepUp: next.healthcareStepUp,
          earlyBearShock: next.earlyBearShock,
          annualVolatilityPct: next.annualVolatilityPct,
        };
        if ('currentAssets' in patch) nextProfile.overrideCurrentAssets = patch.currentAssets ?? null;
        if ('monthlySavings' in patch) nextProfile.overrideMonthlySavings = patch.monthlySavings ?? null;
        if ('targetMonthlyPensionToday' in patch)
          nextProfile.overrideTargetMonthlyToday = patch.targetMonthlyPensionToday ?? null;
        if ('preRetireReturnPct' in patch)
          nextProfile.overridePreRetireReturnPct = patch.preRetireReturnPct ?? null;
        onSaveProfile(nextProfile);
      }
      return next;
    });
  };

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://yuliu.anywhere.ltd/?retire=1';
    const origin = window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://yuliu.anywhere.ltd';
    return `${origin}/?retire=1&lang=${lang}`;
  }, [lang]);

  const handleSavePoster = async () => {
    const canvas = canvasRef.current;
    if (!canvas || savingPng) return;
    setSavingPng(true);
    try {
      const prefix =
        lang === 'en-US'
          ? `Yuliu_Retire_Age${report.input.retireAge}`
          : lang === 'ja-JP'
            ? `予流リタイア_${report.input.retireAge}歳`
            : lang === 'ko-KR'
              ? `예류은퇴_${report.input.retireAge}세`
              : `预流退休签_${report.input.retireAge}岁`;
      const filename = `${prefix}_${privacy}.png`;
      const outcome = await saveCanvasAsPng(canvas, filename, pack.badge);
      if (outcome.status === 'fallback_preview') {
        setLightboxData({ dataUrl: outcome.dataUrl, filename });
      } else if (outcome.status === 'downloaded' || outcome.status === 'shared') {
        setSavedNotice(true);
        window.setTimeout(() => setSavedNotice(false), 2200);
      }
    } finally {
      setSavingPng(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore
    }
  };

  const handleApplyToLedger = () => {
    if (!onApplyToLedger || !existingLedger) return;
    const firstMonth = existingLedger.prePeriod.endDate.slice(0, 7);
    const monthsUntilRetire = Math.max(1, report.yearsToRetire * 12);
    const retireMonth = addMonths(firstMonth, monthsUntilRetire);
    const endContribMonth = addMonths(firstMonth, Math.max(0, monthsUntilRetire - 1));
    const saveAmt = report.reversePlan.isAlreadyOnTrack
      ? input.monthlySavings
      : report.reversePlan.requiredMonthlySavings;

    const payload: InvestmentPayload = {
      amount: saveAmt,
      frequency: 'monthly',
      dayOfMonth: existingLedger.ledger.paydayDay,
      startMonth: firstMonth,
      endMonth: report.yearsToRetire > 0 ? endContribMonth : firstMonth,
      initialPrincipal: input.currentAssets || '0',
      returnRate: input.preRetireReturnPct || '6.5',
      returnRatePeriod: 'annual',
      targetAmount: report.reversePlan.requiredAssetsAtRetireReal,
      pauseWhenBelowReserve: true,
      withdrawalMode: 'fixed',
      withdrawalStartMonth: retireMonth,
      withdrawalAmount: input.targetMonthlyPensionToday || '7000',
    };

    const planName =
      lang === 'en-US'
        ? `Age-${report.input.retireAge} Retirement Fund`
        : lang === 'ja-JP'
          ? `${report.input.retireAge}歳リタイア資金プラン`
          : lang === 'ko-KR'
            ? `${report.input.retireAge}세 은퇴 자금 플랜`
            : lang === 'zh-TW'
              ? `${report.input.retireAge} 歲退休定投與提取計畫`
              : `${report.input.retireAge} 岁退休定投与提取计划`;

    onApplyToLedger(
      {
        kind: 'investment',
        name: planName,
        source: pack.badge,
        isActive: true,
        confirmedStatus: 'assumed',
        branchMode: 'certain',
        probability: 100,
        altAmount: null,
        effectiveDate: existingLedger.ledger.startDate,
        endDate: null,
        notes: `${report.input.retireAge}${pack.ageUnit} → ${report.input.pensionStartAge}${pack.ageUnit}`,
        payload,
      },
      planName,
    );
    if (!embedded) requestClose();
  };

  const fmtAmt = (val: string | number) =>
    formatPosterAmount(val, 'full_amount', lang, currencySymbol);

  const chartData = useMemo(
    () =>
      report.trajectory.map((pt) => {
        const ratio = pt.endAssetsReal > 0 ? pt.endAssetsNominal / pt.endAssetsReal : 1;
        const val = chartScale === 'real' ? pt.endAssetsReal : pt.endAssetsNominal;
        const p10 = chartScale === 'real' ? pt.p10Real : pt.p10Real * ratio;
        const p90 = chartScale === 'real' ? pt.p90Real : pt.p90Real * ratio;
        return {
          ...pt,
          displayVal: Math.round(val),
          displayP10: Math.round(p10),
          displayP90: Math.round(p90),
          ageLabel: `${pt.age}${pack.ageUnit}`,
        };
      }),
    [report.trajectory, chartScale, pack.ageUnit],
  );

  const statusMeta = pack.statusLabels[report.survival.status];
  const statusStyle =
    report.survival.status === 'perpetual_growth'
      ? {
          wrap: 'border-teal-200/80 bg-teal-50/75 text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/12 dark:text-teal-200',
          line: isDark ? '#2DD4BF' : '#0F766E',
          icon: CheckCircle2,
        }
      : report.survival.status === 'soft_landing'
        ? {
            wrap: 'border-sky-200/80 bg-sky-50/75 text-sky-950 dark:border-sky-500/30 dark:bg-sky-500/12 dark:text-sky-200',
            line: isDark ? '#38BDF8' : '#0284C7',
            icon: TrendingUp,
          }
        : {
            wrap: 'border-rose-200/80 bg-rose-50/80 text-rose-950 dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-200',
            line: isDark ? '#FB7185' : '#E11D48',
            icon: ShieldAlert,
          };
  const StatusIcon = statusStyle.icon;

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(24,24,27,0.06)';
  const axisColor = isDark ? '#71717A' : '#A1A1AA';

  const gapNum = Number(report.reversePlan.gapAtRetireReal);
  const reqNum = Math.max(1, Number(report.reversePlan.requiredAssetsAtRetireReal));
  const projNum = Math.max(0, Number(report.atRetire.assetsAtRetireReal));
  const coveragePct = Math.min(100, Math.round((projNum / reqNum) * 100));

  const todayIsoStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);
  const linkedBirthDate = existingLedger?.ledger.birthDate ?? '';
  const hasLinkedBirthDate = computeAgeFromBirthDate(linkedBirthDate) !== null;

  const renderForecastTab = () => (
    <div className="animate-view-enter space-y-4">
      {/* Quick Age & Bridge Control Panel */}
      <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 space-y-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        {existingLedger && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <Sparkles className="h-3 w-3" />
                <span>{pack.fields.seededFromLedger}</span>
              </div>
              {existingLedger.ledger.partnerProfile?.enabled && (
                <div className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300 tabular-nums">
                  <span>{`家庭双成员 · 含${existingLedger.ledger.partnerProfile.name || '伴侣'}养老金`}</span>
                </div>
              )}
            </div>
            {onUpdateBirthDate && (
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-medium text-zinc-500 dark:text-zinc-400">
                  账本出生年月日
                </span>
                <DatePicker
                  size="xs"
                  clearable
                  defaultViewYear={1998}
                  maxDate={todayIsoStr}
                  placeholder={tr('选择出生日期')}
                  value={linkedBirthDate}
                  onChange={(v) => {
                    onUpdateBirthDate(v || null);
                    const nextAge = computeAgeFromBirthDate(v);
                    if (nextAge !== null) {
                      patchInput({ currentAge: Math.max(18, Math.min(75, nextAge)) });
                    }
                  }}
                  className="w-[144px]"
                />
                <span className="text-[10px] text-zinc-400">
                  {hasLinkedBirthDate
                    ? `已按出生日期自动计算为 ${input.currentAge} 岁`
                    : '设置后自动换算年龄，无需每年手动改'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Row 1: Any Retire Age + Pension Start Age + Current Age */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <label className="block">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {pack.fields.currentAge}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={18}
              max={75}
              readOnly={hasLinkedBirthDate && Boolean(onUpdateBirthDate)}
              title={hasLinkedBirthDate ? tr('由出生年月日自动推算') : undefined}
              value={input.currentAge}
              onChange={(e) => {
                if (hasLinkedBirthDate && onUpdateBirthDate) return;
                patchInput({ currentAge: Number(e.target.value) || 28 });
              }}
              className={`mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 ${
                hasLinkedBirthDate && onUpdateBirthDate
                  ? 'cursor-not-allowed bg-zinc-100/80 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300'
                  : 'bg-white dark:bg-zinc-950'
              }`}
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
              {pack.fields.retireAge}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={input.currentAge}
              max={75}
              value={input.retireAge}
              onChange={(e) => patchInput({ retireAge: Number(e.target.value) || input.currentAge })}
              className="mt-1 w-full rounded-xl border border-teal-400/70 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-teal-500/50 dark:bg-zinc-950"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
              {pack.fields.pensionStartAge}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={50}
              max={75}
              value={input.pensionStartAge}
              onChange={(e) => patchInput({ pensionStartAge: Number(e.target.value) || 60 })}
              className="mt-1 w-full rounded-xl border border-sky-300/80 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-sky-500/40 dark:bg-zinc-950"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {pack.fields.lifeExpectancy}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={Math.max(input.retireAge, input.pensionStartAge) + 5}
              max={105}
              value={input.lifeExpectancy}
              onChange={(e) => patchInput({ lifeExpectancy: Number(e.target.value) || 90 })}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
        </div>

        {/* Quick Stop-Work Age Chips (30, 35, 40, 45, 50, 55, 60) + Pension Claim Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold text-zinc-400">{pack.fields.retireAge}:</span>
          {RETIRE_AGE_PRESETS.filter((a) => a >= input.currentAge).map((age) => (
            <button
              key={age}
              type="button"
              onClick={() => patchInput({ retireAge: age })}
              className={`btn-press rounded-lg px-2 py-1 text-[11px] font-bold tabular-nums transition ${
                input.retireAge === age
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
              }`}
            >
              {`${age}${pack.ageUnit}`}
            </button>
          ))}
          <span className="ml-1 text-[10px] font-semibold text-zinc-400">
            {pack.fields.pensionStartAge}:
          </span>
          {CLAIM_AGE_PRESETS.map((age) => (
            <button
              key={age}
              type="button"
              onClick={() => patchInput({ pensionStartAge: age })}
              className={`btn-press rounded-lg px-2 py-1 text-[11px] font-bold tabular-nums transition ${
                input.pensionStartAge === age
                  ? 'bg-sky-600 text-white'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
              }`}
            >
              {`${age}${pack.ageUnit}`}
            </button>
          ))}
        </div>

        {/* Row 2: Core Financial Inputs */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <label className="block">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {`${pack.fields.currentAssets} (${currencySymbol})`}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={input.currentAssets}
              onChange={(e) => patchInput({ currentAssets: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {`${pack.fields.monthlySavings} (${currencySymbol})`}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={input.monthlySavings}
              onChange={(e) => patchInput({ monthlySavings: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {`${pack.fields.targetMonthlyToday} (${currencySymbol})`}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={input.targetMonthlyPensionToday}
              onChange={(e) => patchInput({ targetMonthlyPensionToday: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
        </div>

        {/* Expandable Advanced Pension Formula & Stress Controls */}
        <div className="border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>{pack.fields.advancedToggle}</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${showAdvanced ? 'rotate-180' : ''}`}
            />
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3 text-xs">
              {/* Return & Inflation Row */}
              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="text-[10px] text-zinc-500">{pack.fields.preReturn}</span>
                  <input
                    type="number"
                    step="0.5"
                    value={input.preRetireReturnPct}
                    onChange={(e) => patchInput({ preRetireReturnPct: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-zinc-500">{pack.fields.postReturn}</span>
                  <input
                    type="number"
                    step="0.5"
                    value={input.postRetireReturnPct}
                    onChange={(e) => patchInput({ postRetireReturnPct: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-zinc-500">{pack.fields.inflation}</span>
                  <input
                    type="number"
                    step="0.2"
                    value={input.inflationPct}
                    onChange={(e) => patchInput({ inflationPct: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </label>
              </div>

              {/* Pension Estimator Mode Toggle */}
              <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-zinc-200/75 dark:bg-zinc-950/70 dark:ring-zinc-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                    {pack.fields.pensionModeLabel}
                  </span>
                  <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-[11px] dark:bg-zinc-800">
                    <button
                      type="button"
                      onClick={() => patchInput({ pensionMode: 'cn_formula' })}
                      className={`rounded-md px-2 py-1 font-semibold ${
                        input.pensionMode === 'cn_formula'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-50'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {pack.fields.pensionModeCn}
                    </button>
                    <button
                      type="button"
                      onClick={() => patchInput({ pensionMode: 'direct' })}
                      className={`rounded-md px-2 py-1 font-semibold ${
                        input.pensionMode === 'direct'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-50'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {pack.fields.pensionModeDirect}
                    </button>
                  </div>
                </div>

                {input.pensionMode === 'direct' ? (
                  <label className="block">
                    <span className="text-[10px] text-zinc-500">
                      {`${pack.fields.directPensionLabel} (${currencySymbol})`}
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={input.directMonthlyPensionToday}
                      onChange={(e) => patchInput({ directMonthlyPensionToday: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </label>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">{pack.fields.cnAvgWage}</span>
                        <input
                          type="number"
                          value={input.cnLocalAvgWage}
                          onChange={(e) => patchInput({ cnLocalAvgWage: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">{pack.fields.cnIndex}</span>
                        <input
                          type="number"
                          step="0.1"
                          min={0.6}
                          max={3}
                          value={input.cnContribIndex}
                          onChange={(e) => patchInput({ cnContribIndex: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">{pack.fields.cnPaidYears}</span>
                        <input
                          type="number"
                          min={0}
                          max={45}
                          value={input.cnPaidYearsNow}
                          onChange={(e) => patchInput({ cnPaidYearsNow: Number(e.target.value) || 0 })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">{pack.fields.cnMinYears}</span>
                        <input
                          type="number"
                          min={10}
                          max={35}
                          value={input.cnMinContribYears}
                          onChange={(e) => patchInput({ cnMinContribYears: Number(e.target.value) || 20 })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">{pack.fields.cnPersonalAcc}</span>
                        <input
                          type="number"
                          value={input.cnPersonalAccountNow}
                          onChange={(e) => patchInput({ cnPersonalAccountNow: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-500">{pack.fields.cnMonthlyPersonal}</span>
                        <input
                          type="number"
                          value={input.cnMonthlyPersonalContrib}
                          onChange={(e) => patchInput({ cnMonthlyPersonalContrib: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
                        <input
                          type="checkbox"
                          checked={input.cnSelfPayBridgeToMinYears}
                          onChange={(e) =>
                            patchInput({ cnSelfPayBridgeToMinYears: e.target.checked })
                          }
                          className="h-3.5 w-3.5 rounded accent-teal-600"
                        />
                        <span>{pack.fields.cnSelfPayToggle}</span>
                      </label>
                      {input.cnSelfPayBridgeToMinYears && (
                        <input
                          type="number"
                          value={input.cnBridgeSelfPayMonthlyToday}
                          onChange={(e) =>
                            patchInput({ cnBridgeSelfPayMonthlyToday: e.target.value })
                          }
                          placeholder={pack.fields.cnSelfPayMonthly}
                          className="w-28 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Bridge Side Income + Healthcare Step-up + Bear Market Shock */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[10px] text-zinc-500">
                    {`${pack.fields.bridgeSideIncome} (${currencySymbol})`}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={input.bridgeSideIncomeToday}
                    onChange={(e) => patchInput({ bridgeSideIncomeToday: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-zinc-500">{pack.fields.volatilityLabel}</span>
                  <input
                    type="number"
                    min={0}
                    max={35}
                    value={input.annualVolatilityPct}
                    onChange={(e) =>
                      patchInput({ annualVolatilityPct: Number(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-3 pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
                  <input
                    type="checkbox"
                    checked={input.healthcareStepUp}
                    onChange={(e) => patchInput({ healthcareStepUp: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-teal-600"
                  />
                  <span>{pack.fields.healthcareToggle}</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                  <input
                    type="checkbox"
                    checked={input.earlyBearShock}
                    onChange={(e) => patchInput({ earlyBearShock: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-rose-600"
                  />
                  <span>{pack.fields.bearShockToggle}</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bridge Gap & Minimum Contribution Warning Strip */}
      <div className="space-y-1.5">
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
          {report.bridgeYears > 0
            ? pack.bridgeBanner.hasGap(
                report.input.retireAge,
                report.input.pensionStartAge,
                report.bridgeYears,
              )
            : pack.bridgeBanner.noGap(report.input.retireAge)}
          {report.pension.selfPaidBridgeYears > 0 && (
            <span className="ml-1.5 opacity-80">
              · {pack.bridgeBanner.selfPayNote(report.pension.selfPaidBridgeYears)}
            </span>
          )}
        </div>
        {input.pensionMode === 'cn_formula' && !report.pension.meetsMinYears && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/75 px-3.5 py-2 text-[11px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {pack.bridgeBanner.minYearsWarn(
                report.pension.totalPaidYearsAtClaim,
                input.cnMinContribYears,
              )}
            </span>
          </div>
        )}
      </div>

      {/* Headline Verdict Card */}
      <div className={`rounded-2xl border p-3.5 ${statusStyle.wrap}`}>
        <div className="flex items-start gap-2.5">
          <StatusIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
              {statusMeta.badge}
            </div>
            <div className="mt-0.5 text-sm font-extrabold sm:text-base">
              {statusMeta.headline(
                report.input.retireAge,
                report.input.lifeExpectancy,
                report.survival.depletionAge,
              )}
            </div>
            <p className="mt-1 text-xs opacity-85">{statusMeta.desc}</p>
          </div>
        </div>
      </div>

      {/* 4 Core KPI Tiles */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            {pack.kpis.sustainableTitle(report.input.retireAge)}
          </div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-teal-700 dark:text-teal-400">
            {`${fmtAmt(report.atRetire.sustainableMonthlyToday)}${pack.perMonth}`}
          </div>
          <div className="mt-1 truncate text-[10px] tabular-nums text-zinc-400">
            {pack.kpis.statutorySub(
              report.input.pensionStartAge,
              fmtAmt(report.pension.estimatedMonthlyToday),
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            {pack.kpis.mcTitle(report.input.lifeExpectancy)}
          </div>
          <div
            className={`mt-1 text-lg font-extrabold tabular-nums ${
              report.survival.monteCarlo.survivalRatePct >= 80
                ? 'text-teal-700 dark:text-teal-400'
                : report.survival.monteCarlo.survivalRatePct >= 50
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {`${report.survival.monteCarlo.survivalRatePct}%`}
          </div>
          <div className="mt-1 truncate text-[10px] tabular-nums text-zinc-400">
            {pack.kpis.mcSub(fmtAmt(report.survival.monteCarlo.p10EndAssetsReal))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            {pack.kpis.earliestTitle}
          </div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-zinc-900 dark:text-zinc-50">
            {report.reversePlan.earliestSafeRetireAge !== null
              ? `${report.reversePlan.earliestSafeRetireAge}${pack.ageUnit}`
              : '75+'}
          </div>
          <div className="mt-1 truncate text-[10px] text-zinc-400">
            {report.reversePlan.delayYearsNeeded === null
              ? pack.kpis.earliestBeyond
              : report.reversePlan.delayYearsNeeded > 0
                ? pack.kpis.earliestDelay(report.reversePlan.delayYearsNeeded)
                : report.reversePlan.delayYearsNeeded < 0
                  ? pack.kpis.earliestAhead(Math.abs(report.reversePlan.delayYearsNeeded))
                  : pack.kpis.earliestReady}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            {pack.reverse.projectedLabel(report.input.retireAge)}
          </div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-zinc-900 dark:text-zinc-50">
            {fmtAmt(report.atRetire.assetsAtRetireReal)}
          </div>
          <div className="mt-1 truncate text-[10px] tabular-nums text-zinc-400">
            {pack.kpis.sustainableTodaySub(fmtAmt(report.atRetire.sustainableMonthlyNominalAtRetire))}
          </div>
        </div>
      </div>

      {/* Full Lifecycle Recharts Curve */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
            {pack.chart.title}
          </span>
          <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-[10px] dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setChartScale('real')}
              className={`rounded-md px-2 py-0.5 font-semibold ${
                chartScale === 'real'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {pack.chart.todayMoneyTag}
            </button>
            <button
              type="button"
              onClick={() => setChartScale('nominal')}
              className={`rounded-md px-2 py-0.5 font-semibold ${
                chartScale === 'nominal'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {pack.chart.nominalMoneyTag}
            </button>
          </div>
        </div>

        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 14, right: 10, left: 0, bottom: 2 }}>
              <defs>
                <linearGradient id="retireMcBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={statusStyle.line} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={statusStyle.line} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="age"
                tickFormatter={(v) => `${v}${pack.ageUnit}`}
                minTickGap={26}
                tick={{ fontSize: 10, fill: axisColor }}
                tickLine={false}
                axisLine={{ stroke: gridStroke }}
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
                  const pt = payload[0].payload as (typeof chartData)[number];
                  const phaseName =
                    pt.phase === 'accumulating'
                      ? pack.chart.phaseAccum
                      : pt.phase === 'bridge'
                        ? pack.chart.phaseBridge
                        : pack.chart.phasePension;
                  return (
                    <div className="surface-elevated min-w-[185px] rounded-xl p-2.5 text-[11px] tabular-nums">
                      <div className="flex items-center justify-between gap-2 font-bold text-zinc-900 dark:text-zinc-50">
                        <span>{`${pt.age}${pack.ageUnit} (${pt.calendarYear})`}</span>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {phaseName}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-0.5">
                        <div className="flex justify-between gap-3">
                          <span className="text-zinc-400">{pack.chart.tooltipAssets}</span>
                          <span className="font-bold text-zinc-900 dark:text-zinc-50">
                            {fmtAmt(pt.displayVal)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-zinc-400">{pack.chart.tooltipGain}</span>
                          <span className="font-semibold text-teal-600 dark:text-teal-400">
                            {`${pt.annualInvestmentGainReal >= 0 ? '+' : ''}${fmtAmt(pt.annualInvestmentGainReal)}`}
                          </span>
                        </div>
                        {pt.annualPensionReal > 0 && (
                          <div className="flex justify-between gap-3">
                            <span className="text-zinc-400">{pack.chart.tooltipPension}</span>
                            <span className="font-semibold text-sky-600 dark:text-sky-400">
                              {`+${fmtAmt(pt.annualPensionReal)}`}
                            </span>
                          </div>
                        )}
                        {pt.annualSideIncomeReal > 0 && (
                          <div className="flex justify-between gap-3">
                            <span className="text-zinc-400">{pack.chart.tooltipSide}</span>
                            <span className="font-semibold text-violet-600 dark:text-violet-400">
                              {`+${fmtAmt(pt.annualSideIncomeReal)}`}
                            </span>
                          </div>
                        )}
                        {pt.annualExpenseReal > 0 && (
                          <div className="flex justify-between gap-3">
                            <span className="text-zinc-400">{pack.chart.tooltipExpense}</span>
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              {`-${fmtAmt(pt.annualExpenseReal)}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                x={report.input.retireAge}
                stroke={isDark ? '#FBBF24' : '#D97706'}
                strokeDasharray="4 4"
                label={{
                  value: pack.chart.retireMarker(report.input.retireAge),
                  position: 'insideTopRight',
                  fill: isDark ? '#FBBF24' : '#D97706',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              />
              {report.input.pensionStartAge > report.input.retireAge && (
                <ReferenceLine
                  x={report.input.pensionStartAge}
                  stroke={isDark ? '#38BDF8' : '#0284C7'}
                  strokeDasharray="4 4"
                  label={{
                    value: pack.chart.claimMarker(report.input.pensionStartAge),
                    position: 'insideTopLeft',
                    fill: isDark ? '#38BDF8' : '#0284C7',
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey="displayP90"
                stroke="none"
                fill="url(#retireMcBand)"
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="displayP10"
                stroke={statusStyle.line}
                strokeOpacity={0.35}
                strokeDasharray="3 3"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="displayVal"
                stroke={statusStyle.line}
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  const renderReversePlanTab = () => (
    <div className="animate-view-enter space-y-4">
      {/* Goal Slider + Startup FIRE Number Progress */}
      <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/75 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div>
          <div className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            {pack.reverse.targetHeroTitle}
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            {pack.reverse.targetHeroSub}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min={2000}
            max={40000}
            step={500}
            value={Math.min(40000, Math.max(2000, Number(input.targetMonthlyPensionToday) || 7000))}
            onChange={(e) => patchInput({ targetMonthlyPensionToday: e.target.value })}
            className="prob-slider flex-1"
          />
          <div className="flex items-center rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-950">
            <span className="text-xs font-bold text-zinc-400">{currencySymbol}</span>
            <input
              type="number"
              inputMode="decimal"
              value={input.targetMonthlyPensionToday}
              onChange={(e) => patchInput({ targetMonthlyPensionToday: e.target.value })}
              className="w-20 bg-transparent pl-1 text-sm font-extrabold tabular-nums text-zinc-900 focus:outline-none dark:text-zinc-50"
            />
          </div>
        </div>

        {/* Required Nest Egg vs Projected Progress */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
          <div className="rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/70 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">
              {pack.reverse.fireNumberLabel(report.input.retireAge)}
            </div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-zinc-900 dark:text-zinc-50">
              {fmtAmt(report.reversePlan.requiredAssetsAtRetireReal)}
            </div>
          </div>
          <div className="rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/70 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">
              {pack.reverse.projectedLabel(report.input.retireAge)}
            </div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-teal-700 dark:text-teal-400">
              {fmtAmt(report.atRetire.assetsAtRetireReal)}
            </div>
          </div>
          <div className="rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/70 dark:bg-zinc-950/70 dark:ring-zinc-800">
            <div className="text-[10px] text-zinc-400">
              {gapNum > 0 ? pack.reverse.gapLabel : pack.reverse.surplusLabel}
            </div>
            <div
              className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                gapNum > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-teal-700 dark:text-teal-400'
              }`}
            >
              {`${gapNum > 0 ? '-' : '+'}${fmtAmt(Math.abs(gapNum))}`}
            </div>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              report.reversePlan.isAlreadyOnTrack ? 'bg-teal-500' : 'bg-amber-500'
            }`}
            style={{ width: `${coveragePct}%` }}
          />
        </div>
      </div>

      {report.reversePlan.isAlreadyOnTrack && (
        <div className="flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs font-bold text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/12 dark:text-teal-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{pack.reverse.onTrackBanner(report.input.retireAge)}</span>
        </div>
      )}

      {/* 4 Independent Actionable Reverse Levers */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {/* Lever A: Monthly Savings */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div>
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-50">
              {pack.reverse.leverATitle}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {report.yearsToRetire > 0
                ? pack.reverse.leverADesc(
                    fmtAmt(report.reversePlan.requiredMonthlySavings),
                    fmtAmt(report.reversePlan.extraMonthlySavingsNeeded),
                    report.input.retireAge,
                  )
                : pack.reverse.leverAZeroYears}
            </p>
          </div>
          {report.yearsToRetire > 0 && !report.reversePlan.isAlreadyOnTrack && (
            <button
              type="button"
              onClick={() => {
                patchInput({ monthlySavings: report.reversePlan.requiredMonthlySavings });
                setTab('forecast');
              }}
              className="btn-press mt-3 inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-900 px-3 py-2 text-[11px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              <span>{pack.reverse.applyLeverBtn}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Lever B: Earliest Safe Retire Age */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div>
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-50">
              {pack.reverse.leverBTitle}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {report.reversePlan.earliestSafeRetireAge !== null &&
              report.reversePlan.delayYearsNeeded !== null
                ? pack.reverse.leverBDesc(
                    report.reversePlan.earliestSafeRetireAge,
                    report.reversePlan.delayYearsNeeded,
                  )
                : pack.reverse.leverBBeyond}
            </p>
          </div>
          {report.reversePlan.earliestSafeRetireAge !== null &&
            report.reversePlan.earliestSafeRetireAge !== report.input.retireAge && (
              <button
                type="button"
                onClick={() => {
                  patchInput({ retireAge: report.reversePlan.earliestSafeRetireAge! });
                  setTab('forecast');
                }}
                className="btn-press mt-3 inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-900 px-3 py-2 text-[11px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <span>{pack.reverse.applyLeverBtn}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
        </div>

        {/* Lever C: Barista FIRE Bridge Side Income */}
        <div className="flex flex-col justify-between rounded-2xl border border-teal-200/75 bg-teal-50/40 p-3.5 dark:border-teal-500/25 dark:bg-teal-500/8">
          <div>
            <div className="text-xs font-bold text-teal-900 dark:text-teal-200">
              {pack.reverse.leverCTitle}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {report.bridgeYears > 0 && report.reversePlan.bridgeSideIncomeToCloseGapToday
                ? pack.reverse.leverCDesc(
                    fmtAmt(report.reversePlan.bridgeSideIncomeToCloseGapToday),
                    fmtAmt(report.reversePlan.fireReductionBySideIncomeReal),
                    report.bridgeYears,
                  )
                : pack.reverse.leverCNoGap}
            </p>
          </div>
          {report.bridgeYears > 0 &&
            report.reversePlan.bridgeSideIncomeToCloseGapToday &&
            !report.reversePlan.isAlreadyOnTrack && (
              <button
                type="button"
                onClick={() => {
                  patchInput({
                    bridgeSideIncomeToday: report.reversePlan.bridgeSideIncomeToCloseGapToday!,
                  });
                  setTab('forecast');
                }}
                className="btn-press mt-3 inline-flex items-center justify-center gap-1 rounded-xl bg-teal-600 px-3 py-2 text-[11px] font-bold text-white dark:bg-teal-500 dark:text-zinc-950"
              >
                <span>{pack.reverse.applyLeverBtn}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
        </div>

        {/* Lever D: Return & Spend Sensitivity */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div>
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-50">
              {pack.reverse.leverDTitle}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {pack.reverse.leverDDesc(
                report.reversePlan.requiredAnnualReturnPct,
                fmtAmt(report.reversePlan.currentTrajectoryMonthlyToday),
                report.input.retireAge,
              )}
            </p>
          </div>
          {!report.reversePlan.isAlreadyOnTrack &&
            Number(report.reversePlan.currentTrajectoryMonthlyToday) > 0 && (
              <button
                type="button"
                onClick={() => {
                  patchInput({
                    targetMonthlyPensionToday: report.reversePlan.currentTrajectoryMonthlyToday,
                  });
                  setTab('forecast');
                }}
                className="btn-press mt-3 inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-bold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <span>{pack.reverse.applyLeverBtn}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
        </div>
      </div>

      {/* Seamless Ledger Sync CTA */}
      {existingLedger && onApplyToLedger ? (
        <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/90 via-white to-sky-50/60 p-4 dark:border-teal-500/30 dark:from-teal-500/12 dark:via-zinc-900 dark:to-sky-500/10">
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {pack.reverse.applyToLedgerSub}
          </p>
          <button
            type="button"
            onClick={handleApplyToLedger}
            className="btn-press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950"
          >
            <Target className="h-4 w-4" />
            <span>{pack.reverse.applyToLedgerBtn}</span>
          </button>
        </div>
      ) : standalone ? (
        <button
          type="button"
          onClick={onClose}
          className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          <span>{pack.reverse.openWorkbenchBtn}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );

  const renderPosterTab = () => (
    <div className="animate-view-enter space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200/75 bg-zinc-50/70 px-3 py-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex flex-wrap items-center gap-1">
          {(['zero_money', 'fuzzy_tier', 'full_amount'] as PosterPrivacyMode[]).map((pm) => (
            <button
              key={pm}
              type="button"
              onClick={() => setPrivacy(pm)}
              className={`btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
                privacy === pm
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
              }`}
            >
              {pm === 'zero_money' ? (
                <EyeOff className="h-3 w-3" />
              ) : pm === 'full_amount' ? (
                <Eye className="h-3 w-3" />
              ) : null}
              <span>{pack.poster.privacyLabels[pm]}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg bg-zinc-200/70 p-0.5 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setAspect('portrait')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                aspect === 'portrait'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Smartphone className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setAspect('square')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                aspect === 'square'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Square className="h-3 w-3" />
            </button>
          </div>
          <div className="inline-flex rounded-lg bg-zinc-200/70 p-0.5 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setPosterTheme('dark')}
              className={`rounded-md p-1.5 ${
                posterTheme === 'dark' ? 'bg-zinc-900 text-white' : 'text-zinc-500'
              }`}
            >
              <Moon className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setPosterTheme('light')}
              className={`rounded-md p-1.5 ${
                posterTheme === 'light' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-500'
              }`}
            >
              <Sun className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center rounded-2xl bg-zinc-100/90 p-3.5 dark:bg-zinc-950/80">
        <RetirementPosterCanvas
          report={report}
          privacy={privacy}
          aspect={aspect}
          theme={posterTheme}
          lang={lang}
          currencySymbol={currencySymbol}
          shareUrl={shareUrl}
          canvasRef={canvasRef}
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={savingPng}
          onClick={() => void handleSavePoster()}
          className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {savedNotice ? (
            <>
              <Check className="h-4 w-4 text-teal-400 dark:text-teal-600" />
              <span>{pack.poster.savedBtn}</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span>{pack.poster.downloadBtn}</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="btn-press inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span className="text-teal-700 dark:text-teal-300">{pack.poster.copiedLinkBtn}</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>{pack.poster.copyLinkBtn}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  const innerCard = (
    <div
      ref={
        standalone
          ? undefined
          : (el) => {
              panelRef.current = el;
            }
      }
      style={standalone ? undefined : panelStyle}
      onClick={(e) => e.stopPropagation()}
      className={
        standalone
          ? 'surface-elevated mx-auto flex w-full max-w-[820px] flex-col overflow-hidden rounded-3xl border border-zinc-200/80 shadow-2xl dark:border-zinc-800'
          : `${
              closing
                ? 'animate-slide-down-sheet sm:animate-modal-pop-out'
                : 'animate-slide-up-sheet sm:animate-pop-in'
            } mobile-sheet-panel surface-elevated flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[820px] sm:rounded-3xl`
      }
    >
      {/* Header + Drag Handle */}
      <div data-sheet-handle={standalone ? undefined : true} className="shrink-0">
        {!standalone && (
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
        )}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 sm:px-5 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-50">
                {pack.badge}
              </div>
              <p className="truncate text-[11px] text-zinc-400">{pack.subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {standalone && (
              <>
                <div className="hidden items-center gap-0.5 rounded-lg bg-zinc-100 p-0.5 xl:inline-flex dark:bg-zinc-800/90">
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrefs({ lang: opt.id })}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition ${
                        lang === opt.id
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-50'
                          : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      {opt.short}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const idx = LANG_OPTIONS.findIndex((o) => o.id === lang);
                    updatePrefs({ lang: LANG_OPTIONS[(idx + 1) % LANG_OPTIONS.length].id });
                  }}
                  className="btn-icon inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-600 xl:hidden dark:bg-zinc-800 dark:text-zinc-300"
                  aria-label="Language"
                >
                  <Globe className="h-3 w-3" />
                  <span>{LANG_OPTIONS.find((o) => o.id === lang)?.short ?? '简中'}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={standalone ? onClose : requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Unified Hub A Top Switcher (Stage Wealth Goal <-> Early Retirement & Pension) */}
        {!standalone && !embedded && onSwitchToWealthGoal && (
          <div className="grid grid-cols-2 gap-1 border-b border-zinc-100 bg-zinc-50/75 px-4 py-1.5 dark:border-zinc-800 dark:bg-zinc-900/50">
            <button
              type="button"
              onClick={onSwitchToWealthGoal}
              className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-white/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
            >
              <Target className="h-3.5 w-3.5 text-amber-500" />
              <span className="truncate">阶段目标反推</span>
            </button>
            <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900">
              <TrendingUp className="h-3.5 w-3.5" />
              <span className="truncate">早退与养老金</span>
            </div>
          </div>
        )}

        {/* 3 Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-zinc-100 bg-zinc-50/75 px-4 py-2 dark:border-zinc-800 dark:bg-zinc-900/50">
          {(
            [
              { id: 'forecast' as const, label: pack.tabs.forecast },
              { id: 'plan' as const, label: pack.tabs.plan },
              { id: 'poster' as const, label: pack.tabs.poster },
            ]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`btn-press truncate rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 hover:bg-white/80 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="sheet-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        {tab === 'forecast'
          ? renderForecastTab()
          : tab === 'plan'
            ? renderReversePlanTab()
            : renderPosterTab()}
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div className="space-y-4">
        {/* Clean Inline Sub-Tabs inside Global Analysis */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-100/90 p-1 dark:bg-zinc-900/90">
          {(
            [
              { id: 'forecast' as const, label: pack.tabs.forecast },
              { id: 'plan' as const, label: pack.tabs.plan },
              { id: 'poster' as const, label: pack.tabs.poster },
            ]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`btn-press truncate rounded-xl px-3 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'forecast'
          ? renderForecastTab()
          : tab === 'plan'
            ? renderReversePlanTab()
            : renderPosterTab()}

        {lightboxData && (
          <PosterSaveLightbox
            dataUrl={lightboxData.dataUrl}
            filename={lightboxData.filename}
            lang={lang}
            onClose={() => setLightboxData(null)}
          />
        )}
      </div>
    );
  }

  if (standalone) {
    return (
      <>
        <div className="min-h-app-screen hero-ambient flex flex-col items-center justify-center px-3 py-5 sm:px-6 sm:py-8">
          {innerCard}
        </div>
        {lightboxData && (
          <PosterSaveLightbox
            dataUrl={lightboxData.dataUrl}
            filename={lightboxData.filename}
            lang={lang}
            onClose={() => setLightboxData(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div
        ref={backdropRef}
        style={backdropStyle}
        onClick={requestClose}
        className={`${
          closing ? 'animate-backdrop-out' : 'animate-backdrop-in'
        } duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
      >
        {innerCard}
      </div>
      {lightboxData && (
        <PosterSaveLightbox
          dataUrl={lightboxData.dataUrl}
          filename={lightboxData.filename}
          lang={lang}
          onClose={() => setLightboxData(null)}
        />
      )}
    </>
  );
}
