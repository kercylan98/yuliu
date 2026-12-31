import { D, Decimal, toExactStr, toMoney2 } from './decimal.js';
import {
  addDays,
  addMonths,
  applyPlanGroupFilter,
  calculateCashflow,
  computeInvestmentRates,
  diffDays,
  getEffectiveRecurringAmount,
  makeMonthDate,
  monthDiff,
} from './engine.js';
import type {
  CalculationResult,
  Entry,
  FinancingPayload,
  IncomePayload,
  InvestmentPayload,
  Ledger,
  LiabilityPayload,
  OneoffPayload,
  PrePeriod,
  RecurringPayload,
  ReservePayload,
  UnexpectedBufferConfig,
} from './types.js';

// ================= 1. Life Decision Sandbox (Parallel-Universe What-If) =================

export type LifeDecisionSpec =
  | {
      kind: 'big_purchase';
      title: string;
      purchaseMonth: string; // YYYY-MM
      totalPrice: string;
      downPayment: string; // if >= totalPrice => full cash
      loanPeriods: number; // 0 = full cash
      annualRatePct: string;
    }
  | {
      kind: 'career_break';
      title: string;
      startMonth: string; // YYYY-MM
      durationMonths: number;
      incomeRatioPct: number; // 0 = full quit, 70 = 30% pay cut
      cutLivingPct: number; // e.g. 20 = cut recurring non-rent living expenses by 20%
      /** Optional lump-sum severance / N+1 payout received in startMonth */
      severanceAmount?: string;
      /** Pause active DCA/investment contributions during the gap window (default true when incomeRatioPct === 0) */
      pauseInvestments?: boolean;
    }
  | {
      kind: 'lump_sum_pk';
      title: string;
      actionMonth: string; // YYYY-MM
      spareCash: string;
      investReturnPct: string; // Option B: invest spareCash at this APR
      debtRatePct: string; // Option A: reduce debt / save interest at this APR (or prepay existing liability)
    }
  | {
      kind: 'family_event';
      title: string;
      startMonth: string; // YYYY-MM
      initialCost: string;
      monthlyAddedCost: string;
      durationMonths: number;
    }
  | {
      kind: 'black_swan_shock';
      title: string;
      shockMonth: string; // YYYY-MM
      shockExpense: string;
      marketDropPct: string; // e.g. '-25'
    };

export interface DecisionOverlayPoint {
  periodIndex: number;
  monthKey: string;
  label: string;
  baseCash: string;
  decisionCash: string;
  baseNetWorth: string;
  decisionNetWorth: string;
  altNetWorth?: string; // used by lump_sum_pk to compare Option A vs Option B
}

export interface DecisionVerdict {
  spec: LifeDecisionSpec;
  headline: string;
  verdictTone: 'safe' | 'caution' | 'danger';
  minAvailBefore: string;
  minAvailAfter: string;
  minAvailDelta: string;
  finalNetWorthBefore: string;
  finalNetWorthAfter: string;
  finalNetWorthDelta: string;
  breachesZeroAfter: boolean;
  firstBreachDateAfter: string | null;
  goalMonthsDelta: number | null; // positive = delayed, negative = accelerated
  /** For lump_sum_pk: direct comparison summary between Option A (repay) & Option B (invest) */
  pkComparison?: {
    optionALabel: string;
    optionBLabel: string;
    optionAFinalNetWorth: string;
    optionBFinalNetWorth: string;
    optionAMinAvail: string;
    optionBMinAvail: string;
    winner: 'A' | 'B' | 'tie';
    winnerAdvantage: string;
  };
  overlaySeries: DecisionOverlayPoint[];
  /** Entries cloned & mutated with the decision applied (ready for 1-click "写入我的账本") */
  appliedEntries: Entry[];
  appliedLedger: Ledger;
}

