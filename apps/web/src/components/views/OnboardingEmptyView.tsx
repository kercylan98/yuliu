import { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  Cloud,
  FileText,
  Home,
  Laptop,
  Lock,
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
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onOpenLegal?: (tab: LegalDocTab) => void;
  cloudUserEmail?: string | null;
}

const TEMPLATE_STYLE: Record<
  LifeTemplateMeta['accent'],
  { icon: typeof Briefcase; badge: string; ring: string; iconBg: string }
> = {
  teal: {
    icon: Briefcase,
    badge: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
    ring: 'hover:border-teal-300/90 dark:hover:border-teal-500/45',
    iconBg: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
  },
  violet: {
    icon: TrendingUp,
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    ring: 'hover:border-violet-300/90 dark:hover:border-violet-500/45',
    iconBg: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  },
  amber: {
    icon: Home,
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    ring: 'hover:border-amber-300/90 dark:hover:border-amber-500/45',
    iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  sky: {
    icon: Laptop,
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    ring: 'hover:border-sky-300/90 dark:hover:border-sky-500/45',
    iconBg: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  },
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
  onOpenAuth,
  onOpenLegal,
  cloudUserEmail,
}: OnboardingEmptyViewProps) {
  const { currencySymbol, tr } = usePreferences();

  const [mobileMode, setMobileMode] = useState<'create' | 'templates'>('create');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [name, setName] = useState(() => tr('我的现金流账本'));
  const [startingCash, setStartingCash] = useState('');
  const [reserveAmount, setReserveAmount] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [birthDate, setBirthDate] = useState('');
  const [paydayDay, setPaydayDay] = useState('5');
  const [horizonMonths, setHorizonMonths] = useState('24');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(6, Math.min(360, Number(horizonMonths) || 24));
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

  const horizonNum = Math.max(6, Math.min(360, Number(horizonMonths) || 24));
  const horizonText =
    horizonNum >= 12 && horizonNum % 12 === 0
      ? `${horizonNum / 12} 年`
      : `${horizonNum} 个月`;

  return (
    <div className="flex min-h-[calc(100vh-56px)] items-start justify-center px-4 py-5 sm:px-6 lg:items-center lg:py-8 xl:px-10">
      <div className="animate-fade-up w-full max-w-[1160px]">
        {/* Viral Quick Entry Spotlight Row (30s Fate Quiz + Early Retirement & Pension Planner) */}
        {(onOpenFateQuiz || onOpenRetirement) && (
          <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {onOpenFateQuiz && (
              <button
                type="button"
                onClick={onOpenFateQuiz}
                className="group btn-press flex w-full items-center justify-between gap-3 rounded-2xl border border-teal-200/90 bg-gradient-to-r from-teal-50/90 via-white to-violet-50/75 p-4 text-left shadow-xs transition hover:border-teal-400 hover:shadow-md dark:border-teal-500/30 dark:from-teal-500/12 dark:via-zinc-900/95 dark:to-violet-500/12 dark:hover:border-teal-400/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-sm">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                        30 秒测测你的财务命运签
                      </span>
                      <span className="rounded-full bg-teal-600/12 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-400/15 dark:text-teal-300">
                        5 题出图 · 免建账
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      测暗礁倒计时、资产跃阶日与裸辞续航，可一键转完整账本
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-teal-600 transition-transform group-hover:translate-x-0.5 dark:text-teal-400" />
              </button>
            )}

            {onOpenRetirement && (
              <button
                type="button"
                onClick={onOpenRetirement}
                className="group btn-press flex w-full items-center justify-between gap-3 rounded-2xl border border-sky-200/90 bg-gradient-to-r from-sky-50/90 via-white to-indigo-50/75 p-4 text-left shadow-xs transition hover:border-sky-400 hover:shadow-md dark:border-sky-500/30 dark:from-sky-500/12 dark:via-zinc-900/95 dark:to-indigo-500/12 dark:hover:border-sky-400/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-500 text-white shadow-sm">
                    <TrendingUp className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                        早退与退休金规划
                      </span>
                      <span className="rounded-full bg-sky-600/12 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                        任意岁数 · 目标反推
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      30–65 岁任意停工 · 算清领养老金空窗期与停工后资产维持
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-sky-600 transition-transform group-hover:translate-x-0.5 dark:text-sky-400" />
              </button>
            )}
          </div>
        )}

        {/* Mobile-only compact header + mode switch (fits entire flow in 1 screen, zero long scroll!) */}
        <div className="mb-4 space-y-3 lg:hidden">
          <div className="flex items-center gap-3">
            <BrandMark size="lg" />
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                从你的真实数字开始
              </h1>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                本机隐私存储 · 日级余额推演 · 30 秒建账
              </p>
            </div>
          </div>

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
              <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>模板与示例</span>
            </button>
          </div>
        </div>

        {/* Main Asymmetric 12-Column Grid on PC / Dual-Screen Hinge-Aware Split on Surface Duo & Foldables */}
        <div className="duo-split-grid grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          {/* LEFT COLUMN (5 cols): Brand Pitch + Streamlined Create Form */}
          <div
            className={`flex flex-col justify-between lg:col-span-5 ${
              mobileMode === 'create' ? 'block' : 'hidden lg:flex'
            }`}
          >
            {/* Desktop Hero Intro */}
            <div className="mb-5 hidden lg:block">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50/90 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200/70 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/20">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>纯本地计算 · 零推销 · 日级恒等核平</span>
              </div>
              <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight text-zinc-900 dark:text-zinc-100">
                从你的真实数字开始
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                不预填陌生数据，填 2 个起点数字，立刻算出未来每一天的余额底线与自由拐点。
              </p>
            </div>

            {/* Streamlined Create Form Card */}
            <form
              onSubmit={handleSubmit}
              className="hero-ambient surface-card flex flex-1 flex-col justify-between rounded-2xl p-5 sm:p-6"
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
                    onChange={(e) => setName(e.target.value)}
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
                      <span className="pointer-events-none absolute left-3 top-5.5 z-10 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                        {currencySymbol}
                      </span>
                      <MoneyMathInput
                        required
                        autoFocus
                        placeholder="如 5000 或 微信+银行卡"
                        value={startingCash}
                        onValueChange={setStartingCash}
                        className="w-full rounded-xl border border-zinc-200/90 bg-white py-2.5 pl-8 pr-3 text-base font-semibold tabular-nums text-zinc-900 focus:border-zinc-500 dark:border-zinc-700/90 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-zinc-500"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      应急备用金（选填）
                    </span>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute left-3 top-5.5 z-10 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                        {currencySymbol}
                      </span>
                      <MoneyMathInput
                        placeholder="如 2000"
                        value={reserveAmount}
                        onValueChange={setReserveAmount}
                        className="w-full rounded-xl border border-zinc-200/90 bg-white py-2.5 pl-8 pr-3 text-base font-semibold tabular-nums text-zinc-900 focus:border-zinc-500 dark:border-zinc-700/90 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-zinc-500"
                      />
                    </div>
                  </label>
                </div>

                {/* Compact Single-Row Horizon Selector */}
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

                {/* Collapsible Advanced Row (Start Date, Payday, Custom Months) — keeps Mobile & PC crisp! */}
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
                            max={360}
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

              {/* Primary CTA + Quiet Secondary Links */}
              <div className="mt-5 space-y-3">
                <button
                  type="submit"
                  className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                  <span>创建账本，开始记账</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onOpenImport}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>导入备份 / 分享码</span>
                    </button>

                    {onOpenAuth && !cloudUserEmail && (
                      <button
                        type="button"
                        onClick={() => onOpenAuth('login')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1.5 font-medium text-teal-800 transition hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
                      >
                        <Cloud className="h-3.5 w-3.5" />
                        <span>登录同步云端账本</span>
                      </button>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                    <Lock className="h-3 w-3" />
                    <span>{cloudUserEmail ? `已登录 ${cloudUserEmail}` : '数据仅留本机'}</span>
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
                  </div>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN (7 cols): Featured 5-Year Sample Showcase + 2×2 Life Templates */}
          <div
            className={`flex flex-col justify-between gap-3.5 lg:col-span-7 ${
              mobileMode === 'templates' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Header row */}
            <div className="flex items-center justify-between px-0.5">
              <div>
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  不想从零填起？3 秒套用精选模板
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  一键生成独立账本，全部金额、阶段与概率随时自由修改
                </p>
              </div>
              <span className="hidden rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-500 sm:inline-block dark:bg-zinc-900 dark:text-zinc-400">
                随时可删改
              </span>
            </div>

            {/* Spotlight Featured Card: Brand-New 5-Year Wealth Growth Sample */}
            <button
              type="button"
              onClick={onLoadDemo}
              className="group btn-press relative overflow-hidden rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/85 via-white to-indigo-50/60 p-4 text-left shadow-xs transition hover:border-teal-400/80 hover:shadow-md dark:border-teal-500/25 dark:from-teal-950/45 dark:via-zinc-900/95 dark:to-indigo-950/35 dark:hover:border-teal-400/50"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-teal-500 dark:text-zinc-950">
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>先逛逛示例</span>
                    </span>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-800/80 dark:text-zinc-300 dark:ring-zinc-700">
                      5 年 · 60 个月
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    5 年资产跃迁（示例账本）
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    体验完整决策沙盘、蒙特卡洛 500 次压测、阶梯定投复利与双概率分支
                  </p>
                </div>

                {/* Decorative Rising Trajectory Mini-Visual */}
                <div className="hidden shrink-0 flex-col items-end gap-1.5 sm:flex">
                  <svg
                    viewBox="0 0 112 42"
                    className="h-10 w-28 overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="onboardSparkFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 2 36 C 22 35, 34 31, 48 26 C 64 20, 82 14, 110 4 L 110 40 L 2 40 Z"
                      fill="url(#onboardSparkFill)"
                    />
                    <path
                      d="M 2 36 C 22 35, 34 31, 48 26 C 64 20, 82 14, 110 4"
                      fill="none"
                      stroke="#14B8A6"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx="110" cy="4" r="3" fill="#14B8A6" />
                  </svg>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 transition-transform group-hover:translate-x-0.5 dark:text-teal-300">
                    <span>一键载入体验</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </button>

            {/* 2×2 Curated Life Templates Grid — Compact, Balanced, Always Above the Fold! */}
            {onLoadTemplate && (
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                {LIFE_TEMPLATES.map((tpl) => {
                  const style = TEMPLATE_STYLE[tpl.accent];
                  const Icon = style.icon;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onLoadTemplate(tpl.id)}
                      className={`group surface-card btn-press flex flex-col justify-between rounded-2xl border border-zinc-200/80 p-4 text-left transition-all duration-150 dark:border-zinc-800 ${style.ring}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${style.iconBg}`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${style.badge}`}
                          >
                            {tpl.horizonLabel}
                          </span>
                        </div>
                        <h3 className="mt-2.5 text-[13px] font-bold text-zinc-900 dark:text-zinc-100">
                          {tpl.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                          {tpl.subtitle}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                        <div className="flex flex-wrap gap-1">
                          {tpl.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800/90 dark:text-zinc-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
