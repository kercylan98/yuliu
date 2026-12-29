import {
  D,
  type DailyExpenseCategory,
  type EntryKind,
  type FlowType,
  type IncomePayload,
  type MonthlyView,
  type OneoffPayload,
  type RecurringPayload,
} from '@yuliu/shared';
import type { LangMode } from './i18n.js';

export const DAILY_EXPENSE_CATEGORY_OPTIONS: Array<{
  value: DailyExpenseCategory;
  label: string;
}> = [
  { value: 'food', label: '餐饮' },
  { value: 'transport', label: '交通' },
  { value: 'shopping', label: '购物' },
  { value: 'entertainment', label: '娱乐' },
  { value: 'medical', label: '医疗' },
  { value: 'other', label: '其他' },
];

export const DAILY_EXPENSE_CATEGORY_LABEL: Record<DailyExpenseCategory, string> =
  Object.fromEntries(DAILY_EXPENSE_CATEGORY_OPTIONS.map((o) => [o.value, o.label])) as Record<
    DailyExpenseCategory,
    string
  >;

export function getLocalTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function resolveDefaultCalendarDate(
  monthlyViews: MonthlyView[],
  fallbackDate: string,
): string {
  const today = getLocalTodayIso();
  if (!monthlyViews || monthlyViews.length === 0) return today || fallbackDate;
  const firstDate = monthlyViews[0].startDate;
  const lastDate = monthlyViews[monthlyViews.length - 1].endDate;
  if (today < firstDate) return firstDate;
  if (today > lastDate) return lastDate;
  return today;
}

export function formatFluctuationSummary(
  fluctuationPct?: string | null,
  fluctuationMin?: string | null,
  fluctuationMax?: string | null,
): string | null {
  if (fluctuationMin && fluctuationMax) {
    const lo = D(fluctuationMin);
    const hi = D(fluctuationMax);
    if (hi.gt(lo) && lo.gte(0)) {
      return `浮动 ${fmtCompactMoney(lo.toFixed(2))}–${fmtCompactMoney(hi.toFixed(2))}`;
    }
  }
  if (fluctuationPct) {
    const pct = D(fluctuationPct);
    if (pct.gt(0)) {
      return `浮动 ±${pct.toString()}%`;
    }
  }
  return null;
}

export const INCOME_SUBKIND_OPTIONS: Array<{
  value: IncomePayload['subKind'];
  label: string;
  short: string;
}> = [
  { value: 'salary', label: '工资薪金', short: '工资' },
  { value: 'bonus', label: '年终奖 / 多薪奖金', short: '年终奖' },
  { value: 'project_bonus', label: '项目奖金 / 绩效提成', short: '项目奖金' },
  { value: 'side_income', label: '副业 / 咨询 / 兼职', short: '副业' },
  { value: 'dividend', label: '股息 / 利息 / 分红', short: '分红' },
  { value: 'windfall', label: '中奖 / 礼金 / 意外之财', short: '中奖/意外' },
  { value: 'housing_fund', label: '公积金提取', short: '公积金' },
  { value: 'rebate', label: '报销 / 退税 / 回款', short: '退税/回款' },
  { value: 'other', label: '其他收入', short: '其他收入' },
];

export const INCOME_SUBKIND_LABEL: Record<IncomePayload['subKind'], string> = Object.fromEntries(
  INCOME_SUBKIND_OPTIONS.map((o) => [o.value, o.short]),
) as Record<IncomePayload['subKind'], string>;

export const RECURRING_SUBKIND_OPTIONS: Array<{
  value: RecurringPayload['subKind'];
  label: string;
  short: string;
}> = [
  { value: 'rent', label: '房租 / 物业 / 房贷杂费', short: '房租' },
  { value: 'living', label: '日常消费 / 餐饮生活费', short: '生活费' },
  { value: 'commute', label: '交通 / 通勤 / 养车', short: '通勤' },
  { value: 'other', label: '订阅 / 通信 / 其他固定', short: '固定支出' },
];

export const RECURRING_SUBKIND_LABEL: Record<RecurringPayload['subKind'], string> =
  Object.fromEntries(RECURRING_SUBKIND_OPTIONS.map((o) => [o.value, o.short])) as Record<
    RecurringPayload['subKind'],
    string
  >;

export const ONEOFF_SUBKIND_OPTIONS: Array<{
  value: OneoffPayload['subKind'];
  label: string;
  short: string;
}> = [
  { value: 'bill', label: '大额账单 / 保险 / 体检', short: '账单' },
  { value: 'transport', label: '旅游 / 出行 / 交通', short: '出行' },
  { value: 'red_envelope', label: '人情 / 红包 / 礼金', short: '人情' },
  { value: 'other', label: '购物 / 教育 / 其他计划', short: '计划' },
];

export const ONEOFF_SUBKIND_LABEL: Record<OneoffPayload['subKind'], string> = Object.fromEntries(
  ONEOFF_SUBKIND_OPTIONS.map((o) => [o.value, o.short]),
) as Record<OneoffPayload['subKind'], string>;

const CURRENCY_MAP: Record<string, string> = {
  CNY: '¥',
  TWD: 'NT$',
  USD: '$',
  HKD: 'HK$',
  EUR: '€',
  JPY: '¥',
  KRW: '₩',
};

let activeCurrencySymbol = '¥';
let activeLang: LangMode = 'zh-CN';

