import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Cloud,
  Coffee,
  FileText,
  Home,
  Laptop,
  Lock,
  MessageSquarePlus,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { LIFE_TEMPLATES, type LifeTemplateMeta } from '@yuliu/shared';
import { todayIso } from '../../lib/localStore.js';
import { usePreferences } from '../../lib/preferences.js';
import { DatePicker } from '../common/DatePicker.js';
import { BrandMark } from '../common/BrandMark.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { Select } from '../common/Select.js';
import type { LegalDocTab } from '../modals/LegalDocsModal.js';

interface OnboardingEmptyViewProps {
  onCreateLedger: (input: {
    name: string;
    startDate: string;
    birthDate?: string | null;
    startingCash: string;
    paydayDay: number;
    reserveAmount?: string;
    horizonMonths?: number;
  }) => void;
  onOpenImport: () => void;
  onLoadDemo: () => void;
  onLoadTemplate?: (templateId: LifeTemplateMeta['id']) => void;
  onOpenFateQuiz?: () => void;
  onOpenRetirement?: () => void;
  onOpenLoanTruthMirror?: () => void;
  onOpenAiCopilot?: (tab?: 'advisor' | 'builder' | 'config') => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onOpenLegal?: (tab: LegalDocTab) => void;
  onOpenFeedback?: () => void;
  onOpenSponsor?: () => void;
  cloudUserEmail?: string | null;
}

const TEMPLATE_ICON: Record<LifeTemplateMeta['accent'], typeof Briefcase> = {
  teal: Briefcase,
  violet: TrendingUp,
  amber: Home,
  sky: Laptop,
};

const QUICK_HORIZONS = [
  { v: '12', l: '1 年' },
  { v: '24', l: '2 年' },
  { v: '60', l: '5 年' },
  { v: '120', l: '10 年' },
  { v: '240', l: '20 年' },
];

