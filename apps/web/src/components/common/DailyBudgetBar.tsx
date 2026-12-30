import { useMemo, useRef, useState } from 'react';
import {
  Banknote,
  BarChart3,
  Bus,
  ChevronDown,
  CreditCard,
  Gamepad2,
  HeartPulse,
  Plus,
  Receipt,
  Settings2,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import {
  D,
  computeMonthlyDailyBudgetSummary,
  extractInlineMoneyMath,
  summarizeDailyExpensesHistory,
  type DailyExpenseCategory,
  type DailyExpenseItem,
  type DailyExpensePayMethod,
  type Entry,
  type Ledger,
  type PrePeriod,
} from '@yuliu/shared';
import {
  DAILY_EXPENSE_CATEGORY_LABEL,
  DAILY_EXPENSE_CATEGORY_OPTIONS,
  fmtMoney,
  getLocalTodayIso,
} from '../../lib/format.js';
import { isTouchLikeViewport } from '../../lib/mobileCompat.js';
import { usePreferences } from '../../lib/preferences.js';
import { FloatingMathToolbar, MATH_OPS, MoneyMathInput } from './MoneyMathInput.js';

const CATEGORY_ICON: Record<DailyExpenseCategory, typeof Utensils> = {
  food: Utensils,
  transport: Bus,
  shopping: ShoppingBag,
  entertainment: Gamepad2,
  medical: HeartPulse,
  other: Receipt,
};

const CATEGORY_BAR_COLOR: Record<DailyExpenseCategory, string> = {
  food: 'bg-teal-500',
  transport: 'bg-sky-500',
  shopping: 'bg-violet-500',
  entertainment: 'bg-amber-500',
  medical: 'bg-rose-500',
  other: 'bg-zinc-400',
};

function guessCategoryFromNote(note: string): DailyExpenseCategory | null {
  const s = note.trim().toLowerCase();
  if (!s) return null;
  if (/餐|饭|吃|面|粉|奶茶|咖啡|外卖|早|午|晚|宵夜|火锅|烧烤|水果|菜|食|food|lunch|dinner|breakfast|coffee|meal|cafe|ランチ|ディナー|食費|식사|커피/.test(s)) {
    return 'food';
  }
  if (/车|地铁|公交|油|高速|停车|高铁|机票|出行|通勤|滴滴|taxi|uber|metro|bus|train|gas|fuel|交通|電車|택시|지하철/.test(s)) {
    return 'transport';
  }
  if (/买|购|超市|衣|鞋|日用|淘宝|京东|拼多多|网购|数码|书|shop|mart|store|buy|amazon|買|쇼핑/.test(s)) {
    return 'shopping';
  }
  if (/影|游|玩|唱|酒|演出|旅行|门票|健身|会员|movie|game|gym|party|travel|映画|영화|여행/.test(s)) {
    return 'entertainment';
  }
  if (/药|医|体检|挂号|诊|牙|医院|clinic|med|hospital|doctor|薬|病院|병원|약/.test(s)) {
    return 'medical';
  }
  return null;
}

function guessPayMethodFromText(raw: string): DailyExpensePayMethod | null {
  if (/刷卡|信用卡|花呗|白条|credit\s*card|\bcard\b|\bcc\b|visa|mastercard|カード|クレカ|신용|카드/i.test(raw)) {
    return 'credit_card';
  }
  if (/现金|储蓄卡|微信零钱|零钱|\bcash\b|\bdebit\b|現金|현금/i.test(raw)) {
    return 'cash';
  }
  return null;
}

/** Parses quick one-line daily expense text like "午饭 18+12", "聚餐 360/4 刷卡", "38.5", or "coffee 18 card" */
export function parseQuickDailyExpense(
  raw: string,
  selectedCategory: DailyExpenseCategory,
  categoryTouched: boolean,
  selectedPayMethod: DailyExpensePayMethod = 'cash',
  payMethodTouched = false,
): {
  amount: string;
  note: string;
  category: DailyExpenseCategory;
  payMethod: DailyExpensePayMethod;
  hadExpression: boolean;
} | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const extracted = extractInlineMoneyMath(trimmed);
  if (!extracted || extracted.evaluated.value.lte(0)) return null;
  const inferredPay = !payMethodTouched ? guessPayMethodFromText(trimmed) : null;
  const noteRaw = extracted.remainingText;
  const strippedNote = noteRaw
    .replace(/(?:^|\s)(?:刷卡|信用卡|花呗|白条|现金|储蓄卡|credit\s*card|card|cash|debit|クレカ|カード|現金|신용카드|카드|현금)(?=\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const note = strippedNote || noteRaw;
  const inferredCat = !categoryTouched ? guessCategoryFromNote(note) : null;
  return {
    amount: extracted.evaluated.value.toFixed(2),
    note,
    category: inferredCat ?? selectedCategory,
    payMethod: inferredPay ?? selectedPayMethod,
    hadExpression: extracted.evaluated.hadExpression,
  };
}

interface DailyBudgetBarProps {
  ledger: Ledger;
  prePeriod?: PrePeriod | null;
  entries: Entry[];
  readOnly?: boolean;
  compact?: boolean;
  onAddDailyExpense?: (item: Omit<DailyExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteDailyExpense?: (id: string) => void;
  onSetDailyBudgetOverride?: (amount: string | null) => void;
  onCalibrateLivingBudget?: (amount: string, livingEntryId: string | null) => void;
  onOpenPrePeriodEditor?: () => void;
  onJumpToDate?: (date: string) => void;
}

export function DailyBudgetBar({
  ledger,
  prePeriod = null,
  entries,
  readOnly = false,
  compact = false,
  onAddDailyExpense,
  onDeleteDailyExpense,
  onSetDailyBudgetOverride,
  onCalibrateLivingBudget,
  onOpenPrePeriodEditor,
  onJumpToDate,
}: DailyBudgetBarProps) {
  const { currencySymbol, tr } = usePreferences();
  const today = getLocalTodayIso();
  const currentMonthKey = today.slice(0, 7);

  const summary = useMemo(
    () => computeMonthlyDailyBudgetSummary(ledger, entries, currentMonthKey, today, prePeriod),
    [ledger, entries, currentMonthKey, today, prePeriod],
  );
  const reviewReport = useMemo(
    () => summarizeDailyExpensesHistory(ledger, entries, today),
    [ledger, entries, today],
  );

  const quickInputRef = useRef<HTMLInputElement>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [reviewMonthKey, setReviewMonthKey] = useState<string>('');
  const [quickInput, setQuickInput] = useState('');
  const [quickFocused, setQuickFocused] = useState(false);
  const [category, setCategory] = useState<DailyExpenseCategory>('food');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [payMethod, setPayMethod] = useState<DailyExpensePayMethod>('cash');
  const [payMethodTouched, setPayMethodTouched] = useState(false);
  const [logDate, setLogDate] = useState(today);
  const [showList, setShowList] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(
    ledger.dailyBudgetMonthlyOverride ?? (D(summary.budgetMonthly).gt(0) ? summary.budgetMonthly : '2500'),
  );

  const isTouch = isTouchLikeViewport();
  const isPrePeriod = summary.mode === 'pre_period';
  const hasBudget = D(summary.budgetMonthly).gt(0);
  const hasRegularBudget = D(summary.regularMonthlyBudget).gt(0);
  const isOver = D(summary.overspend).gt(0);
  const isNear = !isOver && hasBudget && summary.usedPct >= 80;
  const hasCardSpent = D(summary.creditCardSpentThisMonth).gt(0);
  const hasCardOver = D(summary.creditCardOverspend).gt(0);
  const hasCashOver = D(summary.cashOverspend).gt(0);
  const barWidth = Math.min(100, Math.max(0, summary.usedPct));
  const preRangeText = `${summary.periodStart.slice(5)}–${summary.periodEndInclusive.slice(5)}`;

  const activeReviewMonth =
    reviewReport.months.find((m) => m.monthKey === reviewMonthKey) ??
    reviewReport.months[0] ??
    null;

  const parsedPreview = useMemo(
    () =>
      parseQuickDailyExpense(
        quickInput,
        category,
        categoryTouched,
        payMethod,
        payMethodTouched,
      ),
    [quickInput, category, categoryTouched, payMethod, payMethodTouched],
  );
  const effectivePayMethod = parsedPreview?.payMethod ?? payMethod;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !onAddDailyExpense || !parsedPreview) return;
    onAddDailyExpense({
      date: logDate || today,
      amount: parsedPreview.amount,
      category: parsedPreview.category,
      payMethod: parsedPreview.payMethod,
      note: parsedPreview.note || DAILY_EXPENSE_CATEGORY_LABEL[parsedPreview.category],
    });
    setQuickInput('');
    setCategoryTouched(false);
    setPayMethodTouched(false);
  };

  const handleSaveBudget = () => {
    if (!onSetDailyBudgetOverride) return;
    const clean = budgetDraft.trim();
    if (!clean || Number.isNaN(Number(clean)) || Number(clean) <= 0) {
      onSetDailyBudgetOverride(null);
    } else {
      onSetDailyBudgetOverride(D(clean).toFixed(2));
    }
    setEditingBudget(false);
  };

  return (
    <section className="surface-card rounded-2xl px-4 py-3">
      {/* Cohesive Status + Uniform Action Pills (2 structured rows on mobile/compact so pills NEVER squeeze or overlap!) */}
      <div
        className={`flex gap-2.5 text-xs ${
          compact
            ? 'flex-col'
            : 'flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'
        }`}
      >
        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-1.5 ${
            compact ? 'w-full' : 'w-full sm:min-w-0 sm:flex-1'
          }`}
        >
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
            <Wallet className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            <span>{isPrePeriod ? '过渡期日常' : '本月日常'}</span>
            {isPrePeriod && !compact && (
              <span className="text-[11px] font-normal text-zinc-400 tabular-nums">
                {`(${preRangeText})`}
              </span>
            )}
          </span>

          {/* Compact Inline Progress Pill */}
          <div className="flex items-center gap-2 tabular-nums">
            {hasBudget && (
              <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100 sm:block dark:bg-zinc-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOver
                      ? 'bg-rose-500'
                      : isNear
                        ? 'bg-amber-500'
                        : 'bg-teal-500 dark:bg-teal-400'
                  }`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            )}
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              {hasBudget
                ? `${fmtMoney(summary.spentThisMonth)} / ${fmtMoney(summary.budgetMonthly)}`
                : `已花 ${fmtMoney(summary.spentThisMonth)}`}
            </span>
          </div>

          {/* Remaining / Overspend Status + Explicit Cash-Impact Badge */}
          {hasBudget ? (
            isOver ? (
              <span className="inline-flex h-6 items-center whitespace-nowrap rounded-full bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 tabular-nums dark:bg-rose-500/15 dark:text-rose-300">
                {hasCardOver && !hasCashOver
                  ? `已超支 ${fmtMoney(summary.overspend)} · 计入下月还卡`
                  : hasCardOver && hasCashOver
                    ? `已超支 ${fmtMoney(summary.overspend)} · 当月 ${fmtMoney(summary.cashOverspend)} · 下月还卡 ${fmtMoney(summary.creditCardOverspend)}`
                    : `已超支 ${fmtMoney(summary.overspend)} · 已扣减余额`}
              </span>
            ) : (
              <>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isNear
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                >
                  {compact
                    ? `剩 ${fmtMoney(summary.remaining)} · ${fmtMoney(summary.dailyAllowance)}/天`
                    : `还剩 ${fmtMoney(summary.remaining)} · 日均还能花 ${fmtMoney(summary.dailyAllowance)}/天`}
                </span>
                <span
                  title={
                    isPrePeriod
                      ? '过渡期预算内记账仅追踪剩余额度，不会二次扣减起算现金'
                      : '发薪日已预扣整月生活费，预算内记账仅追踪剩余额度，不会二次扣减可用余额'
                  }
                  className="inline-flex h-6 items-center whitespace-nowrap rounded-full bg-teal-50 px-2 text-[11px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"
                >
                  预算内 · 不重复扣余额
                </span>
              </>
            )
          ) : isPrePeriod ? (
            <>
              <span
                title="尚未到首次发薪扣生活费日，且过渡期预算为 0，每笔消费会直接扣减起算现金"
                className="inline-flex h-6 items-center whitespace-nowrap rounded-full bg-amber-50 px-2 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
              >
                直扣现金（过渡预算 ¥0）
              </span>
              {hasRegularBudget && !compact && (
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {`${summary.paydayStartDate?.slice(5) ?? ''}起享 ${fmtMoney(summary.regularMonthlyBudget)}/月池`}
                </span>
              )}
              {!readOnly && onOpenPrePeriodEditor && (
                <button
                  type="button"
                  onClick={onOpenPrePeriodEditor}
                  className="btn-press inline-flex h-6 items-center whitespace-nowrap rounded-lg bg-zinc-100 px-2 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  设过渡预算
                </button>
              )}
            </>
          ) : (
            <span className="inline-flex h-6 items-center whitespace-nowrap rounded-full bg-zinc-100 px-2 text-[11px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              未设月生活费 · 记账直扣余额
            </span>
          )}

          {hasCardSpent && !compact && (
            <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2 text-[11px] font-medium text-amber-800 tabular-nums dark:bg-amber-500/15 dark:text-amber-300">
              <CreditCard className="h-3 w-3" />
              <span>{`含刷卡 ${fmtMoney(summary.creditCardSpentThisMonth)}`}</span>
            </span>
          )}
        </div>

        {/* Action Pills: Uniform h-8 (32px) across all controls */}
        <div
          className={`flex flex-wrap items-center gap-1.5 ${
            compact ? 'w-full border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80' : 'shrink-0'
          }`}
        >
          {!readOnly && onAddDailyExpense && (
            <button
              type="button"
              onClick={() => {
                setComposerOpen((v) => {
                  const next = !v;
                  if (next && !isTouch) {
                    requestAnimationFrame(() => quickInputRef.current?.focus());
                  }
                  return next;
                });
              }}
              className={`btn-press inline-flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-semibold ${
                composerOpen
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }`}
            >
              {composerOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{composerOpen ? '收起' : '记消费'}</span>
            </button>
          )}

          {reviewReport.hasLogs && (
            <button
              type="button"
              onClick={() => {
                setShowReview((v) => !v);
                if (!showReview) setShowList(false);
              }}
              className={`btn-press inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold ${
                showReview
                  ? 'bg-violet-600 text-white'
                  : reviewReport.suggestedLivingBudget
                    ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/35'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{reviewReport.suggestedLivingBudget ? '复盘 · 可校准' : '复盘'}</span>
            </button>
          )}

          {summary.monthItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShowList((v) => !v);
                if (!showList) setShowReview(false);
              }}
              className="btn-press inline-flex h-8 items-center gap-1 rounded-xl bg-zinc-100 px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-200/80 tabular-nums dark:bg-zinc-800 dark:text-zinc-300"
            >
              <span>{`明细 ${summary.monthItems.length}笔`}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${showList ? 'rotate-180' : ''}`}
              />
            </button>
          )}

          {!readOnly && onSetDailyBudgetOverride && (
            <button
              type="button"
              onClick={() => {
                setBudgetDraft(
                  ledger.dailyBudgetMonthlyOverride ??
                    (D(summary.budgetMonthly).gt(0) ? summary.budgetMonthly : '2500'),
                );
                setEditingBudget((v) => !v);
              }}
              title="自定义本月日常预算上限"
              className={`btn-icon inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 ${
                compact ? 'ml-auto' : ''
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Custom Budget Override Editor */}
      {editingBudget && !readOnly && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-900/70">
          <span className="text-zinc-500">本月日常预算</span>
          <div className="relative inline-flex items-center">
            <span className="pointer-events-none absolute top-1/2 left-2 z-10 -translate-y-1/2 text-xs text-zinc-400">
              {currencySymbol}
            </span>
            <MoneyMathInput
              showMathBar={false}
              keypadLabel="本月日常预算"
              value={budgetDraft}
              onValueChange={setBudgetDraft}
              className="h-8 w-28 rounded-lg border border-zinc-200 bg-white pr-2 pl-5 text-xs font-semibold tabular-nums focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveBudget}
            className="btn-press rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            保存
          </button>
          {ledger.dailyBudgetMonthlyOverride && (
            <button
              type="button"
              onClick={() => {
                onSetDailyBudgetOverride?.(null);
                setEditingBudget(false);
              }}
              className="rounded-lg px-2 py-1 text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              恢复按账本生活费
            </button>
          )}
        </div>
      )}

      {/* Collapsible 3-Second Daily Expense Quick-Log Form */}
      {!readOnly && onAddDailyExpense && (
        <div className="collapse-grid" data-open={composerOpen ? 'true' : 'false'}>
          <div className="collapse-inner">
            <form
              onSubmit={handleSubmit}
              className="mt-2.5 space-y-2 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80"
            >
              <div className="flex items-center gap-1.5">
                <div className="relative min-w-0 flex-1">
                  <input
                    ref={quickInputRef}
                    type="text"
                    aria-label="记日常消费"
                    data-spotlight-submit="true"
                    value={quickInput}
                    onFocus={() => setQuickFocused(true)}
                    onBlur={() => setQuickFocused(false)}
                    onChange={(e) => setQuickInput(e.target.value)}
                    placeholder="如：午饭 18+12 或 360/4 刷卡"
                    className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm focus:border-teal-500 focus:outline-none sm:h-8 sm:rounded-lg sm:text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value || today)}
                  aria-label="消费日期"
                  className="hidden h-8 w-[114px] shrink-0 rounded-lg border border-zinc-200 bg-white px-2 text-xs tabular-nums focus:border-teal-500 focus:outline-none sm:block dark:border-zinc-700 dark:bg-zinc-950"
                />
                <button
                  type="submit"
                  disabled={!parsedPreview}
                  className="btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-40 sm:h-8 sm:rounded-lg"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {parsedPreview?.hadExpression ? `= ${fmtMoney(parsedPreview.amount)}` : '记消费'}
                  </span>
                </button>
              </div>
              {/* Mobile-visible date selector row so phone users can log yesterday/past spends cleanly */}
              <div className="flex items-center justify-between gap-2 sm:hidden">
                <span className="text-xs text-zinc-400">消费日期</span>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value || today)}
                  aria-label="消费日期"
                  className="h-8 rounded-xl border border-zinc-200 bg-white px-2.5 text-xs tabular-nums focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>

              {/* Desktop-only floating math bar (touch devices use zero-jitter MobileTextSpotlight!) */}
              {!isTouch && (
                <FloatingMathToolbar
                  anchorRef={quickInputRef}
                  open={quickFocused && !readOnly}
                >
                  <div className="flex items-center gap-1">
                    {MATH_OPS.map((op) => (
                      <button
                        key={op.insert}
                        type="button"
                        tabIndex={-1}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const el = quickInputRef.current;
                          if (el && el.selectionStart !== null && el.selectionEnd !== null) {
                            const start = el.selectionStart;
                            const end = el.selectionEnd;
                            setQuickInput((prev) => prev.slice(0, start) + op.insert + prev.slice(end));
                            requestAnimationFrame(() => {
                              el.focus();
                              const pos = start + op.insert.length;
                              el.setSelectionRange(pos, pos);
                            });
                          } else {
                            setQuickInput((prev) => `${prev}${op.insert}`);
                            el?.focus();
                          }
                        }}
                        className="btn-press inline-flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                  <span className="truncate text-[11px] tabular-nums text-zinc-400">
                    {parsedPreview?.hadExpression ? (
                      <span className="font-semibold text-teal-700 dark:text-teal-400">
                        {tr(`算式结果 ${fmtMoney(parsedPreview.amount)}`)}
                      </span>
                    ) : (
                      <span>{tr('支持四则运算，如 18+12 或 360/4')}</span>
                    )}
                  </span>
                </FloatingMathToolbar>
              )}

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  {DAILY_EXPENSE_CATEGORY_OPTIONS.map((opt) => {
                    const Icon = CATEGORY_ICON[opt.value];
                    const effectiveCat = parsedPreview?.category ?? category;
                    const active = effectiveCat === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setCategory(opt.value);
                          setCategoryTouched(true);
                        }}
                        className={`btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'bg-zinc-100/80 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-400 dark:hover:text-zinc-100'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Cash vs Credit-Card 1-tap channel switch */}
                <div className="inline-flex shrink-0 items-center rounded-lg bg-zinc-100/90 p-0.5 text-[11px] dark:bg-zinc-800/90">
                  <button
                    type="button"
                    onClick={() => {
                      setPayMethod('cash');
                      setPayMethodTouched(true);
                    }}
                    className={`btn-press inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                      effectivePayMethod === 'cash'
                        ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-950 dark:text-zinc-100'
                        : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Banknote className="h-3 w-3" />
                    <span>现金</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayMethod('credit_card');
                      setPayMethodTouched(true);
                    }}
                    className={`btn-press inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                      effectivePayMethod === 'credit_card'
                        ? 'bg-amber-500 text-white shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    <CreditCard className="h-3 w-3" />
                    <span>刷卡</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Monthly Category Review & 1-Click Living Budget Calibration Panel */}
      {reviewReport.hasLogs && activeReviewMonth && (
        <div className="collapse-grid" data-open={showReview ? 'true' : 'false'}>
          <div className="collapse-inner">
            <div className="mt-2.5 space-y-3 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    月度实花分类复盘
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {reviewReport.months.slice(0, 6).map((m) => (
                      <button
                        key={m.monthKey}
                        type="button"
                        onClick={() => setReviewMonthKey(m.monthKey)}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                          activeReviewMonth.monthKey === m.monthKey
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {m.monthKey}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                  <span>{`合计 ${fmtMoney(activeReviewMonth.totalSpent)}`}</span>
                  {D(activeReviewMonth.creditCardSpent).gt(0) && (
                    <span className="text-amber-700 dark:text-amber-300">
                      {`含刷卡 ${fmtMoney(activeReviewMonth.creditCardSpent)}`}
                    </span>
                  )}
                  <span>{`${activeReviewMonth.itemCount} 笔`}</span>
                </div>
              </div>

              {/* Category Breakdown Bars */}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {activeReviewMonth.categories.map((cat) => {
                  const Icon = CATEGORY_ICON[cat.category] ?? Receipt;
                  return (
                    <div
                      key={cat.category}
                      className="rounded-xl bg-zinc-50/85 px-3 py-2 tabular-nums dark:bg-zinc-900/60"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                          <Icon className="h-3 w-3 text-zinc-400" />
                          <span>{DAILY_EXPENSE_CATEGORY_LABEL[cat.category]}</span>
                          <span className="text-[10px] text-zinc-400">{`${cat.pct}%`}</span>
                        </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {fmtMoney(cat.amount)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-200/75 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full ${CATEGORY_BAR_COLOR[cat.category]}`}
                          style={{ width: `${Math.max(4, cat.pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 1-Click Calibration Suggestion Banner */}
              {reviewReport.suggestedLivingBudget && !readOnly && (onCalibrateLivingBudget || onSetDailyBudgetOverride) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-950 tabular-nums dark:border-amber-500/30 dark:bg-amber-500/12 dark:text-amber-200">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>
                      {`近期月均实花 ${fmtMoney(reviewReport.recentAvgMonthlySpend)}，与当前生活费预算 ${fmtMoney(reviewReport.currentLivingBudget)} 存在偏差`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const target = reviewReport.suggestedLivingBudget!;
                      if (onCalibrateLivingBudget) {
                        onCalibrateLivingBudget(target, reviewReport.primaryLivingEntryId);
                      } else {
                        onSetDailyBudgetOverride?.(target);
                      }
                    }}
                    className="btn-press shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                  >
                    {`一键校准生活费为 ${fmtMoney(reviewReport.suggestedLivingBudget)}`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Monthly Daily Spending Log */}
      {summary.monthItems.length > 0 && (
        <div className="collapse-grid" data-open={showList ? 'true' : 'false'}>
          <div className="collapse-inner">
            <div className="mt-2.5 space-y-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-zinc-400">
                <span>预算内不重复扣款；现金超支扣当月，刷卡超支自动计入下月还卡</span>
                <span className="tabular-nums">{`剩余 ${summary.daysRemaining} 天`}</span>
              </div>
              <div className="max-h-48 divide-y divide-zinc-100 overflow-y-auto rounded-xl bg-zinc-50/75 px-3 dark:divide-zinc-800/80 dark:bg-zinc-900/55">
                {summary.monthItems.map((item) => {
                  const Icon = CATEGORY_ICON[item.category] ?? Receipt;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs tabular-nums"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-500 ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700">
                          <Icon className="h-3 w-3" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                              {item.note || DAILY_EXPENSE_CATEGORY_LABEL[item.category]}
                            </span>
                            <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              {DAILY_EXPENSE_CATEGORY_LABEL[item.category]}
                            </span>
                            {item.payMethod === 'credit_card' && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                刷卡
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onJumpToDate?.(item.date)}
                            className="text-[10px] text-zinc-400 hover:underline"
                          >
                            {item.date}
                          </button>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {`-${fmtMoney(item.amount)}`}
                        </span>
                        {!readOnly && onDeleteDailyExpense && (
                          <button
                            type="button"
                            onClick={() => onDeleteDailyExpense(item.id)}
                            title="删除"
                            className="btn-icon rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