function buildDecisionState(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  spec: LifeDecisionSpec,
  pkBranch: 'A' | 'B' = 'B',
): { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } {
  const ledger = structuredClone(baseLedger);
  const prePeriod = structuredClone(basePrePeriod);
  const entries = structuredClone(baseEntries);
  const now = new Date().toISOString();
  const firstMonthKey = prePeriod.endDate.slice(0, 7);
  const mkId = (tag: string) => `decision-${tag}-${Date.now().toString(36)}`;

  if (spec.kind === 'big_purchase') {
    const total = D(spec.totalPrice);
    const down = Decimal.min(total, Decimal.max(0, D(spec.downPayment)));
    const loanPrincipal = Decimal.max(0, total.minus(down));
    const purchaseDate = makeMonthDate(spec.purchaseMonth, ledger.paydayDay);

    if (down.gt(0)) {
      const oneoff: Entry = {
        id: mkId('down'),
        ledgerId: ledger.id,
        code: `dec_down_${Date.now().toString(36).slice(-4)}`,
        kind: 'oneoff',
        name: `${spec.title}（${loanPrincipal.gt(0) ? '首付' : '全款'}）`,
        source: '决策沙盘',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: '由人生决策沙盘推演生成',
        sortOrder: 900,
        payload: {
          subKind: 'other',
          amount: toExactStr(down),
          date: purchaseDate,
          canUseCreditCard: false,
          useCreditCard: false,
          refundable: false,
        } as OneoffPayload,
        createdAt: now,
        updatedAt: now,
      };
      entries.push(oneoff);
    }

    if (loanPrincipal.gt(0) && spec.loanPeriods > 0) {
      const r = D(spec.annualRatePct || '0').div(100).div(12);
      const n = spec.loanPeriods;
      const monthly = r.gt(0)
        ? loanPrincipal
            .mul(r)
            .mul(new Decimal(1).plus(r).pow(n))
            .div(new Decimal(1).plus(r).pow(n).minus(1))
        : loanPrincipal.div(n);
      const liab: Entry = {
        id: mkId('loan'),
        ledgerId: ledger.id,
        code: `dec_loan_${Date.now().toString(36).slice(-4)}`,
        kind: 'liability',
        name: `${spec.title}月供`,
        source: '决策沙盘',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: `贷款 ¥${toMoney2(loanPrincipal)}，${n}期，年化 ${spec.annualRatePct || 0}%`,
        sortOrder: 910,
        payload: {
          monthly: toExactStr(monthly),
          remainingPeriods: n,
          startMonth: addMonths(spec.purchaseMonth, 1),
          dayOfMonth: ledger.paydayDay,
        } as LiabilityPayload,
        createdAt: now,
        updatedAt: now,
      };
      entries.push(liab);
    }
  } else if (spec.kind === 'career_break') {
    const startIdx = Math.max(1, monthDiff(firstMonthKey, spec.startMonth) + 1);
    const endIdx = startIdx + Math.max(1, spec.durationMonths) - 1;
    const ratio = Math.max(0, Math.min(100, spec.incomeRatioPct)) / 100;
    const cutLiving = Math.max(0, Math.min(90, spec.cutLivingPct)) / 100;
    const pauseInv = spec.pauseInvestments ?? spec.incomeRatioPct === 0;
    const severance = D(spec.severanceAmount || '0');

    if (severance.gt(0)) {
      entries.push({
        id: mkId('sev'),
        ledgerId: ledger.id,
        code: `dec_sev_${Date.now().toString(36).slice(-4)}`,
        kind: 'income',
        name: '离职补偿 (N+1)',
        source: '决策沙盘',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: '离职补偿金',
        sortOrder: 890,
        payload: {
          subKind: 'windfall',
          amount: toExactStr(severance),
          frequency: 'once',
          date: makeMonthDate(spec.startMonth, ledger.paydayDay),
        } as IncomePayload,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const e of entries) {
      if (!e.isActive) continue;
      if (e.kind === 'income') {
        const p = e.payload as IncomePayload;
        if (p.frequency === 'monthly' || p.frequency === 'quarterly' || p.frequency === 'yearly') {
          const baseAmt = D(p.amount);
          const reducedAmt = baseAmt.mul(ratio);
          const existing = p.amountStages && p.amountStages.length > 0 ? [...p.amountStages] : [];
          if (existing.length === 0) {
            if (startIdx > 1) {
              existing.push({
                id: mkId('cb0'),
                fromMonth: 1,
                toMonth: startIdx - 1,
                mode: 'fixed',
                amount: toExactStr(baseAmt),
              });
            }
            existing.push({
              id: mkId('cb1'),
              fromMonth: startIdx,
              toMonth: endIdx,
              mode: 'fixed',
              amount: toExactStr(reducedAmt),
              label: spec.title,
            });
            existing.push({
              id: mkId('cb2'),
              fromMonth: endIdx + 1,
              toMonth: null,
              mode: 'fixed',
              amount: toExactStr(baseAmt),
              label: '恢复收入',
            });
            p.amountStages = existing;
            p.growthStages = undefined;
          } else {
            // Overlay reduced stage over [startIdx, endIdx]
            p.amountStages = [
              ...existing,
              {
                id: mkId('cb_ov'),
                fromMonth: startIdx,
                toMonth: endIdx,
                mode: 'fixed',
                amount: toExactStr(reducedAmt),
                label: spec.title,
              },
            ];
          }
        }
      } else if (e.kind === 'investment' && pauseInv) {
        const ip = e.payload as InvestmentPayload;
        const baseAmt = D(ip.amount || '0');
        const existing = ip.contributionStages && ip.contributionStages.length > 0 ? [...ip.contributionStages] : [];
        ip.contributionStages = [
          ...(existing.length > 0
            ? existing
            : [
                ...(startIdx > 1 && baseAmt.gt(0)
                  ? [{ id: mkId('iv0'), fromMonth: 1, toMonth: startIdx - 1, mode: 'fixed' as const, amount: toExactStr(baseAmt) }]
                  : []),
                ...(baseAmt.gt(0)
                  ? [{ id: mkId('iv2'), fromMonth: endIdx + 1, toMonth: null, mode: 'fixed' as const, amount: toExactStr(baseAmt) }]
                  : []),
              ]),
          {
            id: mkId('iv1'),
            fromMonth: startIdx,
            toMonth: endIdx,
            mode: 'fixed',
            amount: '0',
            label: '空窗期暂停定投',
          },
        ];
      } else if (e.kind === 'recurring' && cutLiving > 0) {
        const p = e.payload as RecurringPayload;
        if (p.subKind !== 'rent') {
          const baseAmt = D(p.amount);
          const leanAmt = baseAmt.mul(1 - cutLiving);
          const existing = p.amountStages && p.amountStages.length > 0 ? [...p.amountStages] : [];
          p.amountStages = [
            ...(existing.length > 0
              ? existing
              : [
                  ...(startIdx > 1
                    ? [{ id: mkId('rl0'), fromMonth: 1, toMonth: startIdx - 1, mode: 'fixed' as const, amount: toExactStr(baseAmt) }]
                    : []),
                  { id: mkId('rl2'), fromMonth: endIdx + 1, toMonth: null, mode: 'fixed' as const, amount: toExactStr(baseAmt) },
                ]),
            {
              id: mkId('rl1'),
              fromMonth: startIdx,
              toMonth: endIdx,
              mode: 'fixed',
              amount: toExactStr(leanAmt),
              label: '过渡精简开支',
            },
          ];
        }
      }
    }
  } else if (spec.kind === 'lump_sum_pk') {
    const spare = D(spec.spareCash);
    if (spare.gt(0)) {
      if (pkBranch === 'A') {
        // Option A: Prepay largest active liability/financing (or simulate interest saved via risk-free debt payoff equivalent)
        const targetLiab = entries
          .filter((e) => e.isActive && e.kind === 'liability' && (e.payload as LiabilityPayload).remainingPeriods)
          .sort(
            (a, b) =>
              D((b.payload as LiabilityPayload).monthly).mul((b.payload as LiabilityPayload).remainingPeriods ?? 0).toNumber() -
              D((a.payload as LiabilityPayload).monthly).mul((a.payload as LiabilityPayload).remainingPeriods ?? 0).toNumber(),
          )[0];

        if (targetLiab) {
          const lp = targetLiab.payload as LiabilityPayload;
          lp.prepayments = [
            ...(lp.prepayments ?? []),
            {
              id: mkId('pkprep'),
              month: spec.actionMonth,
              amount: toExactStr(spare),
              mode: 'shorten_term',
              label: '闲钱提前还贷',
            },
          ];
        } else {
          // No active liability in ledger: model Option A as locking spare cash at debtRatePct guaranteed savings
          entries.push({
            id: mkId('pka'),
            ledgerId: ledger.id,
            code: `dec_pka_${Date.now().toString(36).slice(-4)}`,
            kind: 'investment',
            name: '提前还贷等效减息',
            source: '决策沙盘',
            isActive: true,
            confirmedStatus: 'assumed',
            probability: 100,
            altAmount: null,
            effectiveDate: null,
            endDate: null,
            notes: `按年化 ${spec.debtRatePct}% 减息等效测算`,
            sortOrder: 920,
            payload: {
              amount: '0',
              frequency: 'monthly',
              dayOfMonth: ledger.paydayDay,
              startMonth: spec.actionMonth,
              endMonth: null,
              initialPrincipal: '0',
              returnRate: spec.debtRatePct || '3.5',
              returnRatePeriod: 'annual',
              oneoffEvents: [
                { id: mkId('pk_top_a'), month: spec.actionMonth, kind: 'topup', amount: toExactStr(spare), label: '还贷本金' },
              ],
            } as InvestmentPayload,
            createdAt: now,
            updatedAt: now,
          });
        }
      } else {
        // Option B: Invest spare cash into a compounding investment vehicle at investReturnPct
        entries.push({
          id: mkId('pkb'),
          ledgerId: ledger.id,
          code: `dec_pkb_${Date.now().toString(36).slice(-4)}`,
          kind: 'investment',
          name: '闲钱单笔投入理财',
          source: '决策沙盘',
          isActive: true,
          confirmedStatus: 'assumed',
          probability: 100,
          altAmount: null,
          effectiveDate: null,
          endDate: null,
          notes: `由决策沙盘投入 ¥${toMoney2(spare)}，预期年化 ${spec.investReturnPct}%`,
          sortOrder: 925,
          payload: {
            amount: '0',
            frequency: 'monthly',
            dayOfMonth: ledger.paydayDay,
            startMonth: spec.actionMonth,
            endMonth: null,
            initialPrincipal: '0',
            returnRate: spec.investReturnPct || '7',
            returnRatePeriod: 'annual',
            oneoffEvents: [
              { id: mkId('pk_top_b'), month: spec.actionMonth, kind: 'topup', amount: toExactStr(spare), label: '闲钱投入' },
            ],
          } as InvestmentPayload,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  } else if (spec.kind === 'family_event') {
    const initCost = D(spec.initialCost);
    const monthlyAdd = D(spec.monthlyAddedCost);
    if (initCost.gt(0)) {
      entries.push({
        id: mkId('fam_init'),
        ledgerId: ledger.id,
        code: `dec_fami_${Date.now().toString(36).slice(-4)}`,
        kind: 'oneoff',
        name: `${spec.title}（初期支出）`,
        source: '决策沙盘',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: '由人生决策沙盘生成',
        sortOrder: 930,
        payload: {
          subKind: 'other',
          amount: toExactStr(initCost),
          date: makeMonthDate(spec.startMonth, ledger.paydayDay),
          canUseCreditCard: false,
          useCreditCard: false,
          refundable: false,
        } as OneoffPayload,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (monthlyAdd.gt(0) && spec.durationMonths > 0) {
      const endM = addMonths(spec.startMonth, spec.durationMonths - 1);
      entries.push({
        id: mkId('fam_rec'),
        ledgerId: ledger.id,
        code: `dec_famr_${Date.now().toString(36).slice(-4)}`,
        kind: 'recurring',
        name: `${spec.title}（月度新增开支）`,
        source: '决策沙盘',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: `持续 ${spec.durationMonths} 个月`,
        sortOrder: 935,
        payload: {
          subKind: 'other',
          amount: toExactStr(monthlyAdd),
          frequency: 'monthly',
          dayOfMonth: ledger.paydayDay,
          startMonth: spec.startMonth,
          endMonth: endM,
        } as RecurringPayload,
        createdAt: now,
        updatedAt: now,
      });
    }
  } else if (spec.kind === 'black_swan_shock') {
    const shockAmt = D(spec.shockExpense);
    if (shockAmt.gt(0)) {
      entries.push({
        id: mkId('shock_exp'),
        ledgerId: ledger.id,
        code: `dec_shk_${Date.now().toString(36).slice(-4)}`,
        kind: 'oneoff',
        name: `${spec.title}（突发支出）`,
        source: '决策沙盘',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: '黑天鹅突发支出压测',
        sortOrder: 940,
        payload: {
          subKind: 'other',
          amount: toExactStr(shockAmt),
          date: makeMonthDate(spec.shockMonth, ledger.paydayDay),
          canUseCreditCard: false,
          useCreditCard: false,
          refundable: false,
        } as OneoffPayload,
        createdAt: now,
        updatedAt: now,
      });
    }
    const dropPct = D(spec.marketDropPct || '0');
    if (!dropPct.isZero()) {
      for (const e of entries) {
        if (e.isActive && e.kind === 'investment') {
          const ip = e.payload as InvestmentPayload;
          ip.oneoffEvents = [
            ...(ip.oneoffEvents ?? []),
            {
              id: mkId('shk_mkt'),
              month: spec.shockMonth,
              kind: 'shock',
              shockPct: toExactStr(dropPct),
              label: '市场冲击',
            },
          ];
        }
      }
    }
  }

  return { ledger, prePeriod, entries };
}

export function evaluateDecisionSandbox(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  spec: LifeDecisionSpec,
  baseCalcInput?: CalculationResult,
): DecisionVerdict {
  const baseCalc = baseCalcInput ?? calculateCashflow(baseLedger, basePrePeriod, baseEntries);

  if (spec.kind === 'lump_sum_pk') {
    const stateA = buildDecisionState(baseLedger, basePrePeriod, baseEntries, spec, 'A');
    const stateB = buildDecisionState(baseLedger, basePrePeriod, baseEntries, spec, 'B');
    const calcA = calculateCashflow(stateA.ledger, stateA.prePeriod, stateA.entries);
    const calcB = calculateCashflow(stateB.ledger, stateB.prePeriod, stateB.entries);

    const nwA = D(calcA.summary.finalNetWorth ?? calcA.summary.finalBalance);
    const nwB = D(calcB.summary.finalNetWorth ?? calcB.summary.finalBalance);
    const adv = nwB.minus(nwA);
    const winner: 'A' | 'B' | 'tie' = adv.gt(1) ? 'B' : adv.lt(-1) ? 'A' : 'tie';
    const chosenState = winner === 'A' ? stateA : stateB;
    const chosenCalc = winner === 'A' ? calcA : calcB;

    const minBefore = D(baseCalc.summary.globalMinAvailableBuffer);
    const minAfter = D(chosenCalc.summary.globalMinAvailableBuffer);
    const nwBefore = D(baseCalc.summary.finalNetWorth ?? baseCalc.summary.finalBalance);
    const nwAfter = D(chosenCalc.summary.finalNetWorth ?? chosenCalc.summary.finalBalance);
    const breachesZero = chosenCalc.summary.firstNegativeDate !== null;

    const overlaySeries: DecisionOverlayPoint[] = baseCalc.monthlyViews.map((mv, idx) => {
      const mA = calcA.monthlyViews[idx] ?? mv;
      const mB = calcB.monthlyViews[idx] ?? mv;
      return {
        periodIndex: mv.periodIndex,
        monthKey: mv.monthKey,
        label: mv.label,
        baseCash: mv.closingBalance,
        decisionCash: mB.closingBalance,
        baseNetWorth: mv.endingNetWorth ?? mv.closingBalance,
        decisionNetWorth: mB.endingNetWorth ?? mB.closingBalance,
        altNetWorth: mA.endingNetWorth ?? mA.closingBalance,
      };
    });

    const headline =
      winner === 'B'
        ? `投资方案胜出：期末净资产多出 ¥${toMoney2(adv)}`
        : winner === 'A'
          ? `提前还贷胜出：期末净资产多出 ¥${toMoney2(adv.abs())}`
          : '两套方案期末净资产基本持平';

    return {
      spec,
      headline,
      verdictTone: breachesZero ? 'danger' : minAfter.lt(0) ? 'caution' : 'safe',
      minAvailBefore: toExactStr(minBefore),
      minAvailAfter: toExactStr(minAfter),
      minAvailDelta: toExactStr(minAfter.minus(minBefore)),
      finalNetWorthBefore: toExactStr(nwBefore),
      finalNetWorthAfter: toExactStr(nwAfter),
      finalNetWorthDelta: toExactStr(nwAfter.minus(nwBefore)),
      breachesZeroAfter: breachesZero,
      firstBreachDateAfter: chosenCalc.summary.firstNegativeDate,
      goalMonthsDelta: null,
      pkComparison: {
        optionALabel: '方案 A：提前还贷',
        optionBLabel: `方案 B：投入复利 (${spec.investReturnPct}%)`,
        optionAFinalNetWorth: toExactStr(nwA),
        optionBFinalNetWorth: toExactStr(nwB),
        optionAMinAvail: calcA.summary.globalMinAvailableBuffer,
        optionBMinAvail: calcB.summary.globalMinAvailableBuffer,
        winner,
        winnerAdvantage: toExactStr(adv.abs()),
      },
      overlaySeries,
      appliedEntries: chosenState.entries,
      appliedLedger: chosenState.ledger,
    };
  }

  const decState = buildDecisionState(baseLedger, basePrePeriod, baseEntries, spec);
  const decCalc = calculateCashflow(decState.ledger, decState.prePeriod, decState.entries);

  const minBefore = D(baseCalc.summary.globalMinAvailableBuffer);
  const minAfter = D(decCalc.summary.globalMinAvailableBuffer);
  const nwBefore = D(baseCalc.summary.finalNetWorth ?? baseCalc.summary.finalBalance);
  const nwAfter = D(decCalc.summary.finalNetWorth ?? decCalc.summary.finalBalance);
  const breachesZero = decCalc.summary.firstNegativeDate !== null;

  const baseGoal = baseCalc.summary.investmentSummary?.overallTargetReachedPeriod ?? null;
  const decGoal = decCalc.summary.investmentSummary?.overallTargetReachedPeriod ?? null;
  const goalMonthsDelta =
    baseGoal !== null && decGoal !== null ? decGoal - baseGoal : null;

  const verdictTone: DecisionVerdict['verdictTone'] = breachesZero
    ? 'danger'
    : minAfter.lt(0)
      ? 'caution'
      : 'safe';

  const headline = breachesZero
    ? `资金链预警：将在 ${decCalc.summary.firstNegativeDate} 首次穿底为负`
    : minAfter.lt(0)
      ? `底线承压：最低将跌破应急备用金 ¥${toMoney2(minAfter.abs())}`
      : '全周期现金流安全，始终守住应急备用金底线';

  const overlaySeries: DecisionOverlayPoint[] = baseCalc.monthlyViews.map((mv, idx) => {
    const dv = decCalc.monthlyViews[idx] ?? mv;
    return {
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      label: mv.label,
      baseCash: mv.closingBalance,
      decisionCash: dv.closingBalance,
      baseNetWorth: mv.endingNetWorth ?? mv.closingBalance,
      decisionNetWorth: dv.endingNetWorth ?? dv.closingBalance,
    };
  });

  return {
    spec,
    headline,
    verdictTone,
    minAvailBefore: toExactStr(minBefore),
    minAvailAfter: toExactStr(minAfter),
    minAvailDelta: toExactStr(minAfter.minus(minBefore)),
    finalNetWorthBefore: toExactStr(nwBefore),
    finalNetWorthAfter: toExactStr(nwAfter),
    finalNetWorthDelta: toExactStr(nwAfter.minus(nwBefore)),
    breachesZeroAfter: breachesZero,
    firstBreachDateAfter: decCalc.summary.firstNegativeDate,
    goalMonthsDelta,
    overlaySeries,
    appliedEntries: decState.entries,
    appliedLedger: decState.ledger,
  };
}

// ================= 2. Monte Carlo Volatility Engine & Black-Swan Stress Checkup =================

export interface MonteCarloPoint {
  periodIndex: number;
  monthKey: string;
  label: string;
  p10NetWorth: number;
  p25NetWorth: number;
  p50NetWorth: number;
  p75NetWorth: number;
  p90NetWorth: number;
  bandOuter: [number, number]; // [p10, p90]
  bandInner: [number, number]; // [p25, p75]
  p10Cash: number;
  p50Cash: number;
  p90Cash: number;
  cashBandOuter: [number, number];
}

export interface EmergencyShockTier {
  amount: string;
  label: string;
  survives: boolean; // never < 0
  aboveReserve: boolean; // minAvail >= 0
  minBalanceAfter: string;
}

export interface StressCheckupReport {
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  score: number; // 0..100
  gradeSummary: string;
  runwayDaysNormal: number;
  runwayDaysLean: number;
  runwayCapped: boolean;
  emergencyShocks: EmergencyShockTier[];
  weakestMonths: Array<{
    periodIndex: number;
    monthKey: string;
    date: string;
    balance: string;
    availableBuffer: string;
  }>;
  monteCarlo: {
    hasInvestments: boolean;
    hasCashFluctuation?: boolean;
    simulations: number;
    annualVolatilityPct: number;
    goalAmount: string | null;
    goalSuccessRatePct: number | null;
    p10FinalNetWorth: string;
    p50FinalNetWorth: string;
    p90FinalNetWorth: string;
    series: MonteCarloPoint[];
  };
}

/** Fast deterministic PRNG (Mulberry32) so Monte Carlo bands are 100% reproducible */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMullerNormal(rand: () => number): number {
  const u1 = Math.max(1e-9, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.max(0, Math.min(sorted.length - 1, (sorted.length - 1) * p));
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function computeRunwayDays(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  pauseDca: boolean,
): { days: number; capped: boolean } {
  const targetHorizon = Math.max(ledger.horizonMonths, 36);
  const testEntries = entries.map((e) => {
    if (e.kind === 'income' || e.kind === 'financing') {
      return e.isActive ? { ...e, isActive: false } : e;
    }
    if (pauseDca && e.kind === 'investment') {
      return e.isActive ? { ...e, isActive: false } : e;
    }
    return e;
  });

  // Fast two-stage probe: zero-income runway almost always breaches within 36 months;
  // probing 36m first is 100% bit-exact whenever firstNegativeDate occurs in months 1..36!
  const firstHorizon = targetHorizon > 36 ? 36 : targetHorizon;
  const probeLedger: Ledger = {
    ...ledger,
    horizonMonths: firstHorizon,
    cashAdvanceConfig: { ...ledger.cashAdvanceConfig, enabled: false },
  };
  let calc = calculateCashflow(probeLedger, prePeriod, testEntries);
  if (!calc.summary.firstNegativeDate && targetHorizon > firstHorizon) {
    calc = calculateCashflow(
      { ...probeLedger, horizonMonths: targetHorizon },
      prePeriod,
      testEntries,
    );
  }
  if (!calc.summary.firstNegativeDate) {
    const endDate = calc.monthlyViews[calc.monthlyViews.length - 1]?.endDate ?? ledger.startDate;
    return { days: Math.max(1, diffDays(ledger.startDate, endDate)), capped: true };
  }
  return {
    days: Math.max(0, diffDays(ledger.startDate, calc.summary.firstNegativeDate)),
    capped: false,
  };
}

export function runMonteCarloAndStressTest(
  baseLedger: Ledger,
  basePrePeriod: PrePeriod,
  baseEntries: Entry[],
  options?: {
    simulations?: number;
    annualVolatilityPct?: number;
    baseCalc?: CalculationResult;
    /** Skip runway + emergency shock simulations when caller only consumes monteCarlo.series */
    skipStressChecks?: boolean;
  },
): StressCheckupReport {
  const simulations = Math.max(100, Math.min(1000, options?.simulations ?? 500));
  const annualVolatilityPct = Math.max(2, Math.min(45, options?.annualVolatilityPct ?? 18));
  const baseCalc = options?.baseCalc ?? calculateCashflow(baseLedger, basePrePeriod, baseEntries);
  const skipStressChecks = Boolean(options?.skipStressChecks);

  // 1. Exact Unemployment Survival Runway (Normal vs Lean/Pause DCA)
  let runwayNormal: { days: number; capped: boolean };
  let runwayLean: { days: number; capped: boolean };
  if (skipStressChecks) {
    runwayNormal = { days: 0, capped: false };
    runwayLean = { days: 0, capped: false };
  } else {
    runwayNormal = computeRunwayDays(baseLedger, basePrePeriod, baseEntries, false);
    const hasActiveInv = baseEntries.some((e) => e.isActive && e.kind === 'investment');
    runwayLean = hasActiveInv
      ? computeRunwayDays(baseLedger, basePrePeriod, baseEntries, true)
      : runwayNormal;
  }

  // 2. Sudden Emergency Expense Stress Tiers (¥10k / ¥30k / ¥50k / ¥100k in Month 1)
  const firstMonth = basePrePeriod.endDate.slice(0, 7);
  const shockDate = makeMonthDate(firstMonth, Math.min(28, baseLedger.paydayDay + 3));
  const tiers = [
    { amount: '10000', label: '突发 ¥1 万' },
    { amount: '30000', label: '突发 ¥3 万' },
    { amount: '50000', label: '突发 ¥5 万' },
    { amount: '100000', label: '突发 ¥10 万' },
  ];
  let emergencyShocks: EmergencyShockTier[];
  if (skipStressChecks) {
    emergencyShocks = [];
  } else {
    const effActiveEntries = applyPlanGroupFilter(baseLedger, baseEntries).filter((e) => e.isActive);
    const hasCashFeedback =
      Boolean(baseLedger.cashAdvanceConfig?.enabled) ||
      Boolean(baseLedger.rollingAnchor) ||
      effActiveEntries.some((e) => {
        if (e.kind !== 'investment') return false;
        const ip = e.payload as InvestmentPayload;
        return (
          Boolean(ip.pauseWhenBelowReserve) ||
          ip.contributionMode === 'surplus_pct' ||
          ip.contributionMode === 'excess_cash_pct'
        );
      });
    const hasSameDayEvent = baseCalc.events.some((ev) => ev.date === shockDate);
    const canUseExactLinearShift =
      !hasCashFeedback && !hasSameDayEvent && shockDate >= basePrePeriod.endDate;

    if (canUseExactLinearShift) {
      const reserveAmt = D(baseCalc.summary.reserveAmount ?? '0');
      const reserveCheckFrom: string | null =
        effActiveEntries
          .filter((e) => e.kind === 'reserve')
          .map((e) => (e.payload as ReservePayload).checkFrom)
          .filter(Boolean)
          .sort()[0] ?? null;

      let balBeforeShock = D(baseLedger.startingCash);
      let preMinAll = new Decimal(Infinity);
      let preMinChecked = new Decimal(Infinity);
      let postMinAll = new Decimal(Infinity);
      let postMinChecked = new Decimal(Infinity);

      for (const ev of baseCalc.events) {
        const bal = D(ev.balanceAfter);
        const checked = !reserveCheckFrom || ev.date >= reserveCheckFrom;
        if (ev.date < shockDate) {
          balBeforeShock = bal;
          if (bal.lt(preMinAll)) preMinAll = bal;
          if (checked && bal.lt(preMinChecked)) preMinChecked = bal;
        } else {
          if (bal.lt(postMinAll)) postMinAll = bal;
          if (checked && bal.lt(postMinChecked)) postMinChecked = bal;
        }
      }
      const shockIsChecked = !reserveCheckFrom || shockDate >= reserveCheckFrom;
      const startCash = D(baseLedger.startingCash);

      emergencyShocks = tiers.map((t) => {
        const shockAmt = D(t.amount);
        const balAtShock = balBeforeShock.minus(shockAmt);
        let absMin = Decimal.min(startCash, balAtShock);
        if (preMinAll.isFinite() && preMinAll.lt(absMin)) absMin = preMinAll;
        if (postMinAll.isFinite()) {
          const postShifted = postMinAll.minus(shockAmt);
          if (postShifted.lt(absMin)) absMin = postShifted;
        }
        let globalMin = new Decimal(Infinity);
        if (preMinChecked.isFinite() && preMinChecked.lt(globalMin)) globalMin = preMinChecked;
        if (shockIsChecked && balAtShock.lt(globalMin)) globalMin = balAtShock;
        if (postMinChecked.isFinite()) {
          const postShiftedChecked = postMinChecked.minus(shockAmt);
          if (postShiftedChecked.lt(globalMin)) globalMin = postShiftedChecked;
        }
        if (!globalMin.isFinite()) globalMin = absMin;

        const hasNegPre = preMinAll.isFinite() && preMinAll.lt(0);
        const hasNegShock = balAtShock.lt(0);
        const hasNegPost = postMinAll.isFinite() && postMinAll.minus(shockAmt).lt(0);
        return {
          amount: t.amount,
          label: t.label,
          survives: !(hasNegPre || hasNegShock || hasNegPost),
          aboveReserve: globalMin.minus(reserveAmt).gte(0),
          minBalanceAfter: toExactStr(globalMin),
        };
      });
    } else {
      emergencyShocks = tiers.map((t) => {
        const shockEntry: Entry = {
          id: `stress-shock-${t.amount}`,
          ledgerId: baseLedger.id,
          code: `stress_${t.amount}`,
          kind: 'oneoff',
          name: t.label,
          source: '压力测试',
          isActive: true,
          confirmedStatus: 'assumed',
          probability: 100,
          altAmount: null,
          effectiveDate: null,
          endDate: null,
          notes: '',
          sortOrder: 999,
          payload: {
            subKind: 'other',
            amount: t.amount,
            date: shockDate,
            canUseCreditCard: false,
            useCreditCard: false,
            refundable: false,
          } as OneoffPayload,
          createdAt: baseLedger.createdAt,
          updatedAt: baseLedger.updatedAt,
        };
        const res = calculateCashflow(baseLedger, basePrePeriod, [...baseEntries, shockEntry]);
        return {
          amount: t.amount,
          label: t.label,
          survives: res.summary.firstNegativeDate === null,
          aboveReserve: D(res.summary.globalMinAvailableBuffer).gte(0),
          minBalanceAfter: res.summary.globalMinBalance,
        };
      });
    }
  }

  // 3. Top 3 Weakest Months
  const weakestMonths = [...baseCalc.monthlyViews]
    .sort((a, b) => D(a.minIntradayBalance).comparedTo(D(b.minIntradayBalance)))
    .slice(0, 3)
    .map((mv) => ({
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      date: mv.minIntradayDate,
      balance: mv.minIntradayBalance,
      availableBuffer: mv.availableBuffer,
    }));

  // 4. Monte Carlo 500-path Real-Volatility Simulation (Log-normal monthly returns on investment portfolio)
  const invSummary = baseCalc.summary.investmentSummary;
  const hasInvestments = Boolean(invSummary?.hasInvestments);
  const periods = baseCalc.monthlyViews.length; // includes period 0
  const goalAmountStr = invSummary?.overallTargetAmount ?? null;
  const goalNum = goalAmountStr ? D(goalAmountStr).toNumber() : null;

  // Extract deterministic monthly net flows into investments + deterministic non-investment net worth
  const baseCashArr = baseCalc.monthlyViews.map((mv) => D(mv.closingBalance).toNumber());
  const baseDebtArr = baseCalc.monthlyViews.map((mv) => D(mv.endingFinancingDebt).toNumber());
  const baseInvArr = baseCalc.monthlyViews.map((mv) => D(mv.endingInvestmentBalance ?? '0').toNumber());

  // Compute monthly net investment contribution/withdrawal and base expected monthly return rate
  const invEntries = baseEntries.filter((e) => e.isActive && e.kind === 'investment');
  const avgExpectedAnnual =
    invEntries.length > 0
      ? invEntries.reduce((sum, e) => {
          const p = e.payload as InvestmentPayload;
          const r = computeInvestmentRates(p.returnRate, p.returnRatePeriod ?? 'annual');
          return sum + Number(r.effectiveAnnualRatePct);
        }, 0) / invEntries.length
      : 7;
  const muAnnual = avgExpectedAnnual / 100;
  const sigmaAnnual = annualVolatilityPct / 100;
  const dt = 1 / 12;
  const drift = (muAnnual - 0.5 * sigmaAnnual * sigmaAnnual) * dt;
  const volStep = sigmaAnnual * Math.sqrt(dt);

  // Infer exact period-by-period investment net inflow/outflow from base events!
  const invNetFlowByPeriod = new Array<number>(periods).fill(0);
  for (const ev of baseCalc.events) {
    if (ev.tags.includes('investment') && (ev.tags.includes('dca') || ev.tags.includes('investment_topup'))) {
      invNetFlowByPeriod[ev.periodIndex] += D(ev.amount).toNumber();
    } else if (ev.tags.includes('investment_withdrawal') || ev.tags.includes('investment_redeem')) {
      invNetFlowByPeriod[ev.periodIndex] -= D(ev.amount).toNumber();
    }
  }

  // Compute per-month cashflow fluctuation bounds from active income & recurring entries!
  let monthlyCashHalfRange = 0;
  for (const e of baseEntries) {
    if (!e.isActive) continue;
    if (e.kind === 'income') {
      const p = e.payload as IncomePayload;
      if (p.frequency === 'once') continue;
      const baseAmt = D(p.amount || '0').toNumber();
      if (baseAmt <= 0) continue;
      const freqFactor = p.frequency === 'yearly' ? 1 / 12 : p.frequency === 'quarterly' ? 1 / 3 : 1;
      const pct = Number(p.fluctuationPct || '0');
      const hasMinMax =
        (p.fluctuationMin !== null && p.fluctuationMin !== undefined && p.fluctuationMin !== '') ||
        (p.fluctuationMax !== null && p.fluctuationMax !== undefined && p.fluctuationMax !== '');
      if (hasMinMax) {
        const lo = p.fluctuationMin ? Number(p.fluctuationMin) : baseAmt;
        const hi = p.fluctuationMax ? Number(p.fluctuationMax) : baseAmt;
        const half = Math.abs(hi - lo) / 2;
        monthlyCashHalfRange += half * freqFactor;
      } else if (pct > 0) {
        monthlyCashHalfRange += baseAmt * (Math.min(80, pct) / 100) * freqFactor;
      }
    } else if (e.kind === 'recurring') {
      const p = e.payload as RecurringPayload;
      const baseAmt = getEffectiveRecurringAmount(p).toNumber();
      if (baseAmt <= 0) continue;
      const freqFactor = p.frequency === 'yearly' ? 1 / 12 : p.frequency === 'quarterly' ? 1 / 3 : 1;
      const pct = Number(p.fluctuationPct || '0');
      const hasMinMax =
        (p.fluctuationMin !== null && p.fluctuationMin !== undefined && p.fluctuationMin !== '') ||
        (p.fluctuationMax !== null && p.fluctuationMax !== undefined && p.fluctuationMax !== '');
      if (hasMinMax) {
        const lo = p.fluctuationMin ? Number(p.fluctuationMin) : baseAmt;
        const hi = p.fluctuationMax ? Number(p.fluctuationMax) : baseAmt;
        const half = Math.abs(hi - lo) / 2;
        monthlyCashHalfRange += half * freqFactor;
      } else if (pct > 0) {
        monthlyCashHalfRange += baseAmt * (Math.min(80, pct) / 100) * freqFactor;
      }
    }
  }
  const hasCashFluctuation = monthlyCashHalfRange > 1;
  // Treat user's ±fluctuation range as ~90% monthly envelope (sigma ≈ halfRange / 1.645)
  const monthlyCashSigma = monthlyCashHalfRange / 1.645;

  const initInvBalance = baseInvArr[0] ?? 0;
  // Store net worth & cash matrices [period][simIdx]
  const nwByPeriod: number[][] = Array.from({ length: periods }, () => new Array<number>(simulations));
  const cashByPeriod: number[][] = Array.from({ length: periods }, () => new Array<number>(simulations));
  let goalHits = 0;

  if (hasInvestments || hasCashFluctuation) {
    const rand = mulberry32(20261225);
    for (let s = 0; s < simulations; s++) {
      let port = initInvBalance;
      let cumCashDelta = 0;
      let hitGoal = goalNum !== null && port >= goalNum;
      cashByPeriod[0][s] = baseCashArr[0];
      nwByPeriod[0][s] = baseCashArr[0] + port - baseDebtArr[0];
      for (let m = 1; m < periods; m++) {
        if (hasInvestments) {
          const z = boxMullerNormal(rand);
          const growth = Math.exp(drift + volStep * z);
          port = Math.max(0, port * growth + invNetFlowByPeriod[m]);
          if (goalNum !== null && port >= goalNum) hitGoal = true;
        }
        if (hasCashFluctuation) {
          const zc = boxMullerNormal(rand);
          const stepDelta = Math.max(
            -monthlyCashHalfRange * 1.15,
            Math.min(monthlyCashHalfRange * 1.15, monthlyCashSigma * zc),
          );
          cumCashDelta += stepDelta;
        }
        const simCash = baseCashArr[m] + cumCashDelta;
        cashByPeriod[m][s] = simCash;
        nwByPeriod[m][s] = simCash + port - baseDebtArr[m];
      }
      if (hitGoal) goalHits += 1;
    }
  } else {
    for (let m = 0; m < periods; m++) {
      const nw = baseCashArr[m] - baseDebtArr[m];
      cashByPeriod[m].fill(baseCashArr[m]);
      nwByPeriod[m].fill(nw);
    }
  }

  const mcSeries: MonteCarloPoint[] = baseCalc.monthlyViews.map((mv, m) => {
    const arr = [...nwByPeriod[m]].sort((a, b) => a - b);
    const cArr = [...cashByPeriod[m]].sort((a, b) => a - b);
    const p10 = Math.round(percentile(arr, 0.1) * 100) / 100;
    const p25 = Math.round(percentile(arr, 0.25) * 100) / 100;
    const p50 = Math.round(percentile(arr, 0.5) * 100) / 100;
    const p75 = Math.round(percentile(arr, 0.75) * 100) / 100;
    const p90 = Math.round(percentile(arr, 0.9) * 100) / 100;
    const cp10 = Math.round(percentile(cArr, 0.1) * 100) / 100;
    const cp50 = Math.round(percentile(cArr, 0.5) * 100) / 100;
    const cp90 = Math.round(percentile(cArr, 0.9) * 100) / 100;
    return {
      periodIndex: mv.periodIndex,
      monthKey: mv.monthKey,
      label: mv.label,
      p10NetWorth: p10,
      p25NetWorth: p25,
      p50NetWorth: p50,
      p75NetWorth: p75,
      p90NetWorth: p90,
      bandOuter: [p10, p90],
      bandInner: [p25, p75],
      p10Cash: cp10,
      p50Cash: cp50,
      p90Cash: cp90,
      cashBandOuter: [cp10, cp90],
    };
  });

  const lastMc = mcSeries[mcSeries.length - 1];
  const goalSuccessRatePct =
    hasInvestments && goalNum !== null
      ? Math.round((goalHits / simulations) * 1000) / 10
      : null;

  // 5. Transparent Composite Resilience Score (0..100) -> Grade S / A / B / C / D
  let score = 0;
  // Solvency (30 pts)
  if (baseCalc.summary.firstNegativeDate === null) score += 30;
  // Reserve margin (20 pts)
  if (D(baseCalc.summary.globalMinAvailableBuffer).gte(0)) score += 20;
  else if (D(baseCalc.summary.globalMinBalance).gte(0)) score += 8;
  // Survival Runway (25 pts: 180+ days full marks)
  score += Math.min(25, Math.round((runwayLean.days / 180) * 25));
  // Emergency Shock Survival (15 pts)
  const survivedShocks = emergencyShocks.filter((s) => s.survives).length;
  if (emergencyShocks.length > 0) {
    score += Math.round((survivedShocks / emergencyShocks.length) * 15);
  }
  // Wealth Trajectory / Growth (10 pts)
  const finalNW = D(baseCalc.summary.finalNetWorth ?? baseCalc.summary.finalBalance);
  if (finalNW.gt(D(baseLedger.startingCash))) score += 10;
  else if (finalNW.gte(0)) score += 5;

  score = Math.max(0, Math.min(100, score));
  const grade: StressCheckupReport['grade'] =
    score >= 90 ? 'S' : score >= 78 ? 'A' : score >= 62 ? 'B' : score >= 45 ? 'C' : 'D';

  const gradeSummary =
    grade === 'S'
      ? '抗风险极强 · 现金流底线稳固，具备充分的突发事件缓冲垫'
      : grade === 'A'
        ? '结构稳健 · 全程不穿底且具备较好的应急生存跑道'
        : grade === 'B'
          ? '总体可控 · 常规路径达标，但面对大额突发支出存在一定承压点'
          : grade === 'C'
            ? '局部紧绷 · 存在低于应急备用金的脆弱窗口，建议重点关注薄弱月份'
            : '高危预警 · 现有轨迹存在现金穿底或极短生存跑道风险';

  return {
    grade,
    score,
    gradeSummary,
    runwayDaysNormal: runwayNormal.days,
    runwayDaysLean: runwayLean.days,
    runwayCapped: runwayLean.capped,
    emergencyShocks,
    weakestMonths,
    monteCarlo: {
      hasInvestments,
      hasCashFluctuation,
      simulations,
      annualVolatilityPct,
      goalAmount: goalAmountStr,
      goalSuccessRatePct,
      p10FinalNetWorth: lastMc ? lastMc.p10NetWorth.toFixed(2) : '0.00',
      p50FinalNetWorth: lastMc ? lastMc.p50NetWorth.toFixed(2) : '0.00',
      p90FinalNetWorth: lastMc ? lastMc.p90NetWorth.toFixed(2) : '0.00',
      series: mcSeries,
    },
  };
}

// ================= 3. Reality Check-In Butterfly Effect =================

export interface CheckInRecord {
  id: string;
  date: string; // YYYY-MM-DD
  actualCash: string;
  expectedCash: string;
  variance: string; // actual - expected
  note: string;
  createdAt: string;
}

export interface CheckInImpactResult {
  checkInDate: string;
  expectedCash: string;
  actualCash: string;
  variance: string;
  minAvailDelta: string;
  finalNetWorthDelta: string;
  goalMonthsDelta: number | null;
}

export function evaluateCheckInImpact(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  checkInDate: string,
  actualCashStr: string,
  baseCalcInput?: CalculationResult,
): CheckInImpactResult {
  const baseCalc = baseCalcInput ?? calculateCashflow(ledger, prePeriod, entries);
  const actualCash = D(actualCashStr);

  // Find expected balance as of checkInDate from day-level events
  let expectedCash = D(ledger.startingCash);
  for (const ev of baseCalc.events) {
    if (ev.date <= checkInDate) {
      expectedCash = D(ev.balanceAfter);
    } else {
      break;
    }
  }

  const variance = actualCash.minus(expectedCash);
  const adjustedLedger: Ledger = {
    ...ledger,
    startingCash: toExactStr(D(ledger.startingCash).plus(variance)),
  };
  const nextCalc = calculateCashflow(adjustedLedger, prePeriod, entries);

  const minDelta = D(nextCalc.summary.globalMinAvailableBuffer).minus(
    D(baseCalc.summary.globalMinAvailableBuffer),
  );
  const nwDelta = D(nextCalc.summary.finalNetWorth ?? nextCalc.summary.finalBalance).minus(
    D(baseCalc.summary.finalNetWorth ?? baseCalc.summary.finalBalance),
  );
  const baseGoal = baseCalc.summary.investmentSummary?.overallTargetReachedPeriod ?? null;
  const nextGoal = nextCalc.summary.investmentSummary?.overallTargetReachedPeriod ?? null;
  const goalMonthsDelta = baseGoal !== null && nextGoal !== null ? nextGoal - baseGoal : null;

  return {
    checkInDate,
    expectedCash: toExactStr(expectedCash),
    actualCash: toExactStr(actualCash),
    variance: toExactStr(variance),
    minAvailDelta: toExactStr(minDelta),
    finalNetWorthDelta: toExactStr(nwDelta),
    goalMonthsDelta,
  };
}

// ================= 4. Unexpected Friction Buffer Helper =================

export interface UnexpectedBufferApplyResult {
  entries: Entry[];
  monthlyAmount: string;
  livingBaseAmount: string;
  syntheticEntry: Entry | null;
}

/**
 * Computes and optionally appends an explicit, transparent monthly friction / unexpected-expense
 * buffer entry without mutating any existing living expense entry.
 */
export function applyUnexpectedBufferToEntries(
  ledger: Ledger,
  entries: Entry[],
  config?: UnexpectedBufferConfig | null,
): UnexpectedBufferApplyResult {
  // Compute baseline living spend (subKind === 'living', or non-rent monthly recurring fallback)
  const livingEntries = entries.filter(
    (e) =>
      e.isActive &&
      e.kind === 'recurring' &&
      (e.payload as RecurringPayload).subKind === 'living',
  );
  const pool =
    livingEntries.length > 0
      ? livingEntries
      : entries.filter(
          (e) =>
            e.isActive &&
            e.kind === 'recurring' &&
            (e.payload as RecurringPayload).subKind !== 'rent' &&
            ((e.payload as RecurringPayload).frequency ?? 'monthly') === 'monthly',
        );
  const livingBase = pool.reduce(
    (s, e) => s.plus(getEffectiveRecurringAmount(e.payload as RecurringPayload)),
    new Decimal(0),
  );

  if (!config || !config.enabled) {
    return {
      entries,
      monthlyAmount: '0.00',
      livingBaseAmount: toMoney2(livingBase),
      syntheticEntry: null,
    };
  }

  const rawAmt =
    config.mode === 'pct_living'
      ? livingBase.mul(D(config.pctOfLiving || '0')).div(100)
      : D(config.fixedAmount || '0');

  if (rawAmt.lte(0)) {
    return {
      entries,
      monthlyAmount: '0.00',
      livingBaseAmount: toMoney2(livingBase),
      syntheticEntry: null,
    };
  }

  const amt2 = toMoney2(rawAmt);
  const now = ledger.updatedAt || new Date().toISOString();
  const syntheticEntry: Entry = {
    id: `${ledger.id}-unexpected-buffer`,
    ledgerId: ledger.id,
    code: 'unexpected_buffer',
    kind: 'recurring',
    name: '意外支出冗余',
    source:
      config.mode === 'pct_living'
        ? `按生活费 +${config.pctOfLiving}% 浮动`
        : '每月固定意外冗余',
    isActive: true,
    confirmedStatus: 'assumed',
    branchMode: 'certain',
    probability: 100,
    altAmount: null,
    effectiveDate: null,
    endDate: null,
    notes:
      config.mode === 'pct_living'
        ? `基于当前月生活费基准 ${toMoney2(livingBase)} 追加 +${config.pctOfLiving}% 现实浮动预留`
        : `每月固定预留 ${amt2} 用于应对聚餐超支、医药小修等日常意外`,
    sortOrder: 995,
    payload: {
      subKind: 'other',
      amount: amt2,
      frequency: 'monthly',
      dayOfMonth: config.dayOfMonth ?? 28,
    } as RecurringPayload,
    createdAt: now,
    updatedAt: now,
  };

  return {
    entries: [...entries, syntheticEntry],
    monthlyAmount: amt2,
    livingBaseAmount: toMoney2(livingBase),
    syntheticEntry,
  };
}

// ================= 5. Quick Spend Safety Check ("Can I Spend This?") =================

export type QuickSpendPayMethod = 'cash' | 'credit_card' | 'installment';

export interface QuickSpendCheckSpec {
  title?: string;
  date: string; // YYYY-MM-DD
  amount: string; // Decimal string
  payMethod: QuickSpendPayMethod;
  /** For credit_card: repayment month YYYY-MM (defaults to next month >= firstMonthKey) */
  creditCardRepayMonth?: string;
  /** For installment: periods (default 6) */
  installmentPeriods?: number;
  /** For installment: annual interest/fee rate % (default '0' for 0% promo) */
  installmentAprPct?: string;
}

export interface QuickSpendConflictEvent {
  date: string;
  title: string;
  amount: string;
  columnLabel: string;
}

export interface QuickSpendMethodOption {
  method: QuickSpendPayMethod;
  label: string;
  subLabel: string;
  verdict: 'safe' | 'caution' | 'danger';
  minAvailAfter: string;
  minDateAfter: string;
  firstBreachDate: string | null;
  extraCashAdvance: string;
}

export interface QuickSpendCheckResult {
  spec: QuickSpendCheckSpec;
  verdict: 'safe' | 'caution' | 'danger';
  identityPassed: boolean;

  minAvailBefore: string;
  minDateBefore: string;
  minAvailAfter: string;
  minDateAfter: string;
  minAvailDelta: string;
  minBalanceAfter: string;
  finalNetWorthBefore: string;
  finalNetWorthAfter: string;
  finalNetWorthDelta: string;

  spendDayBalanceBefore: string;
  spendDayBalanceAfter: string;
  spendDayAvailAfter: string;

  breachesZero: boolean;
  breachesReserve: boolean;
  firstZeroBreachDate: string | null;
  firstReserveBreachDate: string | null;
  belowReserveDays: number;
  recoveryDate: string | null;
  extraCashAdvance: string;
  extraCashAdvanceInterest: string;
  riskDayConflicts: QuickSpendConflictEvent[];

  maxSafeAmountOnDate: string;
  maxSolventAmountOnDate: string;
  earliestSafeDate: string | null;

  methodComparison: QuickSpendMethodOption[];

  overlaySeries: Array<{
    periodIndex: number;
    monthKey: string;
    label: string;
    beforeClosing: string;
    afterClosing: string;
    beforeAvail: string;
    afterAvail: string;
  }>;

  entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>;
}

function buildQuickSpendEntryInput(
  ledger: Ledger,
  prePeriod: PrePeriod,
  spec: QuickSpendCheckSpec,
  overrideAmount?: string,
  overrideDate?: string,
  overrideMethod?: QuickSpendPayMethod,
): Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'> {
  const firstMonthKey = prePeriod.endDate.slice(0, 7);
  const amt = D(overrideAmount ?? spec.amount);
  const dt = overrideDate ?? spec.date;
  const method = overrideMethod ?? spec.payMethod;
  const title = (spec.title ?? '').trim() || '计划支出';

  if (method === 'installment') {
    const periods = Math.max(2, Math.min(60, Math.round(spec.installmentPeriods ?? 6)));
    const apr = D(spec.installmentAprPct || '0');
    let monthly = amt.div(periods);
    if (apr.gt(0)) {
      const r = apr.div(100).div(12);
      const factor = r.plus(1).pow(periods);
      monthly = amt.mul(r).mul(factor).div(factor.minus(1));
    }
    const rawStart = dt.slice(0, 7);
    const startMonth = rawStart < firstMonthKey ? firstMonthKey : rawStart;
    return {
      kind: 'liability',
      name: title,
      source: '快捷安全判断',
      isActive: true,
      confirmedStatus: 'assumed',
      branchMode: 'certain',
      probability: 100,
      altAmount: null,
      effectiveDate: null,
      endDate: null,
      notes: `分 ${periods} 期${apr.gt(0) ? `（年化 ${apr.toFixed(1)}%）` : '（免息）'}`,
      payload: {
        monthly: toMoney2(monthly),
        remainingPeriods: periods,
        startMonth,
        dayOfMonth: ledger.paydayDay,
      } as LiabilityPayload,
    };
  }

  const useCard = method === 'credit_card';
  const defaultRepay = addMonths(dt.slice(0, 7), 1);
  const repayMonth =
    useCard
      ? (() => {
          const chosen = spec.creditCardRepayMonth || defaultRepay;
          return chosen < firstMonthKey ? firstMonthKey : chosen;
        })()
      : null;

  return {
    kind: 'oneoff',
    name: title,
    source: '快捷安全判断',
    isActive: true,
    confirmedStatus: 'assumed',
    branchMode: 'certain',
    probability: 100,
    altAmount: null,
    effectiveDate: null,
    endDate: null,
    notes: useCard ? `刷卡消费，${repayMonth} 还卡` : '现金直付',
    payload: {
      subKind: 'other',
      amount: toMoney2(amt),
      date: dt,
      canUseCreditCard: useCard,
      useCreditCard: useCard,
      creditCardRepayMonth: repayMonth,
      creditCardRepayDay: ledger.paydayDay,
      creditCardInterestFree: true,
      refundable: false,
    } as OneoffPayload,
  };
}

function balanceAsOfDate(calc: CalculationResult, startCash: string, targetDate: string): Decimal {
  let bal = D(startCash);
  for (const ev of calc.events) {
    if (ev.date <= targetDate) {
      bal = D(ev.balanceAfter);
    } else {
      break;
    }
  }
  return bal;
}

function classifyCalc(
  calc: CalculationResult,
  baseCashAdvance: Decimal,
): { verdict: 'safe' | 'caution' | 'danger'; breachesZero: boolean; breachesReserve: boolean; extraCa: Decimal } {
  const afterCa = D(calc.summary.checkpoints.month1CashAdvance);
  const extraCa = Decimal.max(0, afterCa.minus(baseCashAdvance));
  const breachesZero = calc.summary.firstNegativeDate !== null || extraCa.gt(0.005);
  const breachesReserve = D(calc.summary.globalMinAvailableBuffer).lt(-0.005);
  const verdict: 'safe' | 'caution' | 'danger' = breachesZero
    ? 'danger'
    : breachesReserve
      ? 'caution'
      : 'safe';
  return { verdict, breachesZero, breachesReserve, extraCa };
}

/**
 * Day-level Quick Spend Safety Check: given a planned date, amount, and payment method,
 * computes exact before/after impact, locates the exact risk date and colliding bills,
 * binary-searches max safe amount on that date, and scans for earliest safe date!
 */
export function evaluateQuickSpendCheck(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  spec: QuickSpendCheckSpec,
  options?: {
    baseCalc?: CalculationResult;
    unexpectedBuffer?: UnexpectedBufferConfig | null;
  },
): QuickSpendCheckResult {
  const workingEntries = options?.unexpectedBuffer?.enabled
    ? applyUnexpectedBufferToEntries(ledger, entries, options.unexpectedBuffer).entries
    : entries;

  const baseCalc =
    options?.baseCalc && !options?.unexpectedBuffer?.enabled
      ? options.baseCalc
      : calculateCashflow(ledger, prePeriod, workingEntries);

  const baseCa = D(baseCalc.summary.checkpoints.month1CashAdvance);
  const baseCaInt = D(baseCalc.summary.totalCashAdvanceInterest);
  const now = ledger.updatedAt || new Date().toISOString();

  const makeEntry = (
    overrideAmount?: string,
    overrideDate?: string,
    overrideMethod?: QuickSpendPayMethod,
  ): Entry => ({
    ...buildQuickSpendEntryInput(
      ledger,
      prePeriod,
      spec,
      overrideAmount,
      overrideDate,
      overrideMethod,
    ),
    id: 'quick-spend-probe',
    ledgerId: ledger.id,
    code: 'quick_spend_probe',
    sortOrder: 999,
    createdAt: now,
    updatedAt: now,
  });

  const evalSpec = (
    overrideAmount?: string,
    overrideDate?: string,
    overrideMethod?: QuickSpendPayMethod,
  ): CalculationResult => {
    const a = D(overrideAmount ?? spec.amount);
    if (a.lte(0)) return baseCalc;
    return calculateCashflow(ledger, prePeriod, [...workingEntries, makeEntry(overrideAmount, overrideDate, overrideMethod)]);
  };

  const entryInput = buildQuickSpendEntryInput(ledger, prePeriod, spec);
  const afterCalc = evalSpec();
  const { verdict, breachesZero, breachesReserve, extraCa } = classifyCalc(afterCalc, baseCa);
  const extraCaInt = Decimal.max(
    0,
    D(afterCalc.summary.totalCashAdvanceInterest).minus(baseCaInt),
  );

  // Spend-day exact snapshot
  const spendDayBefore = balanceAsOfDate(baseCalc, ledger.startingCash, spec.date);
  const spendDayAfter = balanceAsOfDate(afterCalc, ledger.startingCash, spec.date);
  const reserveVal = D(afterCalc.summary.reserveAmount);
  const reserveCheckFrom = afterCalc.summary.reserveCheckFrom;
  const spendDayAvailAfter = spendDayAfter.minus(reserveVal);

  // Scan day-level event timeline to find exact breach window, days below reserve, and recovery date
  let firstReserveBreachDate: string | null = null;
  let recoveryDate: string | null = null;
  let belowReserveDays = 0;

  if (afterCalc.events.length > 0 && reserveVal.gt(0)) {
    // Collapse to day-end closing balance per unique event date
    const dayCloses: Array<{ date: string; bal: Decimal }> = [];
    for (const ev of afterCalc.events) {
      const b = D(ev.balanceAfter);
      if (dayCloses.length > 0 && dayCloses[dayCloses.length - 1].date === ev.date) {
        dayCloses[dayCloses.length - 1].bal = b;
      } else {
        dayCloses.push({ date: ev.date, bal: b });
      }
    }

    let inBreach = false;
    let breachStart: string | null = null;
    for (let i = 0; i < dayCloses.length; i++) {
      const cur = dayCloses[i];
      const checkActive = !reserveCheckFrom || cur.date >= reserveCheckFrom;
      const isBelow = checkActive && cur.bal.lt(reserveVal.minus('0.005'));
      if (isBelow && !inBreach) {
        inBreach = true;
        breachStart = cur.date;
        if (!firstReserveBreachDate) firstReserveBreachDate = cur.date;
      } else if (!isBelow && inBreach) {
        inBreach = false;
        if (breachStart) {
          belowReserveDays += Math.max(1, diffDays(breachStart, cur.date));
        }
        if (firstReserveBreachDate && !recoveryDate) {
          recoveryDate = cur.date;
        }
        breachStart = null;
      }
    }
    if (inBreach && breachStart) {
      const lastEnd = afterCalc.monthlyViews[afterCalc.monthlyViews.length - 1]?.endDate ?? breachStart;
      belowReserveDays += Math.max(1, diffDays(breachStart, lastEnd));
    }
  } else if (breachesReserve) {
    firstReserveBreachDate = afterCalc.summary.globalMinDate;
  }

  // Locate colliding existing bills within ±5 days of minDateAfter (excluding our probe entry)
  const minDateAfter = afterCalc.summary.globalMinDate;
  const riskDayConflicts: QuickSpendConflictEvent[] = afterCalc.events
    .filter(
      (ev) =>
        ev.entryCode !== 'quick_spend_probe' &&
        (ev.flowType === 'outflow' || ev.flowType === 'repayment') &&
        Math.abs(diffDays(ev.date, minDateAfter)) <= 5 &&
        D(ev.amount).gt(0),
    )
    .sort((a, b) => D(b.amount).comparedTo(D(a.amount)))
    .slice(0, 4)
    .map((ev) => ({
      date: ev.date,
      title: ev.title,
      amount: toMoney2(ev.amount),
      columnLabel: ev.columnLabel,
    }));

  // Binary search max safe amount on spec.date (strictly keeps verdict === 'safe')
  const baseSafe = classifyCalc(baseCalc, baseCa);
  let maxSafeAmt = new Decimal(0);
  let maxSolventAmt = new Decimal(0);

  const solveMaxForPredicate = (isOk: (c: CalculationResult) => boolean): Decimal => {
    if (!isOk(baseCalc)) return new Decimal(0);
    let lo = new Decimal(0);
    let hi = Decimal.max(
      D(spec.amount || '0').mul(2),
      D(baseCalc.summary.globalMinBalance).abs().mul(1.5),
      new Decimal(10000),
    );
    while (hi.lt(1000000) && isOk(evalSpec(hi.toFixed(2)))) {
      lo = hi;
      hi = hi.mul(2);
    }
    if (isOk(evalSpec(hi.toFixed(2)))) return hi;
    for (let iter = 0; iter < 24; iter++) {
      const mid = lo.plus(hi).div(2);
      if (isOk(evalSpec(mid.toFixed(2)))) lo = mid;
      else hi = mid;
    }
    const floored = lo.toDecimalPlaces(2, Decimal.ROUND_DOWN);
    const bumped = floored.plus('0.01');
    return isOk(evalSpec(bumped.toFixed(2))) ? bumped : floored;
  };

  if (baseSafe.verdict === 'safe') {
    maxSafeAmt = solveMaxForPredicate((c) => classifyCalc(c, baseCa).verdict === 'safe');
  }
  if (!baseSafe.breachesZero) {
    maxSolventAmt = solveMaxForPredicate((c) => !classifyCalc(c, baseCa).breachesZero);
  }

  // Scan for earliest safe date when current date is NOT safe
  let earliestSafeDate: string | null = null;
  if (verdict === 'safe') {
    earliestSafeDate = spec.date;
  } else if (D(spec.amount || '0').gt(0)) {
    const candidates: string[] = [];
    const seen = new Set<string>([spec.date]);
    const pushCand = (d: string) => {
      if (d > spec.date && !seen.has(d)) {
        seen.add(d);
        candidates.push(d);
      }
    };
    pushCand(addDays(spec.date, 7));
    pushCand(addDays(spec.date, 14));
    for (const mv of baseCalc.monthlyViews) {
      if (mv.periodIndex === 0) continue;
      const payDt = makeMonthDate(mv.monthKey, ledger.paydayDay);
      pushCand(payDt);
    }
    candidates.sort();
    for (const cand of candidates.slice(0, 36)) {
      const res = evalSpec(spec.amount, cand, spec.payMethod);
      if (classifyCalc(res, baseCa).verdict === 'safe') {
        earliestSafeDate = cand;
        break;
      }
    }
  }

  // Payment method comparison: Cash vs Credit Card (Next Month) vs Installment (N periods)
  const instPeriods = Math.max(2, Math.min(60, Math.round(spec.installmentPeriods ?? 6)));
  const methodsToCompare: Array<{ method: QuickSpendPayMethod; label: string; subLabel: string }> = [
    { method: 'cash', label: '现金直付', subLabel: `${spec.date} 扣款` },
    {
      method: 'credit_card',
      label: '刷卡下月还',
      subLabel: `${spec.creditCardRepayMonth || addMonths(spec.date.slice(0, 7), 1)} 还卡`,
    },
    {
      method: 'installment',
      label: `分 ${instPeriods} 期`,
      subLabel: `约 ¥${toMoney2(D(spec.amount || '0').div(instPeriods))}/月`,
    },
  ];

  const methodComparison: QuickSpendMethodOption[] = methodsToCompare.map((m) => {
    const res = m.method === spec.payMethod ? afterCalc : evalSpec(spec.amount, spec.date, m.method);
    const st = classifyCalc(res, baseCa);
    return {
      method: m.method,
      label: m.label,
      subLabel: m.subLabel,
      verdict: st.verdict,
      minAvailAfter: res.summary.globalMinAvailableBuffer,
      minDateAfter: res.summary.globalMinDate,
      firstBreachDate: res.summary.firstNegativeDate ?? (st.breachesReserve ? res.summary.globalMinDate : null),
      extraCashAdvance: toMoney2(st.extraCa),
    };
  });

  const overlaySeries = baseCalc.monthlyViews.map((bmv, idx) => {
    const amv = afterCalc.monthlyViews[idx] ?? bmv;
    return {
      periodIndex: bmv.periodIndex,
      monthKey: bmv.monthKey,
      label: bmv.label,
      beforeClosing: bmv.closingBalance,
      afterClosing: amv.closingBalance,
      beforeAvail: bmv.availableBuffer,
      afterAvail: amv.availableBuffer,
    };
  });

  const minAvailBefore = baseCalc.summary.globalMinAvailableBuffer;
  const minAvailAfter = afterCalc.summary.globalMinAvailableBuffer;
  const nwBefore = baseCalc.summary.finalNetWorth ?? baseCalc.summary.finalBalance;
  const nwAfter = afterCalc.summary.finalNetWorth ?? afterCalc.summary.finalBalance;

  return {
    spec,
    verdict,
    identityPassed: afterCalc.identityCheck.passed,
    minAvailBefore,
    minDateBefore: baseCalc.summary.globalMinDate,
    minAvailAfter,
    minDateAfter,
    minAvailDelta: toExactStr(D(minAvailAfter).minus(D(minAvailBefore))),
    minBalanceAfter: afterCalc.summary.globalMinBalance,
    finalNetWorthBefore: nwBefore,
    finalNetWorthAfter: nwAfter,
    finalNetWorthDelta: toExactStr(D(nwAfter).minus(D(nwBefore))),
    spendDayBalanceBefore: toMoney2(spendDayBefore),
    spendDayBalanceAfter: toMoney2(spendDayAfter),
    spendDayAvailAfter: toMoney2(spendDayAvailAfter),
    breachesZero,
    breachesReserve,
    firstZeroBreachDate: afterCalc.summary.firstNegativeDate,
    firstReserveBreachDate,
    belowReserveDays,
    recoveryDate,
    extraCashAdvance: toMoney2(extraCa),
    extraCashAdvanceInterest: toMoney2(extraCaInt),
    riskDayConflicts,
    maxSafeAmountOnDate: toMoney2(maxSafeAmt),
    maxSolventAmountOnDate: toMoney2(maxSolventAmt),
    earliestSafeDate,
    methodComparison,
    overlaySeries,
    entryInput,
  };
}
