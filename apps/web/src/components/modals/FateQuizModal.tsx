import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Smartphone,
  Sun,
  TrendingUp,
  Unlock,
  X,
} from 'lucide-react';
import {
  MILESTONE_TIERS,
  buildLedgerFromQuiz,
  evaluateFateCard,
  recommendNextMilestone,
  type Entry,
  type FateCardKind,
  type Ledger,
  type PrePeriod,
  type QuizAnswers,
  type QuizLedgerBundle,
} from '@yuliu/shared';
import { BrandMark } from '../common/BrandMark.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import {
  formatPosterAmount,
  getFateLocale,
  type PosterAspect,
  type PosterPrivacyMode,
} from '../../lib/fateCopy.js';
import { usePreferences, type LangMode } from '../../lib/preferences.js';
import { saveCanvasAsPng } from '../../lib/savePosterImage.js';
import { FatePosterCanvas } from './FatePosterCanvas.js';
import { PosterSaveLightbox } from './PosterSaveLightbox.js';

export interface FateQuizModalProps {
  /** 'quiz' starts at the 5-step interactive questionnaire; 'ledger' immediately reveals the Fate Card for an existing ledger */
  initialMode?: 'quiz' | 'ledger';
  /** When opened directly via `/?quiz=1` or `#quiz`, render as full-screen focused landing experience */
  standalone?: boolean;
  /** Existing ledger context when initialMode === 'ledger' */
  existingLedger?: {
    ledger: Ledger;
    prePeriod: PrePeriod;
    entries: Entry[];
  } | null;
  /** Convert quiz result into a real persisted Ledger inside workspace */
  onConvertQuizToLedger?: (bundle: QuizLedgerBundle, targetNetWorth?: string) => void;
  onClose: () => void;
}

const LANG_OPTIONS: Array<{ id: LangMode; short: string }> = [
  { id: 'zh-CN', short: '简中' },
  { id: 'zh-TW', short: '繁中' },
  { id: 'en-US', short: 'EN' },
  { id: 'ja-JP', short: '日本語' },
  { id: 'ko-KR', short: '한국어' },
];

const EXPENSE_RATIOS = [0.35, 0.55, 0.75, 0.95, 1.1] as const;

