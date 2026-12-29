import {
  D,
  Decimal,
  computeFinancingMonthlyPayment,
  getEffectiveRecurringAmount,
  resolveInvestmentCategory,
  type Entry,
  type EntryKind,
  type FinancingPayload,
  type IncomePayload,
  type InvestmentPayload,
  type LiabilityPayload,
  type OneoffPayload,
  type RecurringPayload,
} from '@yuliu/shared';

export type LedgerSemanticGroupKey = 'income' | 'fixed_debt' | 'oneoff' | 'wealth';

export interface LedgerMonthlyStructure {
  monthlyIncome: Decimal;
  monthlyRecurring: Decimal;
  monthlyDebt: Decimal;
  monthlyFixedAndDebt: Decimal;
  totalRemainingDebt: Decimal;
  monthlyInvest: Decimal;
  totalInitialHoldings: Decimal;
  monthlyNetSurplus: Decimal;
  oneoffCount: number;
  oneoffTotal: Decimal;
  /** Percentages of monthlyIncome for the proportional cashflow bar */
  fixedDebtPct: number;
  investPct: number;
  surplusPct: number;
}

export function getEntryMonthlyNormalized(entry: Entry): Decimal {
  if (!entry.isActive) return new Decimal(0);
  if (entry.kind === 'income') {
    const p = entry.payload as IncomePayload;
    const amt = D(p.amount || '0');
    if (p.frequency === 'monthly') return amt;
    if (p.frequency === 'quarterly') return amt.div(3);
    if (p.frequency === 'yearly') return amt.div(12);
    return new Decimal(0);
  }
  if (entry.kind === 'recurring') {
    const p = entry.payload as RecurringPayload;
    const amt = getEffectiveRecurringAmount(p);
    if (p.frequency === 'quarterly') return amt.div(3);
    if (p.frequency === 'yearly') return amt.div(12);
    return amt;
  }
  if (entry.kind === 'liability') {
    const p = entry.payload as LiabilityPayload;
    if ((p.remainingPeriods ?? 0) <= 0) return new Decimal(0);
    return D(p.monthly || '0');
  }
  if (entry.kind === 'financing') {
    const p = entry.payload as FinancingPayload;
    if ((p.periods ?? 0) <= 0) return new Decimal(0);
    return computeFinancingMonthlyPayment(p);
  }
  if (entry.kind === 'investment') {
    const p = entry.payload as InvestmentPayload;
    if (p.contributionMode === 'surplus_pct' || p.contributionMode === 'excess_cash_pct') {
      return new Decimal(0);
    }
    const amt = D(p.amount || '0');
    return p.frequency === 'yearly' ? amt.div(12) : amt;
  }
  return new Decimal(0);
}

export function computeLedgerMonthlyStructure(entries: Entry[]): LedgerMonthlyStructure {
  let monthlyIncome = new Decimal(0);
  let monthlyRecurring = new Decimal(0);
  let monthlyDebt = new Decimal(0);
  let totalRemainingDebt = new Decimal(0);
  let monthlyInvest = new Decimal(0);
  let totalInitialHoldings = new Decimal(0);
  let oneoffCount = 0;
  let oneoffTotal = new Decimal(0);

  for (const e of entries) {
    if (!e.isActive) continue;
    if (e.kind === 'income') {
      monthlyIncome = monthlyIncome.plus(getEntryMonthlyNormalized(e));
    } else if (e.kind === 'recurring') {
      monthlyRecurring = monthlyRecurring.plus(getEntryMonthlyNormalized(e));
    } else if (e.kind === 'liability') {
      const p = e.payload as LiabilityPayload;
      const m = getEntryMonthlyNormalized(e);
      monthlyDebt = monthlyDebt.plus(m);
      if ((p.remainingPeriods ?? 0) > 0) {
        totalRemainingDebt = totalRemainingDebt.plus(m.mul(p.remainingPeriods ?? 0));
      }
    } else if (e.kind === 'financing') {
      const p = e.payload as FinancingPayload;
      const m = getEntryMonthlyNormalized(e);
      monthlyDebt = monthlyDebt.plus(m);
      if ((p.periods ?? 0) > 0) {
        totalRemainingDebt = totalRemainingDebt.plus(D(p.principal || '0'));
      }
    } else if (e.kind === 'investment') {
      const p = e.payload as InvestmentPayload;
      monthlyInvest = monthlyInvest.plus(getEntryMonthlyNormalized(e));
      totalInitialHoldings = totalInitialHoldings.plus(D(p.initialPrincipal || '0'));
    } else if (e.kind === 'oneoff') {
      const p = e.payload as OneoffPayload;
      oneoffCount += 1;
      const amt =
        p.milestones && p.milestones.length > 0
          ? p.milestones.reduce((s, ms) => s.plus(D(ms.amount || '0')), new Decimal(0))
          : D(p.amount || '0');
      oneoffTotal = oneoffTotal.plus(amt);
    }
  }

  const monthlyFixedAndDebt = monthlyRecurring.plus(monthlyDebt);
  // Estimate monthly dynamic surplus-percentage investments against steady monthly surplus
  const surplusPctEntries = entries.filter(
    (e) =>
      e.isActive &&
      e.kind === 'investment' &&
      (e.payload as InvestmentPayload).contributionMode === 'surplus_pct',
  );
  if (surplusPctEntries.length > 0) {
    const preDynamicSurplus = Decimal.max(
      new Decimal(0),
      monthlyIncome.minus(monthlyFixedAndDebt).minus(monthlyInvest),
    );
    const totalPct = surplusPctEntries.reduce(
      (s, e) => s.plus(Decimal.min(100, Decimal.max(0, D((e.payload as InvestmentPayload).surplusPct ?? '0')))),
      new Decimal(0),
    );
    const scale = totalPct.gt(100) ? new Decimal(100).div(totalPct) : new Decimal(1);
    for (const e of surplusPctEntries) {
      const p = e.payload as InvestmentPayload;
      const pct = Decimal.min(100, Decimal.max(0, D(p.surplusPct ?? '0'))).mul(scale);
      let est = preDynamicSurplus.mul(pct).div(100);
      if (p.monthlyCap && D(p.monthlyCap).gt(0) && est.gt(D(p.monthlyCap))) {
        est = D(p.monthlyCap);
      }
      if (p.monthlyMinThreshold && D(p.monthlyMinThreshold).gt(0) && est.lt(D(p.monthlyMinThreshold))) {
        est = new Decimal(0);
      }
      if (p.frequency === 'yearly') est = est.div(12);
      monthlyInvest = monthlyInvest.plus(est);
    }
  }

  const monthlyNetSurplus = monthlyIncome.minus(monthlyFixedAndDebt).minus(monthlyInvest);

  const denom = Decimal.max(monthlyIncome, monthlyFixedAndDebt.plus(monthlyInvest), new Decimal(1));
  const fixedDebtPct = Math.min(100, Math.round(monthlyFixedAndDebt.div(denom).mul(100).toNumber()));
  const investPct = Math.min(100 - fixedDebtPct, Math.round(monthlyInvest.div(denom).mul(100).toNumber()));
  const surplusPct = monthlyNetSurplus.gt(0) ? Math.max(0, 100 - fixedDebtPct - investPct) : 0;

  return {
    monthlyIncome,
    monthlyRecurring,
    monthlyDebt,
    monthlyFixedAndDebt,
    totalRemainingDebt,
    monthlyInvest,
    totalInitialHoldings,
    monthlyNetSurplus,
    oneoffCount,
    oneoffTotal,
    fixedDebtPct,
    investPct,
    surplusPct,
  };
}