export function OnboardingEmptyView({
  onCreateLedger,
  onOpenImport,
  onLoadDemo,
  onLoadTemplate,
  onOpenFateQuiz,
  onOpenRetirement,
  onOpenLoanTruthMirror,
  onOpenAiCopilot,
  onOpenAuth,
  onOpenLegal,
  onOpenFeedback,
  onOpenSponsor,
  cloudUserEmail,
}: OnboardingEmptyViewProps) {
  const { prefs, currencySymbol, tr } = usePreferences();

  const [mobileMode, setMobileMode] = useState<'create' | 'templates'>('create');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [name, setName] = useState(() => tr('我的现金流账本'));
  const [nameEdited, setNameEdited] = useState(false);
  useEffect(() => {
    if (!nameEdited) {
      setName(tr('我的现金流账本'));
    }
  }, [prefs.lang, nameEdited, tr]);
  const [startingCash, setStartingCash] = useState('');
  const [reserveAmount, setReserveAmount] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [birthDate, setBirthDate] = useState('');
  const [paydayDay, setPaydayDay] = useState('5');
  const [horizonMonths, setHorizonMonths] = useState('24');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(6, Math.min(1200, Number(horizonMonths) || 24));
    onCreateLedger({
      name: name.trim() || '我的现金流账本',
      startDate,
      birthDate: birthDate || null,
      startingCash: startingCash.trim() || '0',
      paydayDay: Number(paydayDay) || 5,
      reserveAmount: reserveAmount.trim() || undefined,
      horizonMonths: h,
    });
  };

  const horizonNum = Math.max(6, Math.min(1200, Number(horizonMonths) || 24));
  const horizonText =
    horizonNum >= 12 && horizonNum % 12 === 0
      ? `${horizonNum / 12} 年`
      : `${horizonNum} 个月`;

  return (
    <div className="flex min-h-[calc(100vh-56px)] items-start justify-center px-4 py-6 sm:px-6 lg:items-center lg:py-10 xl:px-10">
      <div className="animate-fade-up w-full max-w-[1040px]">
        {/* Mobile Compact Header + Cloud Auth Card + Mode Switcher */}
        <div className="mb-4 space-y-3 lg:hidden">
          <div className="flex items-center gap-3">
            <BrandMark size="lg" />
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                从你的真实数字开始
              </h1>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                填 2 个起点数字，看清未来每一天余额与拐点
              </p>
            </div>
          </div>

          {onOpenAuth && !cloudUserEmail && (
            <div className="surface-card flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 px-3.5 py-3 dark:border-zinc-800">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  云端账号 · 多设备同步
                </div>
                <div className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                  换设备登录自动同步账本
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="btn-press rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  登录
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="btn-press rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950"
                >
                  免费注册
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 rounded-xl bg-zinc-200/70 p-1 dark:bg-zinc-900/90">
            <button
              type="button"
              onClick={() => setMobileMode('create')}
              className={`btn-press rounded-lg py-2 text-xs font-semibold transition ${
                mobileMode === 'create'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              新建我的账本
            </button>
            <button
              type="button"
              onClick={() => setMobileMode('templates')}
              className={`btn-press inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mobileMode === 'templates'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <span>模板与示例</span>
            </button>
          </div>
        </div>

        {/* Calm, Balanced 2-Column Layout (Left: Create Ledger · Right: Cloud Auth + Quiet Template List) */}
        <div className="duo-split-grid grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          {/* LEFT COLUMN (6 cols): Headline + Clean Create Form */}
          <div
            className={`flex flex-col justify-between lg:col-span-6 ${
              mobileMode === 'create' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Desktop Clean Headline (Zero pill clutter) */}
            <div className="mb-5 hidden lg:block">
              <h1 className="text-[28px] leading-tight font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                从你的真实数字开始
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                填 2 个起点数字，即可推演未来每一天的余额底线、还款释放拐点与资产趋势。
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="surface-card flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200/80 p-5 sm:p-6 dark:border-zinc-800/90"
            >
              <div className="space-y-4">
                <label className="block">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    账本名称
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setNameEdited(true);
                      setName(e.target.value);
                    }}
                    placeholder={tr('我的现金流账本')}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200/90 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-900 focus:border-zinc-500 dark:border-zinc-700/90 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-zinc-500"
                  />
                </label>

                {/* Primary 2 Numbers: Cash + Reserve */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      手头现有现金
                    </span>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-xs font-semibold text-zinc-400">
                        {currencySymbol}
                      </span>
                      <MoneyMathInput
                        required
                        autoFocus
                        placeholder={tr('如 5000 或 微信+银行卡')}
                        value={startingCash}
                        onValueChange={setStartingCash}
                        className="w-full rounded-xl border border-zinc-200/90 bg-white py-2.5 pl-7 pr-3 text-base font-semibold tabular-nums text-zinc-900 focus:border-zinc-500 sm:text-sm dark:border-zinc-700/90 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-zinc-500"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      应急备用金（选填）
                    </span>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-xs font-semibold text-zinc-400">
                        {currencySymbol}
                      </span>
                      <MoneyMathInput
                        placeholder={tr('如 2000')}
                        value={reserveAmount}
                        onValueChange={setReserveAmount}
                        className="w-full rounded-xl border border-zinc-200/90 bg-white py-2.5 pl-7 pr-3 text-base font-semibold tabular-nums text-zinc-900 focus:border-zinc-500 sm:text-sm dark:border-zinc-700/90 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-zinc-500"
                      />
                    </div>
                  </label>
                </div>

                {/* Horizon Selector */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <span>推演周期</span>
                    <span className="tabular-nums text-zinc-400">{horizonText}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {QUICK_HORIZONS.map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setHorizonMonths(opt.v)}
                        className={`btn-press rounded-lg py-2 text-xs font-medium ${
                          horizonMonths === opt.v
                            ? 'bg-zinc-900 text-white shadow-2xs dark:bg-zinc-100 dark:text-zinc-900'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/75 dark:bg-zinc-800/90 dark:text-zinc-300 dark:hover:bg-zinc-700'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Collapsible Advanced Row */}
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/75 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/50">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="flex w-full items-center justify-between text-xs text-zinc-500 transition hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span className="tabular-nums">
                        {`${startDate} 起算 · 每月 ${paydayDay} 号发薪`}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-zinc-600 dark:text-zinc-300">
                      <span>更多参数</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          showAdvanced ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  <div className="collapse-grid" data-open={showAdvanced}>
                    <div className="collapse-inner">
                      <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                        <div className="block">
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            起算日期
                          </span>
                          <DatePicker
                            size="sm"
                            value={startDate}
                            onChange={setStartDate}
                            className="mt-1 w-full"
                          />
                        </div>

                        <div>
                          <div className="mb-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                            每月发薪日
                          </div>
                          <Select
                            size="sm"
                            variant="bordered"
                            className="w-full"
                            value={paydayDay}
                            onChange={setPaydayDay}
                            options={[1, 5, 10, 15, 20, 25].map((d) => ({
                              value: String(d),
                              label: `每月 ${d} 号`,
                            }))}
                          />
                        </div>

                        <div className="block">
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            出生年月日（选填）
                          </span>
                          <DatePicker
                            size="sm"
                            clearable
                            defaultViewYear={1998}
                            maxDate={todayIso()}
                            placeholder={tr('选填 · 算退休岁数')}
                            value={birthDate}
                            onChange={setBirthDate}
                            className="mt-1 w-full"
                          />
                        </div>

                        <label className="block">
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            自定义月数
                          </span>
                          <input
                            type="number"
                            min={6}
                            max={1200}
                            value={horizonMonths}
                            onChange={(e) => setHorizonMonths(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Primary CTA + Quiet Utility Footer */}
              <div className="mt-6 space-y-3">
                <button
                  type="submit"
                  className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                >
                  <span>创建账本，开始记账</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={onOpenImport}
                    className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>导入备份 / 分享码</span>
                  </button>

                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                    <Lock className="h-3 w-3" />
                    <span>{cloudUserEmail ? `已登录 ${cloudUserEmail}` : '未登录时数据仅留本机'}</span>
                  </span>
                </div>

                {onOpenLegal && (
                  <div className="flex flex-wrap items-center justify-center gap-3 border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-400 dark:border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => onOpenLegal('terms')}
                      className="inline-flex items-center gap-1 transition hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      <FileText className="h-3 w-3" />
                      <span>《用户协议》</span>
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => onOpenLegal('privacy')}
                      className="inline-flex items-center gap-1 transition hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      <span>《隐私政策》</span>
                    </button>
                    {onOpenFeedback && (
                      <>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={onOpenFeedback}
                          className="inline-flex items-center gap-1 transition hover:text-teal-700 dark:hover:text-teal-300"
                        >
                          <MessageSquarePlus className="h-3 w-3" />
                          <span>意见反馈</span>
                        </button>
                      </>
                    )}
                    {onOpenSponsor && (
                      <>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={onOpenSponsor}
                          className="inline-flex items-center gap-1 transition hover:text-amber-600 dark:hover:text-amber-300"
                        >
                          <Coffee className="h-3 w-3" />
                          <span>打赏支持</span>
                        </button>
                      </>
                    )}
                    <span>·</span>
                    <a
                      href="https://ifdian.net/a/yuliuapp"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition hover:text-violet-600 dark:hover:text-violet-300"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>爱发电</span>
                    </a>
                  </div>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN (6 cols): Prominent Cloud Account Card + Unified Calm Template List + Quiet Tools */}
          <div
            className={`flex flex-col justify-between gap-4 lg:col-span-6 ${
              mobileMode === 'templates' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* 1. Prominent Desktop Cloud Account Card (Impossible to miss!) */}
            {onOpenAuth && !cloudUserEmail && (
              <div className="surface-card hidden rounded-2xl border border-zinc-200/85 p-5 lg:block dark:border-zinc-800">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                      <Cloud className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        已有云端账本？登录或注册账号
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                        登录后支持多设备云端同步，自动合并本机已有账本，随时换机不丢数据。
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="btn-press inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  >
                    登录账号
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="btn-press inline-flex items-center justify-center rounded-xl bg-teal-600 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-teal-700 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
                  >
                    免费注册
                  </button>
                </div>
              </div>
            )}

            {/* 2. Unified Calm Sample & Templates List Card (Replaces 5 noisy multi-color boxes!) */}
            <div className="surface-card flex-1 overflow-hidden rounded-2xl border border-zinc-200/85 dark:border-zinc-800">
              <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-zinc-800/80">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  或从精选模板开始
                </span>
                <span className="text-[11px] text-zinc-400">一键生成 · 随时可改</span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {/* Featured Sample Ledger Row */}
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-50/90 dark:hover:bg-zinc-800/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                          5 年资产跃迁（示例账本）
                        </span>
                        <span className="shrink-0 rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                          推荐体验
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                        含养老金曲线、公积金池、薪资波动、日常预算与抉择/概率分支
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                    <span className="hidden sm:inline">载入</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>

                {/* 4 Clean Monochrome Life Template Rows */}
                {onLoadTemplate &&
                  LIFE_TEMPLATES.map((tpl) => {
                    const Icon = TEMPLATE_ICON[tpl.accent];
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => onLoadTemplate(tpl.id)}
                        className="group flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-zinc-50/90 dark:hover:bg-zinc-800/40"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                                {tpl.title}
                              </span>
                              <span className="shrink-0 text-[11px] text-zinc-400 tabular-nums">
                                {tpl.horizonLabel}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                              {tpl.subtitle}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-300 transition-all group-hover:translate-x-0.5 group-hover:text-zinc-600 dark:text-zinc-600 dark:group-hover:text-zinc-300" />
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* 3. Quiet Inline Utility Row (No giant competing banners!) */}
            {(onOpenFateQuiz || onOpenRetirement || onOpenLoanTruthMirror || onOpenAiCopilot) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50/60 px-4 py-2.5 text-xs dark:border-zinc-800/80 dark:bg-zinc-900/40">
                <span className="text-zinc-500 dark:text-zinc-400">先不建账，免费公用工具：</span>
                <div className="flex flex-wrap items-center gap-3">
                  {onOpenAiCopilot && (
                    <button
                      type="button"
                      onClick={() => onOpenAiCopilot('builder')}
                      className="inline-flex items-center gap-1 font-semibold text-violet-700 transition hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      <span>AI 对话建账</span>
                    </button>
                  )}
                  {onOpenLoanTruthMirror && (
                    <button
                      type="button"
                      onClick={onOpenLoanTruthMirror}
                      className="inline-flex items-center gap-1 font-semibold text-rose-700 transition hover:text-rose-800 dark:text-rose-300 dark:hover:text-rose-200"
                    >
                      <Scale className="h-3 w-3" />
                      <span>利率照妖镜</span>
                    </button>
                  )}
                  {onOpenFateQuiz && (
                    <button
                      type="button"
                      onClick={onOpenFateQuiz}
                      className="inline-flex items-center gap-1 font-medium text-zinc-700 transition hover:text-teal-700 dark:text-zinc-300 dark:hover:text-teal-400"
                    >
                      <span>30 秒财务命运签</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                  {onOpenRetirement && (
                    <button
                      type="button"
                      onClick={onOpenRetirement}
                      className="inline-flex items-center gap-1 font-medium text-zinc-700 transition hover:text-sky-700 dark:text-zinc-300 dark:hover:text-sky-400"
                    >
                      <span>早退与养老金试算</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Calm Four-Don'ts Public Social Charter Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl border border-zinc-200/70 bg-zinc-50/55 px-4 py-2.5 text-[11px] text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-900/35 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-200">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            <span>预流四不做原则</span>
          </span>
          <span>不导流网贷</span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span>不卖理财课</span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span>不贩卖焦虑</span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span>纯本地算力隐私优先</span>
        </div>
      </div>
    </div>
  );
}