export function FateQuizModal({
  initialMode = 'quiz',
  standalone = false,
  existingLedger = null,
  onConvertQuizToLedger,
  onClose,
}: FateQuizModalProps) {
  const { prefs, resolvedTheme, currencySymbol, updatePrefs } = usePreferences();
  const lang = prefs.lang;
  const pack = useMemo(() => getFateLocale(lang), [lang]);

  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose, { active: !standalone, enableSwipeDown: !standalone });

  const [mode, setMode] = useState<'quiz' | 'reveal'>(
    initialMode === 'ledger' && existingLedger ? 'reveal' : 'quiz',
  );
  const [sourceKind, setSourceKind] = useState<'quiz' | 'ledger'>(
    initialMode === 'ledger' && existingLedger ? 'ledger' : 'quiz',
  );
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // 5-Step Quiz Answers
  const [answers, setAnswers] = useState<QuizAnswers>({
    currentCash: '15000',
    monthlyIncome: '12000',
    monthlyExpense: '6500',
    debtMonthly: '0',
    debtMonthsLeft: 0,
    goalMode: 'baseline',
    investMonthly: '2500',
    investAprPct: '7',
    bigSpendAmount: '50000',
    bigSpendMonthsLater: 6,
    targetNetWorth: '',
  });

  // Poster Studio Controls
  const [selectedCard, setSelectedCard] = useState<FateCardKind>('leap');
  const [privacy, setPrivacy] = useState<PosterPrivacyMode>('zero_money');
  const [aspect, setAspect] = useState<PosterAspect>('portrait');
  const [posterTheme, setPosterTheme] = useState<'dark' | 'light'>(
    resolvedTheme === 'dark' ? 'dark' : 'light',
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [savingPng, setSavingPng] = useState(false);
  const [lightboxData, setLightboxData] = useState<{ dataUrl: string; filename: string } | null>(
    null,
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const recommendedMilestone = useMemo(
    () => recommendNextMilestone(Number(answers.currentCash) || 0),
    [answers.currentCash],
  );
  const effectiveTarget =
    answers.targetNetWorth && Number(answers.targetNetWorth) > (Number(answers.currentCash) || 0)
      ? answers.targetNetWorth
      : String(recommendedMilestone.amount);

  const quizBundle = useMemo<QuizLedgerBundle>(
    () =>
      buildLedgerFromQuiz(
        {
          ...answers,
          targetNetWorth: effectiveTarget,
        },
        {
          ledgerName:
            lang === 'en-US'
              ? 'My Fate Plan'
              : lang === 'ja-JP'
                ? 'マイ運命プラン'
                : lang === 'ko-KR'
                  ? '나의 운명 플랜'
                  : lang === 'zh-TW'
                    ? '我的命運籤帳本'
                    : '我的命运签账本',
        },
      ),
    [answers, effectiveTarget, lang],
  );

  const report = useMemo(() => {
    if (sourceKind === 'ledger' && existingLedger) {
      return evaluateFateCard(
        existingLedger.ledger,
        existingLedger.prePeriod,
        existingLedger.entries,
      );
    }
    return evaluateFateCard(quizBundle.ledger, quizBundle.prePeriod, quizBundle.entries, {
      targetNetWorth: effectiveTarget,
    });
  }, [sourceKind, existingLedger, quizBundle, effectiveTarget]);

  // Automatically focus the engine-recommended primary card upon entering Reveal
  useEffect(() => {
    if (mode === 'reveal') {
      setSelectedCard(report.primaryCard);
    }
  }, [mode, report.primaryCard]);

  const quizShareUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://yuliu.anywhere.ltd/?quiz=1';
    const origin = window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://yuliu.anywhere.ltd';
    return `${origin}/?quiz=1&lang=${lang}`;
  }, [lang]);

  const handleDownloadPoster = async () => {
    const canvas = canvasRef.current;
    if (!canvas || savingPng) return;
    setSavingPng(true);
    try {
      const tag = pack.tabs[selectedCard].short.replace(/\s+/g, '_');
      const prefix =
        lang === 'en-US'
          ? `Yuliu_Fate_${tag}`
          : lang === 'ja-JP'
            ? `予流運命カード_${tag}`
            : lang === 'ko-KR'
              ? `예류운명카드_${tag}`
              : `预流命运签_${tag}`;
      const filename = `${prefix}_${privacy}.png`;
      const outcome = await saveCanvasAsPng(canvas, filename, pack.quizBadge);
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

  const handleCopyQuizLink = async () => {
    try {
      await navigator.clipboard.writeText(quizShareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleConvert = () => {
    if (!onConvertQuizToLedger) return;
    onConvertQuizToLedger(quizBundle, effectiveTarget);
  };

  const expensePresets = useMemo(() => {
    const inc = Math.max(3000, Number(answers.monthlyIncome) || 10000);
    return EXPENSE_RATIOS.map((ratio, idx) => {
      const val = Math.max(500, Math.round((inc * ratio) / 100) * 100);
      return {
        label: pack.steps.expenseRatioLabels[idx],
        value: String(val),
      };
    });
  }, [answers.monthlyIncome, pack.steps.expenseRatioLabels]);

  const arch = pack.archetypes[report.archetypeId];
  const cardIcons: Record<FateCardKind, typeof Flame> = {
    reef: ShieldAlert,
    leap: TrendingUp,
    runway: Compass,
    freedom: Unlock,
  };

  const renderQuizStep = () => {
    if (step === 1) {
      return (
        <div key="q1" className="animate-view-enter space-y-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
              {pack.steps.cashTitle}
            </h2>
            <p className="mt-1.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
              {pack.steps.cashSub}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {pack.steps.cashChips.map((chip) => {
              const active = answers.currentCash === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setAnswers((a) => ({ ...a, currentCash: chip.value }));
                  }}
                  className={`btn-press flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/80 ring-2 ring-teal-500/25 dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700'
                  }`}
                >
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    {chip.label}
                  </span>
                  <span className="mt-1 text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                    {formatPosterAmount(chip.value, 'full_amount', lang, currencySymbol)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-zinc-400">
              {currencySymbol}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={answers.currentCash}
              onChange={(e) => setAnswers((a) => ({ ...a, currentCash: e.target.value }))}
              placeholder={pack.customAmountPlaceholder}
              className="w-full rounded-2xl border border-zinc-200 bg-white py-3.5 pl-10 pr-4 text-lg font-bold tabular-nums text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            />
          </div>
        </div>
      );
    }

    if (step === 2) {
      return (
        <div key="q2" className="animate-view-enter space-y-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
              {pack.steps.incomeTitle}
            </h2>
            <p className="mt-1.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
              {pack.steps.incomeSub}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {pack.steps.incomeChips.map((chip) => {
              const active = answers.monthlyIncome === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    const incNum = Number(chip.value) || 10000;
                    const smartExp = String(Math.round((incNum * 0.55) / 100) * 100);
                    setAnswers((a) => ({
                      ...a,
                      monthlyIncome: chip.value,
                      monthlyExpense: smartExp,
                      investMonthly: String(Math.max(500, Math.round((incNum * 0.2) / 100) * 100)),
                    }));
                  }}
                  className={`btn-press flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/80 ring-2 ring-teal-500/25 dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700'
                  }`}
                >
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    {chip.label}
                  </span>
                  <span className="mt-1 text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                    {`${formatPosterAmount(chip.value, 'full_amount', lang, currencySymbol)}${pack.perMonthUnit}`}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-zinc-400">
              {currencySymbol}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={answers.monthlyIncome}
              onChange={(e) => setAnswers((a) => ({ ...a, monthlyIncome: e.target.value }))}
              placeholder={pack.customAmountPlaceholder}
              className="w-full rounded-2xl border border-zinc-200 bg-white py-3.5 pl-10 pr-4 text-lg font-bold tabular-nums text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            />
          </div>
        </div>
      );
    }

    if (step === 3) {
      return (
        <div key="q3" className="animate-view-enter space-y-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
              {pack.steps.expenseTitle}
            </h2>
            <p className="mt-1.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
              {pack.steps.expenseSub}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {expensePresets.map((chip) => {
              const active = answers.monthlyExpense === chip.value;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, monthlyExpense: chip.value }))}
                  className={`btn-press flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/80 ring-2 ring-teal-500/25 dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700'
                  }`}
                >
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    {chip.label}
                  </span>
                  <span className="mt-1 text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                    {`${formatPosterAmount(chip.value, 'full_amount', lang, currencySymbol)}${pack.perMonthUnit}`}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-zinc-400">
              {currencySymbol}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={answers.monthlyExpense}
              onChange={(e) => setAnswers((a) => ({ ...a, monthlyExpense: e.target.value }))}
              placeholder={pack.customAmountPlaceholder}
              className="w-full rounded-2xl border border-zinc-200 bg-white py-3.5 pl-10 pr-4 text-lg font-bold tabular-nums text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            />
          </div>
        </div>
      );
    }

    if (step === 4) {
      const noDebt = Number(answers.debtMonthly) <= 0 || answers.debtMonthsLeft <= 0;
      return (
        <div key="q4" className="animate-view-enter space-y-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
              {pack.steps.debtTitle}
            </h2>
            <p className="mt-1.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
              {pack.steps.debtSub}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setAnswers((a) => ({ ...a, debtMonthly: '0', debtMonthsLeft: 0 }));
              setStep(5);
            }}
            className={`btn-press flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
              noDebt
                ? 'border-teal-500/60 bg-teal-50/70 dark:border-teal-500/50 dark:bg-teal-500/12'
                : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60'
            }`}
          >
            <div>
              <div className="text-sm font-bold text-teal-800 dark:text-teal-300">
                {pack.steps.debtNoneTitle}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {pack.steps.debtNoneSub}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            {pack.steps.debtPresets.map((preset) => {
              const active =
                answers.debtMonthly === preset.monthly && answers.debtMonthsLeft === preset.months;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setAnswers((a) => ({
                      ...a,
                      debtMonthly: preset.monthly,
                      debtMonthsLeft: preset.months,
                    }))
                  }
                  className={`btn-press flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/20 dark:border-rose-400 dark:bg-rose-500/15'
                      : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60'
                  }`}
                >
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {preset.label}
                  </span>
                  <span className="mt-1 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                    {preset.sub}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {`${pack.steps.debtCustomMonthly} (${currencySymbol})`}
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={answers.debtMonthly}
                onChange={(e) => {
                  const val = e.target.value;
                  setAnswers((a) => ({
                    ...a,
                    debtMonthly: val,
                    debtMonthsLeft: Number(val) > 0 && a.debtMonthsLeft === 0 ? 12 : a.debtMonthsLeft,
                  }));
                }}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-bold tabular-nums text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {pack.steps.debtCustomMonths}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={360}
                value={answers.debtMonthsLeft}
                onChange={(e) =>
                  setAnswers((a) => ({
                    ...a,
                    debtMonthsLeft: Math.max(0, Math.min(360, Number(e.target.value) || 0)),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-bold tabular-nums text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
              />
            </label>
          </div>
        </div>
      );
    }

    // Step 5: Future route + Next Asset Leap Milestone
    return (
      <div key="q5" className="animate-view-enter space-y-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
            {pack.steps.goalTitle}
          </h2>
          <p className="mt-1.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            {pack.steps.goalSub}
          </p>
        </div>

        <div className="space-y-2.5">
          {(
            [
              {
                id: 'baseline' as const,
                title: pack.steps.goalBaselineTitle,
                sub: pack.steps.goalBaselineSub,
                icon: Compass,
              },
              {
                id: 'invest' as const,
                title: pack.steps.goalInvestTitle,
                sub: pack.steps.goalInvestSub,
                icon: TrendingUp,
              },
              {
                id: 'big_spend' as const,
                title: pack.steps.goalBigSpendTitle,
                sub: pack.steps.goalBigSpendSub,
                icon: Flame,
              },
            ]
          ).map((opt) => {
            const Icon = opt.icon;
            const active = answers.goalMode === opt.id;
            return (
              <div
                key={opt.id}
                className={`rounded-2xl border transition ${
                  active
                    ? 'border-teal-600 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-500/12'
                    : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, goalMode: opt.id }))}
                  className="flex w-full items-center gap-3 p-3.5 text-left"
                >
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-zinc-950'
                        : 'bg-white text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-zinc-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      {opt.title}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{opt.sub}</div>
                  </div>
                </button>

                {active && opt.id === 'invest' && (
                  <div className="grid grid-cols-2 gap-2.5 border-t border-teal-200/60 px-3.5 py-3 dark:border-teal-500/20">
                    <label className="block">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {`${pack.steps.goalInvestMonthlyLabel} (${currencySymbol})`}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        value={answers.investMonthly ?? '2500'}
                        onChange={(e) =>
                          setAnswers((a) => ({ ...a, investMonthly: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {pack.steps.goalInvestAprLabel}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        value={answers.investAprPct ?? '7'}
                        onChange={(e) =>
                          setAnswers((a) => ({ ...a, investAprPct: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                  </div>
                )}

                {active && opt.id === 'big_spend' && (
                  <div className="grid grid-cols-2 gap-2.5 border-t border-teal-200/60 px-3.5 py-3 dark:border-teal-500/20">
                    <label className="block">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {`${pack.steps.goalBigSpendAmountLabel} (${currencySymbol})`}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        value={answers.bigSpendAmount ?? '50000'}
                        onChange={(e) =>
                          setAnswers((a) => ({ ...a, bigSpendAmount: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {pack.steps.goalBigSpendWhenLabel}
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={48}
                        value={answers.bigSpendMonthsLater ?? 6}
                        onChange={(e) =>
                          setAnswers((a) => ({
                            ...a,
                            bigSpendMonthsLater: Math.max(1, Math.min(48, Number(e.target.value) || 6)),
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Next Asset Leap Target Selector */}
        <div className="pt-1">
          <div className="mb-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            {pack.steps.targetTierTitle}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MILESTONE_TIERS.filter((t) => t.amount > (Number(answers.currentCash) || 0))
              .slice(0, 5)
              .map((tier) => {
                const active = Number(effectiveTarget) === tier.amount;
                return (
                  <button
                    key={tier.key}
                    type="button"
                    onClick={() => setAnswers((a) => ({ ...a, targetNetWorth: String(tier.amount) }))}
                    className={`btn-press rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {pack.formatTierLabel(tier.key, tier.amount, currencySymbol)}
                  </button>
                );
              })}
          </div>
        </div>
      </div>
    );
  };

  const renderRevealStudio = () => {
    return (
      <div className="animate-view-enter space-y-4">
        {/* Species Archetype Hero Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-600/12 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 dark:bg-teal-400/15 dark:text-teal-300">
                <Sparkles className="h-3 w-3" />
                <span>{arch.name}</span>
              </span>
              <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[11px] font-bold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {`${pack.gradeLabel} ${report.grade}`}
              </span>
              {sourceKind === 'ledger' && (
                <span className="text-[11px] text-zinc-400">{pack.fromLedgerBanner}</span>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {arch.desc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSourceKind('quiz');
              setMode('quiz');
              setStep(1);
            }}
            className="btn-press inline-flex shrink-0 items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{sourceKind === 'ledger' ? pack.switchToQuizBtn : pack.retakeQuizBtn}</span>
          </button>
        </div>

        {/* 4 Switchable Fate Card Tabs */}
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {(['reef', 'leap', 'runway', 'freedom'] as FateCardKind[]).map((kind) => {
            const Icon = cardIcons[kind];
            const active = selectedCard === kind;
            return (
              <button
                key={kind}
                type="button"
                onClick={() => setSelectedCard(kind)}
                className={`btn-press flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-100/90 text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-800/80 dark:text-zinc-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{pack.tabs[kind].label}</span>
              </button>
            );
          })}
        </div>

        {/* Poster Controls: Privacy Mode + Format + Theme */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200/75 bg-zinc-50/70 px-3 py-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-1">
            {(['zero_money', 'fuzzy_tier', 'full_amount'] as PosterPrivacyMode[]).map((pm) => {
              const active = privacy === pm;
              return (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPrivacy(pm)}
                  className={`btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
                    active
                      ? 'bg-teal-600 text-white'
                      : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700'
                  }`}
                >
                  {pm === 'zero_money' ? (
                    <EyeOff className="h-3 w-3" />
                  ) : pm === 'full_amount' ? (
                    <Eye className="h-3 w-3" />
                  ) : null}
                  <span>{pack.privacyLabels[pm]}</span>
                </button>
              );
            })}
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
                <span className="hidden sm:inline">{pack.aspectLabels.portrait}</span>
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
                <span className="hidden sm:inline">{pack.aspectLabels.square}</span>
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-zinc-200/70 p-0.5 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => setPosterTheme('dark')}
                title={pack.themeDark}
                className={`rounded-md p-1.5 ${
                  posterTheme === 'dark'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Moon className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setPosterTheme('light')}
                title={pack.themeLight}
                className={`rounded-md p-1.5 ${
                  posterTheme === 'light'
                    ? 'bg-white text-zinc-900 shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Sun className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Live 2x Retina Fate Poster Canvas with REAL QR Code */}
        <div className="flex items-center justify-center rounded-2xl bg-zinc-100/90 p-3.5 dark:bg-zinc-950/80">
          <FatePosterCanvas
            report={report}
            cardKind={selectedCard}
            privacy={privacy}
            aspect={aspect}
            theme={posterTheme}
            lang={lang}
            currencySymbol={currencySymbol}
            quizShareUrl={quizShareUrl}
            canvasRef={canvasRef}
          />
        </div>

        {/* Share & Save Action Row */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={savingPng}
            onClick={() => void handleDownloadPoster()}
            className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4 text-teal-400 dark:text-teal-600" />
                <span>
                  {lang === 'en-US'
                    ? 'Saved!'
                    : lang === 'ja-JP'
                      ? '保存しました'
                      : lang === 'ko-KR'
                        ? '저장되었습니다'
                        : lang === 'zh-TW'
                          ? '已儲存海報'
                          : '已保存海报'}
                </span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>{pack.downloadPosterBtn}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyQuizLink()}
            className="btn-press inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs font-bold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span className="text-teal-700 dark:text-teal-300">{pack.copiedLinkBtn}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>{pack.copyLinkBtn}</span>
              </>
            )}
          </button>
        </div>

        {/* Seamless Deep-Planning Conversion Banner (Quiz Mode Only) */}
        {sourceKind === 'quiz' && onConvertQuizToLedger && (
          <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/90 via-white to-sky-50/60 p-4 dark:border-teal-500/30 dark:from-teal-500/12 dark:via-zinc-900 dark:to-sky-500/10">
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {pack.importToLedgerSub}
            </p>
            <button
              type="button"
              onClick={handleConvert}
              className="btn-press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
            >
              <Sparkles className="h-4 w-4" />
              <span>{pack.importToLedgerBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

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
          ? 'surface-elevated mx-auto flex w-full max-w-[680px] flex-col overflow-hidden rounded-3xl border border-zinc-200/80 shadow-2xl dark:border-zinc-800'
          : `${
              closing
                ? 'animate-slide-down-sheet sm:animate-modal-pop-out'
                : 'animate-slide-up-sheet sm:animate-pop-in'
            } mobile-sheet-panel surface-elevated flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[90dvh] sm:max-w-[680px] sm:rounded-3xl`
      }
    >
      {/* Top Drag Handle + Brand Header + Language Switcher */}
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
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  {pack.quizBadge}
                </span>
                {mode === 'quiz' && (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 tabular-nums dark:bg-teal-500/15 dark:text-teal-300">
                    {pack.stepOf(step, 5)}
                  </span>
                )}
              </div>
              {mode === 'quiz' && (
                <p className="truncate text-[11px] text-zinc-400">{pack.quizSubtitle}</p>
              )}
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
                    const next = LANG_OPTIONS[(idx + 1) % LANG_OPTIONS.length];
                    updatePrefs({ lang: next.id });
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

        {/* Smooth 5-Step Progress Track */}
        {mode === 'quiz' && (
          <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800/80">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-300 ease-out"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="sheet-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        {mode === 'quiz' ? renderQuizStep() : renderRevealStudio()}
      </div>

      {/* Sticky Quiz Step Navigation Footer */}
      {mode === 'quiz' && (
        <div className="safe-bottom flex shrink-0 items-center justify-between gap-3 border-t border-zinc-100 bg-white/95 px-4 py-3 sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/95">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{pack.backBtn}</span>
            </button>
          ) : (
            <div className="text-[11px] font-medium text-zinc-400">{pack.brandTagline}</div>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <span>{pack.nextBtn}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSourceKind('quiz');
                setMode('reveal');
              }}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{pack.revealBtn}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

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