// Hydrate synchronously on module load so initial render uses exact currency & unit
try {
  if (typeof localStorage !== 'undefined') {
    const raw = localStorage.getItem('yuliu_prefs_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as { currency?: string; lang?: LangMode };
      if (parsed.currency && CURRENCY_MAP[parsed.currency]) {
        activeCurrencySymbol = CURRENCY_MAP[parsed.currency];
      }
      if (parsed.lang) activeLang = parsed.lang;
    }
  }
} catch {
  // ignore
}

export function setFormatLocale(currencySymbol: string, lang: LangMode): void {
  activeCurrencySymbol = currencySymbol || '¥';
  activeLang = lang || 'zh-CN';
}

export function getActiveCurrencySymbol(): string {
  return activeCurrencySymbol;
}

export function fmtMoney(val: string | number | null | undefined, showPlus = false): string {
  if (val === null || val === undefined || val === '') return '待填';
  const d = D(val);
  const neg = d.isNegative();
  const abs = d.abs().toDecimalPlaces(2).toFixed(2);
  const [intPart, decPart] = abs.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sym = activeCurrencySymbol;
  const prefix = neg ? `-${sym}` : showPlus && d.gt(0) ? `+${sym}` : sym;
  return `${prefix}${formattedInt}.${decPart}`;
}

export function fmtCompactMoney(val: string | number | null | undefined): string {
  if (val === null || val === undefined || val === '') return '待填';
  const d = D(val);
  const neg = d.isNegative();
  const abs = d.abs().toNumber();
  const sym = activeCurrencySymbol;
  const sign = neg ? '-' : '';

  if (activeLang === 'en-US') {
    if (abs >= 1_000_000_000_000) return `${sign}${sym}${(abs / 1_000_000_000_000).toFixed(2)}T`;
    if (abs >= 1_000_000_000) return `${sign}${sym}${(abs / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${sign}${sym}${(abs / 1_000_000).toFixed(abs >= 100_000_000 ? 0 : 2)}M`;
    if (abs >= 1_000) return `${sign}${sym}${(abs / 1_000).toFixed(1)}K`;
    return fmtMoney(val);
  }
  if (abs >= 100_000_000) {
    const unit =
      activeLang === 'zh-TW' || activeLang === 'ja-JP'
        ? '億'
        : activeLang === 'ko-KR'
          ? '억'
          : '亿';
    const valYi = abs / 100_000_000;
    const digits = valYi >= 1000 ? 0 : valYi >= 100 ? 1 : 2;
    return `${sign}${sym}${valYi.toFixed(digits)}${unit}`;
  }
  if (abs >= 10_000) {
    const unit =
      activeLang === 'zh-TW' ? '萬' : activeLang === 'ko-KR' ? '만' : '万';
    const valWan = abs / 10_000;
    const digits = valWan >= 1000 ? 0 : valWan >= 100 ? 1 : 2;
    return `${sign}${sym}${valWan.toFixed(digits)}${unit}`;
  }
  return fmtMoney(val);
}

export function fmtDelta(val: string | number | null | undefined): string {
  const sym = activeCurrencySymbol;
  if (val === null || val === undefined || val === '') return `${sym}0.00`;
  const d = D(val);
  if (d.abs().lt('0.005')) return `${sym}0.00`;
  return fmtMoney(d.toFixed(2), true);
}

export function fmtDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getMonth() + 1}/${dt.getDate()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

export const ENTRY_KIND_META: Record<
  EntryKind,
  { label: string; short: string; hint: string; colorClass: string; badgeClass: string }
> = {
  income: {
    label: '收入入账',
    short: '收入',
    hint: '工资、奖金、公积金提取等自有进账',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  recurring: {
    label: '日常固定',
    short: '固定',
    hint: '房租、餐饮通勤、订阅等每月规律支出',
    colorClass: 'text-slate-700 dark:text-zinc-300',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300',
  },
  liability: {
    label: '分期还款',
    short: '分期',
    hint: '信用卡分期、车贷房贷，还完自动释放现金流',
    colorClass: 'text-rose-700 dark:text-rose-400',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300',
  },
  oneoff: {
    label: '单笔计划',
    short: '单笔',
    hint: '红包、年缴保险、大额消费，支持现金或刷卡',
    colorClass: 'text-orange-700 dark:text-orange-400',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300',
  },
  financing: {
    label: '借贷周转',
    short: '周转',
    hint: '借款提款并自动配对每期月供与欠款余额',
    colorClass: 'text-indigo-700 dark:text-indigo-400',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  investment: {
    label: '定投理财',
    short: '定投',
    hint: '按月或按年定期投入，设定年化/月化预期收益与财富目标',
    colorClass: 'text-violet-700 dark:text-violet-400',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300',
  },
  reserve: {
    label: '应急备用金',
    short: '备用金',
    hint: '账户安全底线，低于此线将标记预警',
    colorClass: 'text-amber-700 dark:text-amber-400',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300',
  },
};

export const FLOW_TYPE_META: Record<
  FlowType,
  { label: string; symbol: string; textClass: string; bgClass: string }
> = {
  own_inflow: {
    label: '自有收入',
    symbol: '↑',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50 border-emerald-200',
  },
  financing_inflow: {
    label: '融资流入',
    symbol: '↑',
    textClass: 'text-indigo-700',
    bgClass: 'bg-indigo-50 border-indigo-200',
  },
  outflow: {
    label: '开支扣款',
    symbol: '↓',
    textClass: 'text-slate-800',
    bgClass: 'bg-slate-50 border-slate-200',
  },
  repayment: {
    label: '债务偿还',
    symbol: '↓',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50 border-rose-200',
  },
};
