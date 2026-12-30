import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  CreditCard,
  Landmark,
  Lock,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  D,
  Decimal,
  computeAgeFromBirthDate,
  type CreditCardAccount,
  type CreditCardCycleAlert,
  type FixedAssetItem,
  type HouseholdPartnerProfile,
  type HousingFundBufferConfig,
  type Ledger,
  type LiquidAssetBufferItem,
  type PlanGroup,
} from '@yuliu/shared';
import { fmtCompactMoney, fmtMoney } from '../../lib/format.js';
import { usePreferences } from '../../lib/preferences.js';
import { DatePicker, MonthPicker } from '../common/DatePicker.js';
import { MoneyMathInput } from '../common/MoneyMathInput.js';
import { Select } from '../common/Select.js';

interface AdvancedAssetsAndAccountsBarProps {
  ledger: Ledger;
  creditCardAlerts?: CreditCardCycleAlert[];
  disabled?: boolean;
  compact?: boolean;
  onUpdateLedger: (patch: Partial<Ledger>) => void;
}

type AdvTab = 'assets' | 'housing_fund' | 'cards' | 'deposits' | 'partner';

function mkId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}

export function AdvancedAssetsAndAccountsBar({
  ledger,
  creditCardAlerts = [],
  disabled = false,
  compact = false,
  onUpdateLedger,
}: AdvancedAssetsAndAccountsBarProps) {
  const { tr } = usePreferences();
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<AdvTab>('assets');

  const fixedAssets = ledger.fixedAssets ?? [];
  const creditCards = ledger.creditCards ?? [];
  const hf: HousingFundBufferConfig = ledger.liquidityPool?.housingFund ?? {
    enabled: false,
    withdrawableBalance: '0',
    monthlyAccrual: '0',
    cadence: 'quarterly',
    maxPerWithdrawal: null,
    earliestDate: null,
    autoWithdrawToCash: false,
  };
  const deposits = ledger.liquidityPool?.liquidAssets ?? [];
  const partner: HouseholdPartnerProfile = ledger.partnerProfile ?? {
    enabled: false,
    name: tr('伴侣'),
    birthDate: null,
    retireAge: 55,
    pensionStartAge: 58,
    estimatedMonthlyPensionToday: '3500',
  };
  const planGroups: PlanGroup[] = ledger.planGroups ?? [];

  // Inline quick-add form drafts
  const [assetName, setAssetName] = useState('');
  const [assetCat, setAssetCat] = useState<FixedAssetItem['category']>('property');
  const [assetVal, setAssetVal] = useState('');
  const [assetGrowth, setAssetGrowth] = useState('1.5');
  const [assetAcqMonth, setAssetAcqMonth] = useState('');
  const [assetRental, setAssetRental] = useState('');
  const [assetGroupId, setAssetGroupId] = useState('');

  const [cardName, setCardName] = useState('');
  const [cardStmtDay, setCardStmtDay] = useState('5');
  const [cardRepayDay, setCardRepayDay] = useState('23');
  const [cardLimit, setCardLimit] = useState('50000');

  const [depName, setDepName] = useState('');
  const [depAmt, setDepAmt] = useState('');
  const [depMatDate, setDepMatDate] = useState('');
  const [depAutoRelease, setDepAutoRelease] = useState(true);

  const summaryStats = useMemo(() => {
    const activeAssetsTotal = fixedAssets
      .filter((a) => a.enabled)
      .reduce((s, a) => s.plus(D(a.currentValue || '0')), new Decimal(0));
    const activeCardsCount = creditCards.filter((c) => c.enabled).length;
    const lockedTotal = deposits
      .filter((d) => d.enabled && Boolean(d.maturityDate))
      .reduce((s, d) => s.plus(D(d.amount || '0')), new Decimal(0));
    const hasAutoHf = Boolean(hf.enabled && hf.autoWithdrawToCash);
    const hasPartner = Boolean(partner.enabled);
    const configuredCount =
      (activeAssetsTotal.gt(0) ? 1 : 0) +
      (activeCardsCount > 0 ? 1 : 0) +
      (lockedTotal.gt(0) ? 1 : 0) +
      (hasAutoHf ? 1 : 0) +
      (hasPartner ? 1 : 0);
    return {
      activeAssetsTotal,
      activeCardsCount,
      lockedTotal,
      hasAutoHf,
      hasPartner,
      configuredCount,
    };
  }, [fixedAssets, creditCards, deposits, hf.enabled, hf.autoWithdrawToCash, partner.enabled]);

  const partnerAge = computeAgeFromBirthDate(partner.birthDate);
  const todayIsoStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  const patchLiquidityPool = (patch: Partial<NonNullable<Ledger['liquidityPool']>>) => {
    onUpdateLedger({
      liquidityPool: {
        ...(ledger.liquidityPool ?? {}),
        ...patch,
      },
    });
  };

  return (
    <section className="surface-card overflow-hidden rounded-2xl">
      {/* Compact 1-Row Status Bar (Zero clutter when unconfigured!) */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Building2 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            进阶资产与账户
          </span>

          {summaryStats.configuredCount === 0 ? (
            <span className="text-[11px] text-zinc-400">
              {compact ? '房产 · 公积金 · 信用卡 · 定期 · 伴侣' : '房产估值 / 公积金自动提取 / 多张信用卡账单日 / 定期存款 / 家庭伴侣'}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
              {summaryStats.activeAssetsTotal.gt(0) && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {`固定资产 ${fmtCompactMoney(summaryStats.activeAssetsTotal.toFixed(2))}`}
                </span>
              )}
              {summaryStats.hasAutoHf && (
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                  公积金自动提取
                </span>
              )}
              {summaryStats.activeCardsCount > 0 && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  {`${summaryStats.activeCardsCount} 张信用卡`}
                </span>
              )}
              {summaryStats.lockedTotal.gt(0) && (
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                  {`锁定定期 ${fmtCompactMoney(summaryStats.lockedTotal.toFixed(2))}`}
                </span>
              )}
              {summaryStats.hasPartner && (
                <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  家庭双成员
                </span>
              )}
            </div>
          )}

          {creditCardAlerts.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertTriangle className="h-3 w-3" />
              <span>{`${creditCardAlerts.length} 笔超额预警`}</span>
            </span>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          <span>{expanded ? '收起' : '按需配置'}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      <div className="collapse-grid" data-open={expanded ? 'true' : 'false'}>
        <div className="collapse-inner">
          <div className="border-t border-zinc-100 p-3.5 space-y-3.5 text-xs dark:border-zinc-800/80">
            {/* 5 Clean Mini Tabs */}
            <div className="scroll-rail flex gap-1.5 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'assets' as const, label: '房产/固定资产', icon: Building2, badge: fixedAssets.length || null },
                  { id: 'housing_fund' as const, label: '公积金账户', icon: Landmark, badge: hf.autoWithdrawToCash ? '开' : null },
                  { id: 'cards' as const, label: '多张信用卡', icon: CreditCard, badge: creditCards.length || null },
                  { id: 'deposits' as const, label: '定期/锁定资金', icon: Lock, badge: deposits.filter((d) => d.maturityDate).length || null },
                  { id: 'partner' as const, label: '家庭双成员', icon: Users, badge: partner.enabled ? '开' : null },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`btn-press inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    {tab.badge !== null && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                          active
                            ? 'bg-white/20 text-white dark:bg-zinc-900/20 dark:text-zinc-900'
                            : 'bg-white text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: Fixed Assets (Property / Vehicle / Rental Equity) */}
            {activeTab === 'assets' && (
              <div className="space-y-3">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  录入房产、车辆等固定资产后，全貌净资产会自动计入估值涨跌与房贷本金偿还形成的真实净值；还可绑定「规划组」做买房方案联动。
                </p>
                {fixedAssets.length > 0 && (
                  <div className="space-y-2">
                    {fixedAssets.map((fa) => (
                      <div
                        key={fa.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5 tabular-nums dark:border-zinc-800 dark:bg-zinc-900/50"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`font-semibold text-zinc-900 dark:text-zinc-100 ${!fa.enabled ? 'line-through opacity-50' : ''}`}>
                              {fa.name}
                            </span>
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                              {fa.category === 'property' ? '房产' : fa.category === 'vehicle' ? '车辆' : '其他资产'}
                            </span>
                            <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                              {fmtCompactMoney(fa.currentValue)}
                            </span>
                            <span className="text-[10px] text-zinc-400">
                              {`年变动 ${D(fa.annualChangePct).gte(0) ? '+' : ''}${fa.annualChangePct}%`}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-2 text-[10px] text-zinc-400">
                            {fa.acquireMonth && <span>{`${fa.acquireMonth} 购入计入`}</span>}
                            {fa.monthlyRentalIncome && D(fa.monthlyRentalIncome).gt(0) && (
                              <span className="text-teal-700 dark:text-teal-400">
                                {`月租金/收益 +${fmtMoney(fa.monthlyRentalIncome)}`}
                              </span>
                            )}
                            {fa.groupId && (
                              <span>
                                {`联动规划组：${planGroups.find((g) => g.id === fa.groupId)?.name ?? ''}`}
                              </span>
                            )}
                          </div>
                        </div>
                        {!disabled && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateLedger({
                                  fixedAssets: fixedAssets.map((a) =>
                                    a.id === fa.id ? { ...a, enabled: !a.enabled } : a,
                                  ),
                                })
                              }
                              className="rounded-lg bg-white px-2 py-1 text-[10px] font-semibold text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700"
                            >
                              {fa.enabled ? '暂停' : '启用'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateLedger({
                                  fixedAssets: fixedAssets.filter((a) => a.id !== fa.id),
                                })
                              }
                              className="rounded-lg p-1 text-zinc-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!disabled && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!assetName.trim() || !D(assetVal || '0').gt(0)) return;
                      const nextItem: FixedAssetItem = {
                        id: mkId('fa'),
                        name: assetName.trim(),
                        category: assetCat,
                        currentValue: D(assetVal).toFixed(2),
                        annualChangePct: assetGrowth.trim() || '0',
                        acquireMonth: assetAcqMonth || null,
                        monthlyRentalIncome: assetRental.trim() ? D(assetRental).toFixed(2) : null,
                        groupId: assetGroupId || null,
                        enabled: true,
                      };
                      onUpdateLedger({ fixedAssets: [...fixedAssets, nextItem] });
                      setAssetName('');
                      setAssetVal('');
                      setAssetRental('');
                      setAssetAcqMonth('');
                    }}
                    className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-900/50"
                  >
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        required
                        placeholder={tr('资产名，如：广州自住房')}
                        value={assetName}
                        onChange={(e) => setAssetName(e.target.value)}
                        className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <Select
                        size="sm"
                        variant="bordered"
                        value={assetCat}
                        onChange={(v) => {
                          setAssetCat(v as FixedAssetItem['category']);
                          if (v === 'vehicle' && assetGrowth === '1.5') setAssetGrowth('-12');
                          if (v === 'property' && assetGrowth === '-12') setAssetGrowth('1.5');
                        }}
                        options={[
                          { value: 'property', label: '房产' },
                          { value: 'vehicle', label: '车辆' },
                          { value: 'other', label: '其他资产' },
                        ]}
                      />
                      <MoneyMathInput
                        showMathBar={false}
                        placeholder={tr('当前估值 (¥)')}
                        value={assetVal}
                        onValueChange={setAssetVal}
                        className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <input
                        type="number"
                        step="0.5"
                        placeholder={tr('年涨跌% (如1.5/-12)')}
                        value={assetGrowth}
                        onChange={(e) => setAssetGrowth(e.target.value)}
                        className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <MonthPicker
                        size="sm"
                        clearable
                        placeholder={tr('购入月（空=已持有）')}
                        value={assetAcqMonth}
                        onChange={setAssetAcqMonth}
                        className="w-full"
                      />
                      <MoneyMathInput
                        showMathBar={false}
                        placeholder={tr('月租金/收益（选填）')}
                        value={assetRental}
                        onValueChange={setAssetRental}
                        className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <div className="flex items-center gap-1.5">
                        {planGroups.length > 0 && (
                          <Select
                            size="sm"
                            variant="bordered"
                            className="flex-1"
                            value={assetGroupId}
                            onChange={setAssetGroupId}
                            options={[
                              { value: '', label: '不绑定规划组' },
                              ...planGroups.map((g) => ({ value: g.id, label: g.name })),
                            ]}
                          />
                        )}
                        <button
                          type="submit"
                          className="btn-press inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>添加资产</span>
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 2: Auto-Accruing Housing Fund Account */}
            {activeTab === 'housing_fund' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    开启自动运转后，每月双边缴存会自动累积进公积金余额，并按你设定的周期自动提取回流活期现金或冲抵房贷月供。
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={Boolean(hf.enabled && hf.autoWithdrawToCash)}
                      onChange={(e) =>
                        patchLiquidityPool({
                          housingFund: {
                            ...hf,
                            enabled: e.target.checked,
                            autoWithdrawToCash: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-teal-600"
                    />
                    <span>开启自动累积与提取</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">当前账户余额 (¥)</span>
                    <MoneyMathInput
                      showMathBar={false}
                      disabled={disabled}
                      value={hf.withdrawableBalance}
                      onValueChange={(v) =>
                        patchLiquidityPool({ housingFund: { ...hf, withdrawableBalance: v || '0' } })
                      }
                      wrapperClassName="mt-1"
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">双边月缴存额 (¥/月)</span>
                    <MoneyMathInput
                      showMathBar={false}
                      disabled={disabled}
                      value={hf.monthlyAccrual}
                      onValueChange={(v) =>
                        patchLiquidityPool({ housingFund: { ...hf, monthlyAccrual: v || '0' } })
                      }
                      wrapperClassName="mt-1"
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                  <div>
                    <span className="text-[10px] text-zinc-400">自动提取频率</span>
                    <Select
                      size="sm"
                      variant="bordered"
                      disabled={disabled}
                      className="mt-1 w-full"
                      value={hf.cadence}
                      onChange={(v) =>
                        patchLiquidityPool({
                          housingFund: { ...hf, cadence: v as HousingFundBufferConfig['cadence'] },
                        })
                      }
                      options={[
                        { value: 'monthly', label: '每月自动提取' },
                        { value: 'quarterly', label: '每季提取（3/6/9/12月）' },
                        { value: 'once', label: '仅一次性提取' },
                      ]}
                    />
                  </div>
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">单次提取上限 (空=全额)</span>
                    <MoneyMathInput
                      showMathBar={false}
                      disabled={disabled}
                      placeholder={tr('不限')}
                      value={hf.maxPerWithdrawal ?? ''}
                      onValueChange={(v) =>
                        patchLiquidityPool({
                          housingFund: { ...hf, maxPerWithdrawal: v.trim() || null },
                        })
                      }
                      wrapperClassName="mt-1"
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 3: Multi-Credit-Card Billing Cycles & Credit Limits */}
            {activeTab === 'cards' && (
              <div className="space-y-3">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  录入各张信用卡的账单日、还款日与信用额度。刷卡消费绑定卡片后，系统按真实账单日精确推算还款日（最长 50 天免息期）并预警爆卡风险。
                </p>

                {creditCardAlerts.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-[11px] text-rose-800 tabular-nums dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-200">
                    {creditCardAlerts.map((al) => (
                      <div key={`${al.cardId}-${al.repayMonth}`} className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                        <span>
                          {`${al.cardName} 于 ${al.repayDate} 账期累计刷卡 ${fmtMoney(al.cycleSpend)}，超出额度 ${fmtMoney(al.creditLimit)}（超额 ${fmtMoney(al.overLimitAmount)}）`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {creditCards.length > 0 && (
                  <div className="space-y-2">
                    {creditCards.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 tabular-nums dark:border-zinc-800 dark:bg-zinc-900/50"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">{c.name}</span>
                          <span className="text-[11px] text-zinc-500">
                            {`账单日 ${c.statementDay} 号 · 还款日 ${c.repayDay} 号 · 额度 ${fmtCompactMoney(c.creditLimit)}`}
                          </span>
                        </div>
                        {!disabled && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateLedger({
                                creditCards: creditCards.filter((x) => x.id !== c.id),
                              })
                            }
                            className="rounded-lg p-1 text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!disabled && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!cardName.trim()) return;
                      const nextCard: CreditCardAccount = {
                        id: mkId('cc'),
                        name: cardName.trim(),
                        statementDay: Math.max(1, Math.min(28, Number(cardStmtDay) || 5)),
                        repayDay: Math.max(1, Math.min(28, Number(cardRepayDay) || 23)),
                        creditLimit: D(cardLimit || '50000').toFixed(2),
                        enabled: true,
                      };
                      onUpdateLedger({ creditCards: [...creditCards, nextCard] });
                      setCardName('');
                    }}
                    className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 sm:grid-cols-5 dark:border-zinc-800 dark:bg-zinc-900/50"
                  >
                    <input
                      type="text"
                      required
                      placeholder={tr('卡名，如：招行信用卡')}
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <input
                      type="number"
                      min={1}
                      max={28}
                      placeholder={tr('账单日 (1-28)')}
                      value={cardStmtDay}
                      onChange={(e) => setCardStmtDay(e.target.value)}
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <input
                      type="number"
                      min={1}
                      max={28}
                      placeholder={tr('还款日 (1-28)')}
                      value={cardRepayDay}
                      onChange={(e) => setCardRepayDay(e.target.value)}
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <MoneyMathInput
                      showMathBar={false}
                      placeholder={tr('额度 (¥)')}
                      value={cardLimit}
                      onValueChange={setCardLimit}
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <button
                      type="submit"
                      className="btn-press col-span-2 inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white hover:bg-zinc-800 sm:col-span-1 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>添加卡片</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* TAB 4: Locked Term Deposits / Illiquid Cash */}
            {activeTab === 'deposits' && (
              <div className="space-y-3">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  把未到期的定期存单、大额存单或暂不可动用的资金录在这里：到期前计入「全貌总资产」但不虚增眼前可花活期，到期日自动解锁回流活期池。
                </p>
                {deposits.length > 0 && (
                  <div className="space-y-2">
                    {deposits.map((dp) => (
                      <div
                        key={dp.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 tabular-nums dark:border-zinc-800 dark:bg-zinc-900/50"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">{dp.name}</span>
                          <span className="font-bold text-sky-700 dark:text-sky-300">{fmtMoney(dp.amount)}</span>
                          {dp.maturityDate && (
                            <span className="text-[11px] text-zinc-500">
                              {`${dp.maturityDate} 到期${dp.autoReleaseToCash ? ' · 自动转活期' : ''}`}
                            </span>
                          )}
                        </div>
                        {!disabled && (
                          <button
                            type="button"
                            onClick={() =>
                              patchLiquidityPool({
                                liquidAssets: deposits.filter((x) => x.id !== dp.id),
                              })
                            }
                            className="rounded-lg p-1 text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!disabled && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!depName.trim() || !D(depAmt || '0').gt(0)) return;
                      const nextDep: LiquidAssetBufferItem = {
                        id: mkId('dep'),
                        name: depName.trim(),
                        amount: D(depAmt).toFixed(2),
                        haircutPct: 100,
                        maturityDate: depMatDate || null,
                        autoReleaseToCash: depAutoRelease,
                        enabled: true,
                      };
                      patchLiquidityPool({ liquidAssets: [...deposits, nextDep] });
                      setDepName('');
                      setDepAmt('');
                      setDepMatDate('');
                    }}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900/50"
                  >
                    <input
                      type="text"
                      required
                      placeholder={tr('名称，如：1年期大额存单')}
                      value={depName}
                      onChange={(e) => setDepName(e.target.value)}
                      className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <MoneyMathInput
                      showMathBar={false}
                      placeholder={tr('锁定金额 (¥)')}
                      value={depAmt}
                      onValueChange={setDepAmt}
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <DatePicker
                      size="sm"
                      clearable
                      placeholder={tr('选择到期日')}
                      value={depMatDate}
                      onChange={setDepMatDate}
                      className="w-full"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                        <input
                          type="checkbox"
                          checked={depAutoRelease}
                          onChange={(e) => setDepAutoRelease(e.target.checked)}
                          className="h-3.5 w-3.5 accent-sky-600"
                        />
                        <span>到期转活期</span>
                      </label>
                      <button
                        type="submit"
                        className="btn-press inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>添加</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 5: Household Dual-Member Partner Profile */}
            {activeTab === 'partner' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    开启家庭双成员后，早退与养老金规划会自动并入伴侣到达法定领龄后的第二份养老金流，按双方真实年龄差联动计算。
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={Boolean(partner.enabled)}
                      onChange={(e) =>
                        onUpdateLedger({
                          partnerProfile: { ...partner, enabled: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-violet-600"
                    />
                    <span>启用家庭双成员</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">成员称呼</span>
                    <input
                      type="text"
                      disabled={disabled}
                      value={partner.name}
                      onChange={(e) =>
                        onUpdateLedger({
                          partnerProfile: { ...partner, name: e.target.value },
                        })
                      }
                      className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                  <div>
                    <span className="text-[10px] text-zinc-400">
                      {partnerAge !== null ? `伴侣出生日期 (${partnerAge}岁)` : '伴侣出生日期'}
                    </span>
                    <DatePicker
                      size="sm"
                      clearable
                      disabled={disabled}
                      defaultViewYear={1998}
                      maxDate={todayIsoStr}
                      placeholder={tr('选填出生日期')}
                      value={partner.birthDate ?? ''}
                      onChange={(v) =>
                        onUpdateLedger({
                          partnerProfile: { ...partner, birthDate: v || null },
                        })
                      }
                      className="mt-1 w-full"
                    />
                  </div>
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">伴侣领养老金岁数</span>
                    <input
                      type="number"
                      min={50}
                      max={75}
                      disabled={disabled}
                      value={partner.pensionStartAge ?? 58}
                      onChange={(e) =>
                        onUpdateLedger({
                          partnerProfile: {
                            ...partner,
                            pensionStartAge: Math.max(50, Math.min(75, Number(e.target.value) || 58)),
                          },
                        })
                      }
                      className="mt-1 h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">预估伴侣月养老金 (现值 ¥)</span>
                    <MoneyMathInput
                      showMathBar={false}
                      disabled={disabled}
                      value={partner.estimatedMonthlyPensionToday ?? '3500'}
                      onValueChange={(v) =>
                        onUpdateLedger({
                          partnerProfile: {
                            ...partner,
                            estimatedMonthlyPensionToday: v || '0',
                          },
                        })
                      }
                      wrapperClassName="mt-1"
                      className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