export interface SemanticEntryGroup {
  key: LedgerSemanticGroupKey;
  title: string;
  subtitle: string;
  dotClass: string;
  accentTextClass: string;
  addKinds: Array<{ kind: Exclude<EntryKind, 'reserve'>; label: string }>;
  entries: Entry[];
}

export function buildSemanticLedgerGroups(filteredEntries: Entry[]): SemanticEntryGroup[] {
  const incomeList = filteredEntries.filter((e) => e.kind === 'income');

  const fixedDebtOrder: Record<string, number> = { recurring: 0, liability: 1, financing: 2 };
  const fixedDebtList = filteredEntries
    .filter((e) => e.kind === 'recurring' || e.kind === 'liability' || e.kind === 'financing')
    .sort((a, b) => (fixedDebtOrder[a.kind] ?? 9) - (fixedDebtOrder[b.kind] ?? 9));

  const oneoffList = filteredEntries
    .filter((e) => e.kind === 'oneoff')
    .sort((a, b) => {
      const da = (a.payload as OneoffPayload).date ?? '';
      const db = (b.payload as OneoffPayload).date ?? '';
      return da.localeCompare(db);
    });

  const invCatOrder: Record<string, number> = { general: 0, pension: 1, provident_fund: 2 };
  const wealthList = filteredEntries
    .filter((e) => e.kind === 'investment')
    .sort((a, b) => {
      const ca = resolveInvestmentCategory(a.name, a.payload as InvestmentPayload);
      const cb = resolveInvestmentCategory(b.name, b.payload as InvestmentPayload);
      return (invCatOrder[ca] ?? 9) - (invCatOrder[cb] ?? 9);
    });

  return [
    {
      key: 'income',
      title: '收入来源',
      subtitle: '工资 · 奖金 · 副业 · 公积金提取',
      dotClass: 'bg-teal-500',
      accentTextClass: 'text-teal-700 dark:text-teal-400',
      addKinds: [{ kind: 'income', label: '+ 添加收入' }],
      entries: incomeList,
    },
    {
      key: 'fixed_debt',
      title: '固定开支与负债',
      subtitle: '房租生活 · 分期还款 · 借贷周转',
      dotClass: 'bg-rose-500',
      accentTextClass: 'text-rose-600 dark:text-rose-400',
      addKinds: [
        { kind: 'recurring', label: '+ 固定开支' },
        { kind: 'liability', label: '+ 分期' },
        { kind: 'financing', label: '+ 周转' },
      ],
      entries: fixedDebtList,
    },
    {
      key: 'oneoff',
      title: '单笔大额计划',
      subtitle: '账单 · 保险 · 旅游 · 人情红包',
      dotClass: 'bg-amber-500',
      accentTextClass: 'text-amber-700 dark:text-amber-400',
      addKinds: [{ kind: 'oneoff', label: '+ 单笔计划' }],
      entries: oneoffList,
    },
    {
      key: 'wealth',
      title: '投资与长期储备',
      subtitle: '定投理财 · 养老保险 · 公积金储备',
      dotClass: 'bg-violet-500',
      accentTextClass: 'text-violet-700 dark:text-violet-400',
      addKinds: [{ kind: 'investment', label: '+ 定投 / 养老' }],
      entries: wealthList,
    },
  ];
}
