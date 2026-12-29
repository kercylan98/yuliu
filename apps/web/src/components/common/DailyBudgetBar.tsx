import { useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Bus,
  ChevronDown,
  CreditCard,
  Gamepad2,
  HeartPulse,
  Plus,
  Receipt,
  Settings2,
  ShoppingBag,
  Trash2,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  D,
  computeMonthlyDailyBudgetSummary,
  extractInlineMoneyMath,
  type DailyExpenseCategory,
  type DailyExpenseItem,
  type DailyExpensePayMethod,
  type Entry,
  type Ledger,
} from '@yuliu/shared';
import {
  DAILY_EXPENSE_CATEGORY_LABEL,
  DAILY_EXPENSE_CATEGORY_OPTIONS,
  fmtMoney,
  getLocalTodayIso,
} from '../../lib/format.js';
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
  // Strip trailing/standalone channel words from note if descriptive words remain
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
  entries: Entry[];
  readOnly?: boolean;
  compact?: boolean;
  onAddDailyExpense?: (item: Omit<DailyExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteDailyExpense?: (id: string) => void;
  onSetDailyBudgetOverride?: (amount: string | null) => void;
  onJumpToDate?: (date: string) => void;
}

export function DailyBudgetBar({
  ledger,
  entries,
  readOnly = false,
  compact = false,
  onAddDailyExpense,
  onDeleteDailyExpense,
  onSetDailyBudgetOverride,
  onJumpToDate,
}: DailyBudgetBarProps) {
  const { currencySymbol, tr } = usePreferences();
  const today = getLocalTodayIso();
  const currentMonthKey = today.slice(0, 7);

  const summary = useMemo(
    () => computeMonthlyDailyBudgetSummary(ledger, entries, currentMonthKey, today),
    [ledger, entries, currentMonthKey, today],
  );

  const quickInputRef = useRef<HTMLInputElement>(null);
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

  const hasBudget = D(summary.budgetMonthly).gt(0);
  const isOver = D(summary.overspend).gt(0);
  const isNear = !isOver && hasBudget && summary.usedPct >= 80;
  const hasCardSpent = D(summary.creditCardSpentThisMonth).gt(0);
  const hasCardOver = D(summary.creditCardOverspend).gt(0);
  const hasCashOver = D(summary.cashOverspend).gt(0);
  const barWidth = Math.min(100, Math.max(0, summary.usedPct));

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
    <section className="surface-card rounded-2xl p-3.5 sm:px-4 sm:py-3.5">
      <div className={`flex flex-col gap-3 ${compact ? '' : 'lg:flex-row lg:items-center lg:justify-between lg:gap-5'}`}>
        {/* Left: Monthly Living Budget Pool Status + Progress Bar */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                <Wallet className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                <span>本月日常预算</span>
              </span>
              <span className="text-[11px] text-zinc-400 tabular-nums">{currentMonthKey}</span>
              {D(summary.todaySpent).gt(0) && (
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                  {`今日已花 ${fmtMoney(summary.todaySpent)}`}
                </span>
              )}
              {hasCardSpent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 tabular-nums dark:bg-amber-500/15 dark:text-amber-300">
                  <CreditCard className="h-2.5 w-2.5" />
                  <span>{`含刷卡 ${fmtMoney(summary.creditCardSpentThisMonth)}`}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              {hasBudget ? (
                isOver ? (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    {hasCardOver && !hasCashOver
                      ? `已超支 ${fmtMoney(summary.overspend)} · 计入下月还卡`
                      : hasCardOver && hasCashOver
                        ? `已超支 ${fmtMoney(summary.overspend)} · 当月 ${fmtMoney(summary.cashOverspend)} · 下月还卡 ${fmtMoney(summary.creditCardOverspend)}`
                        : `已超支 ${fmtMoney(summary.overspend)} · 已计入曲线`}
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-semibold ${
                      isNear
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-teal-700 dark:text-teal-400'
                    }`}
                  >
                    {`还剩 ${fmtMoney(summary.remaining)} · 日均还能花 ${fmtMoney(summary.dailyAllowance)}/天`}
                  </span>
                )
              ) : (
                <span className="text-[11px] text-zinc-400">
                  未设生活费预算 · 记账直接计入流水
                </span>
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
                  className="btn-icon rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Budget Pool Progress Bar */}
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOver
                    ? 'bg-rose-500'
                    : isNear
                      ? 'bg-amber-500'
                      : 'bg-teal-500 dark:bg-teal-400'
                }`}
                style={{ width: `${hasBudget ? barWidth : summary.monthItems.length > 0 ? 100 : 0}%` }}
              />
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
              <span>
                {hasBudget
                  ? `${fmtMoney(summary.spentThisMonth)} / ${fmtMoney(summary.budgetMonthly)}`
                  : `已花 ${fmtMoney(summary.spentThisMonth)}`}
              </span>
              {summary.monthItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowList((v) => !v)}
                  className="btn-press inline-flex items-center gap-0.5 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                >
                  <span>{`明细 ${summary.monthItems.length}笔`}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-200 ${showList ? 'rotate-180' : ''}`}
                  />
                </button>
              )}
            </div>
          </div>

          {editingBudget && !readOnly && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-900/70">
              <span className="text-zinc-500">本月日常预算</span>
              <div className="relative inline-flex items-center">
                <span className="pointer-events-none absolute left-2 top-1/2 z-10 -translate-y-1/2 text-xs text-zinc-400">
                  {currencySymbol}
                </span>
                <MoneyMathInput
                  showMathBar={false}
                  value={budgetDraft}
                  onValueChange={setBudgetDraft}
                  className="h-8 w-28 rounded-lg border border-zinc-200 bg-white pl-5 pr-2 text-xs font-semibold tabular-nums focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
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
        </div>

        {/* Right: 3-Second Daily Expense Quick-Log Form */}
        {!readOnly && onAddDailyExpense && (
          <form
            onSubmit={handleSubmit}
            className={`flex flex-col gap-2 ${compact ? '' : 'lg:w-[460px] lg:shrink-0'}`}
          >
            <div className="flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <input
                  ref={quickInputRef}
                  type="text"
                  value={quickInput}
                  onFocus={() => setQuickFocused(true)}
                  onBlur={() => setQuickFocused(false)}
                  onChange={(e) => setQuickInput(e.target.value)}
                  placeholder="如：午饭 18+12 或 360/4 刷卡"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm sm:h-8 sm:rounded-lg sm:text-xs focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value || today)}
                aria-label="消费日期"
                className="hidden h-8 w-[114px] shrink-0 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] tabular-nums focus:border-teal-500 focus:outline-none sm:block dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="submit"
                disabled={!parsedPreview}
                className="btn-press inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-40 sm:h-8 sm:rounded-lg"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {parsedPreview?.hadExpression ? `= ${fmtMoney(parsedPreview.amount)}` : '记消费'}
                </span>
              </button>
            </div>

            {/* Zero-layout-shift floating math bar anchored to quick-log input */}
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
                    className="btn-press inline-flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-sm font-semibold text-zinc-700 hover:bg-zinc-200 sm:h-6 sm:w-6 sm:text-xs dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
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
        )}
      </div>

      {/* Collapsible Monthly Daily Spending Log */}
      {summary.monthItems.length > 0 && (
        <div className="collapse-grid" data-open={showList ? 'true' : 'false'}>
          <div className="collapse-inner">
            <div className="mt-3 space-y-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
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
