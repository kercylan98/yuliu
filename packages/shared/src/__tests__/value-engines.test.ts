import { describe, expect, it } from 'vitest';
import {
  D,
  analyzeKillLineAndRescue,
  applyUnexpectedBufferToEntries,
  buildLifeTemplate,
  calculateCashflow,
  calculateProbabilityBranches,
  computeAgeAtDate,
  computeAgeAtMonthKey,
  computeAutoKillLine,
  computeMonthlyDailyBudgetSummary,
  createSeedBundle,
  evaluateCheckInImpact,
  evaluateDecisionSandbox,
  evaluateMoneyExpression,
  evaluateQuickSpendCheck,
  extractInlineMoneyMath,
  formatPeriodLabelWithAge,
  normalizeFinancingOfferQuote,
  parseBillCsvLocally,
  parseNaturalLanguageCommands,
  runEntrySensitivityAnalysis,
  runMonteCarloAndStressTest,
} from '../index.js';

describe('Killer Value Engines (Decisions, Monte Carlo Stress, Quick Parse, CSV & Check-In)', () => {
  const fire = buildLifeTemplate('fire_dca', 'test-fire', 'u1', new Date('2026-12-25T00:00:00Z'));

  it('evaluates parallel-universe Life Decision Sandbox across all 5 decision presets cleanly', () => {
    // 1. Big purchase (car loan)
    const carVerdict = evaluateDecisionSandbox(fire.ledger, fire.prePeriod, fire.entries, {
      kind: 'big_purchase',
      title: '买新能源车',
      purchaseMonth: '2027-06',
      totalPrice: '200000',
      downPayment: '60000',
      loanPeriods: 36,
      annualRatePct: '3.5',
    });
    expect(D(carVerdict.finalNetWorthDelta).lt(0)).toBe(true);
    expect(carVerdict.overlaySeries.length).toBe(fire.ledger.horizonMonths + 1);
    expect(carVerdict.appliedEntries.length).toBe(fire.entries.length + 2); // down payment + loan

    // 2. Career break (6-month gap year)
    const gapVerdict = evaluateDecisionSandbox(fire.ledger, fire.prePeriod, fire.entries, {
      kind: 'career_break',
      title: '裸辞休息半年',
      startMonth: '2027-03',
      durationMonths: 6,
      incomeRatioPct: 0,
      cutLivingPct: 20,
    });
    expect(D(gapVerdict.minAvailDelta).lt(0)).toBe(true);

    // 3. Lump sum PK (repay debt vs invest 100k)
    const pkVerdict = evaluateDecisionSandbox(fire.ledger, fire.prePeriod, fire.entries, {
      kind: 'lump_sum_pk',
      title: '10万闲钱去向PK',
      actionMonth: '2027-06',
      spareCash: '100000',
      investReturnPct: '8',
      debtRatePct: '3.5',
    });
    expect(pkVerdict.pkComparison).toBeDefined();
    expect(pkVerdict.pkComparison!.winner).toBe('B'); // 8% beats 3.5% over 20 years!
    expect(D(pkVerdict.pkComparison!.winnerAdvantage).gt(50000)).toBe(true);

    // 4. Black swan shock
    const shockVerdict = evaluateDecisionSandbox(fire.ledger, fire.prePeriod, fire.entries, {
      kind: 'black_swan_shock',
      title: '突发医疗+股灾',
      shockMonth: '2027-04',
      shockExpense: '80000',
      marketDropPct: '-30',
    });
    expect(D(shockVerdict.minAvailDelta).lt(0)).toBe(true);
  });

  it('runs deterministic 500-path Monte Carlo volatility bands & Black-Swan Stress Checkup', () => {
    const report = runMonteCarloAndStressTest(fire.ledger, fire.prePeriod, fire.entries, {
      simulations: 500,
      annualVolatilityPct: 18,
    });
    expect(['S', 'A', 'B', 'C', 'D']).toContain(report.grade);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
    expect(report.runwayDaysLean).toBeGreaterThanOrEqual(report.runwayDaysNormal);
    expect(report.emergencyShocks).toHaveLength(4);
    expect(report.weakestMonths).toHaveLength(3);
    expect(report.monteCarlo.hasInvestments).toBe(true);
    expect(report.monteCarlo.series.length).toBe(fire.ledger.horizonMonths + 1);
    expect(D(report.monteCarlo.p90FinalNetWorth).gt(D(report.monteCarlo.p50FinalNetWorth))).toBe(true);
    expect(D(report.monteCarlo.p50FinalNetWorth).gt(D(report.monteCarlo.p10FinalNetWorth))).toBe(true);
    expect(report.monteCarlo.goalSuccessRatePct).not.toBeNull();
  });

  it('parses multi-clause Chinese natural-language modeling commands accurately', () => {
    const items = parseNaturalLanguageCommands(
      '手头现金5万，备用金1.5万，每月10号发薪18000，每年12月年终奖3万 75%概率，房租3500，工行分期2400剩9期，每月定投纳指3000年化8%目标50万，明年3月买车15万',
      { baseDate: '2026-12-25', firstMonthKey: '2027-01', paydayDay: 10 },
    );
    expect(items).toHaveLength(8);
    expect(items[0].action).toBe('update_starting_cash');
    expect(items[0].action === 'update_starting_cash' && items[0].amount).toBe('50000');
    expect(items[1].action).toBe('update_reserve');
    expect(items[2].action === 'create_entry' && items[2].kind).toBe('income');
    expect(items[3].action === 'create_entry' && items[3].entryInput.probability).toBe(75);
    expect(items[4].action === 'create_entry' && items[4].kind).toBe('recurring');
    expect(items[5].action === 'create_entry' && items[5].kind).toBe('liability');
    expect(items[6].action === 'create_entry' && items[6].kind).toBe('investment');
    expect(items[7].action === 'create_entry' && items[7].kind).toBe('oneoff');
  });

  it('parses English, Japanese, Korean, and Traditional Chinese quick commands & English CSV natively', () => {
    const ctx = { baseDate: '2026-12-25', firstMonthKey: '2027-01', paydayDay: 10 };

    // English examples 1, 2, 3
    const en1 = parseNaturalLanguageCommands(
      'Salary 18000 on day 10, Rent 3500, Living 2600, Installment 2400 x 9 mo, Nasdaq DCA 3000/mo @ 8% goal 500K',
      ctx,
    );
    expect(en1).toHaveLength(5);
    expect(en1[0].action === 'create_entry' && en1[0].kind).toBe('income');
    expect(en1[0].label).toBe('Salary');
    expect(en1[1].action === 'create_entry' && en1[1].kind).toBe('recurring');
    expect(en1[3].action === 'create_entry' && en1[3].kind).toBe('liability');
    expect(en1[3].action === 'create_entry' && (en1[3].entryInput.payload as { remainingPeriods: number }).remainingPeriods).toBe(9);
    expect(en1[4].action === 'create_entry' && en1[4].kind).toBe('investment');
    expect(en1[4].label).toBe('Nasdaq DCA');
    expect(en1[4].action === 'create_entry' && (en1[4].entryInput.payload as { targetAmount: string }).targetAmount).toBe('500000');

    const en2 = parseNaturalLanguageCommands(
      'Yearly Dec bonus 30K (75% odds), Buy car 150K next Mar, Annual auto insurance 4500',
      ctx,
    );
    expect(en2).toHaveLength(3);
    expect(en2[0].action === 'create_entry' && en2[0].entryInput.probability).toBe(75);
    expect(en2[1].action === 'create_entry' && en2[1].kind).toBe('oneoff');
    expect(en2[1].action === 'create_entry' && (en2[1].entryInput.payload as { date: string }).date).toBe('2027-03-15');
    expect(en2[2].action === 'create_entry' && en2[2].kind).toBe('recurring');

    const en3 = parseNaturalLanguageCommands('Cash on hand 50K, Reserve 20K, Monthly Index DCA 2000 @ 7%/yr', ctx);
    expect(en3).toHaveLength(3);
    expect(en3[0].action).toBe('update_starting_cash');
    expect(en3[1].action).toBe('update_reserve');
    expect(en3[2].action === 'create_entry' && en3[2].kind).toBe('investment');

    // Japanese example 1 & 2
    const ja1 = parseNaturalLanguageCommands(
      '毎月10日給料18000、家賃3500、生活費2600、分割2400残9回、毎月積立3000年率8%目標50万',
      ctx,
    );
    expect(ja1).toHaveLength(5);
    expect(ja1[0].action === 'create_entry' && ja1[0].kind).toBe('income');
    expect(ja1[3].action === 'create_entry' && ja1[3].kind).toBe('liability');
    expect(ja1[4].action === 'create_entry' && ja1[4].kind).toBe('investment');

    const ja2 = parseNaturalLanguageCommands('毎年12月賞与3万(75%)、来年3月車購入15万、年間自動車保険4500', ctx);
    expect(ja2).toHaveLength(3);
    expect(ja2[0].action === 'create_entry' && ja2[0].entryInput.probability).toBe(75);
    expect(ja2[1].action === 'create_entry' && ja2[1].kind).toBe('oneoff');

    // Korean example 1 & 3
    const ko1 = parseNaturalLanguageCommands(
      '매월 10일 급여 18000, 월세 3500, 생활비 2600, 할부 2400 잔여 9회, 나스닥 적립 3000 연8% 목표 50만',
      ctx,
    );
    expect(ko1).toHaveLength(5);
    expect(ko1[0].action === 'create_entry' && ko1[0].kind).toBe('income');
    expect(ko1[3].action === 'create_entry' && ko1[3].kind).toBe('liability');
    expect(ko1[4].action === 'create_entry' && ko1[4].kind).toBe('investment');

    const ko3 = parseNaturalLanguageCommands('보유 현금 5만, 비상금 2만, 매월 지수 적립 2000 연 7%', ctx);
    expect(ko3).toHaveLength(3);
    expect(ko3[0].action).toBe('update_starting_cash');
    expect(ko3[1].action).toBe('update_reserve');

    // English CSV
    const enCsv = [
      'Date,Type,Merchant,Item,Direction,Amount',
      '2026-10-10 09:00:00,Direct Deposit,Company Payroll,October Salary,Income,16500.00',
      '2026-10-12 10:00:00,Auto Debit,Apartment Rent,Monthly Rent,Expense,3600.00',
      '2026-10-18 19:20:00,Card,Grocery Store,Weekly Groceries,Expense,680.00',
      '2026-11-10 09:00:00,Direct Deposit,Company Payroll,November Salary,Income,16500.00',
      '2026-11-12 10:00:00,Auto Debit,Apartment Rent,Monthly Rent,Expense,3600.00',
      '2026-11-16 12:20:00,Card,Supermarket,Fresh Food,Expense,520.00',
    ].join('\n');
    const parsedEnCsv = parseBillCsvLocally(enCsv, ctx);
    expect(parsedEnCsv.totalRowsParsed).toBe(6);
    expect(parsedEnCsv.suggestedItems.some((it) => it.action === 'create_entry' && it.label === 'Company Payroll')).toBe(true);
    expect(parsedEnCsv.suggestedItems.some((it) => it.action === 'create_entry' && it.label === 'Apartment Rent')).toBe(true);
  });

  it('parses WeChat-style CSV bills locally into recurring salary, rent, and living baseline', () => {
    const sampleWechatCsv = [
      '微信支付账单明细',
      '----------------------',
      '交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态',
      '2026-10-10 09:00:00,转账,公司工资,十月工资,收入,¥15000.00,零钱,已存入',
      '2026-10-12 10:00:00,商户消费,自如房租,房租,支出,¥3500.00,招商银行,支付成功',
      '2026-10-15 12:30:00,商户消费,美团外卖,午餐,支出,¥45.00,零钱,支付成功',
      '2026-10-20 18:00:00,商户消费,盒马鲜生,买菜,支出,¥320.00,零钱,支付成功',
      '2026-11-10 09:00:00,转账,公司工资,十一月工资,收入,¥15000.00,零钱,已存入',
      '2026-11-12 10:00:00,商户消费,自如房租,房租,支出,¥3500.00,招商银行,支付成功',
      '2026-11-18 19:00:00,商户消费,超市采购,日用品,支出,¥280.00,零钱,支付成功',
    ].join('\n');

    const parsed = parseBillCsvLocally(sampleWechatCsv, {
      baseDate: '2026-12-25',
      firstMonthKey: '2027-01',
      paydayDay: 10,
    });
    expect(parsed.sourceDetected).toBe('wechat');
    expect(parsed.monthsCovered).toBe(2);
    expect(parsed.totalRowsParsed).toBe(7);
    expect(parsed.suggestedItems.some((it) => it.action === 'create_entry' && it.kind === 'income')).toBe(true);
    expect(parsed.suggestedItems.some((it) => it.action === 'create_entry' && it.kind === 'recurring' && it.label.includes('房租'))).toBe(true);
    expect(parsed.suggestedItems.some((it) => it.action === 'create_entry' && it.label.includes('日常消费'))).toBe(true);
  });

  it('computes exact Reality Check-In variance and butterfly effect', () => {
    const impact = evaluateCheckInImpact(
      fire.ledger,
      fire.prePeriod,
      fire.entries,
      fire.ledger.startDate,
      '60000', // +10,000 ahead of startingCash 50,000!
    );
    expect(D(impact.variance).toNumber()).toBeCloseTo(10000, 1);
    expect(D(impact.minAvailDelta).toNumber()).toBeCloseTo(10000, 1);
    expect(D(impact.finalNetWorthDelta).toNumber()).toBeCloseTo(10000, 1);
  });

  it('separates binary choice (Do vs Skip) branches from stochastic probability branches cleanly', () => {
    const baseEntries = fire.entries.map((e) => ({
      ...e,
      branchMode: 'certain' as const,
      probability: 100,
    }));
    const choiceCar = {
      id: 'choice-car-1',
      ledgerId: fire.ledger.id,
      code: 'choice_car',
      kind: 'oneoff' as const,
      name: '购车计划',
      source: '',
      isActive: true,
      confirmedStatus: 'assumed' as const,
      branchMode: 'choice' as const,
      probability: 50,
      altAmount: '0',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 99,
      payload: {
        subKind: 'other' as const,
        amount: '80000',
        date: '2027-03-15',
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
      },
      createdAt: fire.ledger.createdAt,
      updatedAt: fire.ledger.updatedAt,
    };

    // 1. Choice-only: should produce isDecisionOnly = true and exact Do vs Skip comparison (not a 50% average)
    const choiceOnly = calculateProbabilityBranches(fire.ledger, fire.prePeriod, [...baseEntries, choiceCar]);
    expect(choiceOnly.hasBranches).toBe(true);
    expect(choiceOnly.hasChoiceBranches).toBe(true);
    expect(choiceOnly.hasChanceBranches).toBe(false);
    expect(choiceOnly.branches).toHaveLength(2);
    expect(choiceOnly.branches.every((b) => b.isDecisionOnly)).toBe(true);
    expect(choiceOnly.decisionComparisons).toHaveLength(1);
    const cmp = choiceOnly.decisionComparisons[0];
    expect(D(cmp.minAvailDelta).lt(0)).toBe(true);
    expect(cmp.doBranchId).not.toBe(cmp.skipBranchId);

    // 2. Choice + Chance (e.g. Project Bonus 60% + Lottery/Windfall 5%)
    const projectBonus = {
      id: 'chance-proj-1',
      ledgerId: fire.ledger.id,
      code: 'proj_bonus',
      kind: 'income' as const,
      name: '项目奖金',
      source: '',
      isActive: true,
      confirmedStatus: 'assumed' as const,
      branchMode: 'probability' as const,
      probability: 60,
      altAmount: '0',
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 100,
      payload: {
        subKind: 'project_bonus' as const,
        amount: '30000',
        frequency: 'once' as const,
        date: '2027-02-15',
      },
      createdAt: fire.ledger.createdAt,
      updatedAt: fire.ledger.updatedAt,
    };
    const combined = calculateProbabilityBranches(fire.ledger, fire.prePeriod, [
      ...baseEntries,
      choiceCar,
      projectBonus,
    ]);
    expect(combined.hasChoiceBranches).toBe(true);
    expect(combined.hasChanceBranches).toBe(true);
    expect(combined.choiceFactors).toHaveLength(1);
    expect(combined.chanceFactors).toHaveLength(1);
    expect(combined.branches).toHaveLength(4);
    expect(combined.decisionComparisons).toHaveLength(1);
    expect(combined.decisionComparisons[0].skipSafeProbabilityPct).toBeGreaterThanOrEqual(
      combined.decisionComparisons[0].doSafeProbabilityPct,
    );

    // 3. Universal any-entry sensitivity works directly on project_bonus entry!
    const sens = runEntrySensitivityAnalysis(
      fire.ledger,
      fire.prePeriod,
      [...baseEntries, projectBonus],
      projectBonus.id,
    );
    expect(sens).not.toBeNull();
    expect(sens!.paramLabel).toBe('项目奖金');
    expect(sens!.points.length).toBeGreaterThanOrEqual(5);

    // 4. NLP recognizes project_bonus & windfall/lottery & choice keywords
    const parsedExtra = parseNaturalLanguageCommands(
      '项目奖金3万 60%概率，中奖5万 5%概率，要不要买车15万',
      { baseDate: '2026-12-25', firstMonthKey: '2027-01', paydayDay: 10 },
    );
    expect(parsedExtra).toHaveLength(3);
    expect(parsedExtra[0].action === 'create_entry' && (parsedExtra[0].entryInput.payload as { subKind: string }).subKind).toBe('project_bonus');
    expect(parsedExtra[1].action === 'create_entry' && (parsedExtra[1].entryInput.payload as { subKind: string }).subKind).toBe('windfall');
    expect(parsedExtra[1].action === 'create_entry' && parsedExtra[1].entryInput.probability).toBe(5);
    expect(parsedExtra[2].action === 'create_entry' && parsedExtra[2].entryInput.branchMode).toBe('choice');
  });

  it('evaluates Unexpected Friction Buffer & Quick Spend Safety Check accurately with reverse-solved max safe amount and earliest safe date', () => {
    const seed = createSeedBundle('seed-qsc', 'u1');

    // 1. Unexpected Buffer: +15% of living (1400 * 15% = 210/mo) passes strict identity check
    const bufPct = applyUnexpectedBufferToEntries(seed.ledger, seed.entries, {
      enabled: true,
      mode: 'pct_living',
      fixedAmount: '300',
      pctOfLiving: '15',
    });
    expect(bufPct.monthlyAmount).toBe('210.00');
    expect(bufPct.syntheticEntry).not.toBeNull();
    const calcBuf = calculateCashflow(seed.ledger, seed.prePeriod, bufPct.entries);
    expect(calcBuf.identityCheck.passed).toBe(true);
    expect(D(calcBuf.summary.globalMinAvailableBuffer).lt(D('3320.10'))).toBe(true);

    // 2. Quick Spend Check: 1000 on 2027-02-20 is SAFE (minAvailBefore = 3320.10 -> 2320.10)
    const safeCheck = evaluateQuickSpendCheck(seed.ledger, seed.prePeriod, seed.entries, {
      title: '体检与买药',
      date: '2027-02-20',
      amount: '1000',
      payMethod: 'cash',
    });
    expect(safeCheck.identityPassed).toBe(true);
    expect(safeCheck.verdict).toBe('safe');
    expect(D(safeCheck.minAvailAfter).toNumber()).toBeCloseTo(2320.1, 1);
    expect(D(safeCheck.maxSafeAmountOnDate).toNumber()).toBeCloseTo(3320.1, 0);
    expect(safeCheck.methodComparison).toHaveLength(3);

    // 3. Quick Spend Check: 4000 on 2027-02-20 triggers CAUTION (breaches 1500 reserve in March, NOT negative cash!)
    const cautionCheck = evaluateQuickSpendCheck(seed.ledger, seed.prePeriod, seed.entries, {
      title: '换新手机',
      date: '2027-02-20',
      amount: '4000',
      payMethod: 'cash',
    });
    expect(cautionCheck.identityPassed).toBe(true);
    expect(cautionCheck.verdict).toBe('caution');
    expect(cautionCheck.breachesReserve).toBe(true);
    expect(cautionCheck.breachesZero).toBe(false);
    expect(cautionCheck.firstReserveBreachDate).not.toBeNull();
    expect(cautionCheck.recoveryDate).not.toBeNull();
    expect(cautionCheck.belowReserveDays).toBeGreaterThan(0);
    expect(cautionCheck.riskDayConflicts.length).toBeGreaterThan(0);
    expect(cautionCheck.earliestSafeDate).not.toBeNull();
    expect(cautionCheck.earliestSafeDate! > '2027-02-20').toBe(true);

    // 4. Quick Spend Check: 6000 on 2027-02-20 triggers DANGER (negative balance in March!)
    const dangerCheck = evaluateQuickSpendCheck(seed.ledger, seed.prePeriod, seed.entries, {
      title: '大额消费',
      date: '2027-02-20',
      amount: '6000',
      payMethod: 'cash',
    });
    expect(dangerCheck.identityPassed).toBe(true);
    expect(dangerCheck.verdict).toBe('danger');
    expect(dangerCheck.breachesZero).toBe(true);
    expect(dangerCheck.firstZeroBreachDate).not.toBeNull();
  });

  it('automatically computes Kill-Line, activates Housing Fund buffer, solves Stage-A ideal financing matrix, and evaluates Stage-B real financing offers with early settlement', () => {
    // 1. Quote normalization converts monthly_per_10k and flat monthly_fee_pct into exact true IRR APR %
    const q10k = normalizeFinancingOfferQuote(
      {
        id: 'q1',
        name: '测试方案',
        enabled: true,
        principal: '10000',
        periods: 24,
        quoteMode: 'monthly_per_10k',
        aprPct: '0',
        monthlyPer10k: '491.67',
        monthlyFeePct: '0',
        repaymentMethod: 'equal_installment',
        drawdownDate: '2027-02-05',
        firstPaymentMonth: '2027-03',
        paymentDayOfMonth: 5,
        allowEarlySettlement: true,
        earlyPenaltyPct: '0',
      },
      '2027-01',
    );
    expect(Number(q10k.monthlyPayment)).toBeCloseTo(491.67, 2);
    expect(Number(q10k.effectiveAprPct)).toBeGreaterThan(15);
    expect(Number(q10k.effectiveAprPct)).toBeLessThan(18);

    const qFee = normalizeFinancingOfferQuote(
      {
        id: 'q2',
        name: '月费率方案',
        enabled: true,
        principal: '12000',
        periods: 12,
        quoteMode: 'monthly_fee_pct',
        aprPct: '0',
        monthlyPer10k: '0',
        monthlyFeePct: '0.45',
        repaymentMethod: 'equal_installment',
        drawdownDate: '2027-02-05',
        firstPaymentMonth: '2027-03',
        paymentDayOfMonth: 5,
        allowEarlySettlement: true,
        earlyPenaltyPct: '0',
      },
      '2027-01',
    );
    expect(Number(qFee.monthlyPayment)).toBeCloseTo(1054, 1);
    expect(Number(qFee.effectiveAprPct)).toBeGreaterThan(9);
    expect(Number(qFee.effectiveAprPct)).toBeLessThan(11);

    // 2. Default Kill-Line displays the ledger's auto-computed monthly survival cost (¥3,600.00, NEVER ¥0!),
    //    while breach detection checks actual monthly cash gaps (< ¥0) so already-paid monthly bills are NEVER double-counted!
    const seed = createSeedBundle('seed-killline', 'u1');
    const seedCalc = calculateCashflow(seed.ledger, seed.prePeriod, seed.entries);
    const defaultKill = computeAutoKillLine(seed.entries, seedCalc.monthlyViews, null);
    expect(defaultKill.mode).toBe('auto_survival');
    expect(defaultKill.killLineAmount).toBe('3600.00');
    expect(defaultKill.monthlySurvivalOutflow).toBe('3600.00');

    // Regression: Kill-Line shows real monthly survival (¥3,600.00), yet when all bills for the month are already paid
    // and NO month suffers a cash gap (balance stays positive above reserve, e.g. ¥3,300 > ¥1,500), diagnosis MUST be healthy!
    const healthyReport = analyzeKillLineAndRescue(seed.ledger, seed.prePeriod, seed.entries);
    expect(healthyReport.diagnosis.hardKillLine).toBe('3600.00');
    expect(healthyReport.diagnosis.breachesKillLine).toBe(false);
    expect(healthyReport.diagnosis.status).toBe('healthy');
    expect(D(healthyReport.diagnosis.cashHeadroomToKillLine).gt(0)).toBe(true);
    // Regression: turning points NEVER contain bogus ¥0.00 releases and emit individual turning_point chart milestones!
    expect(seedCalc.summary.turningPoints.length).toBeGreaterThan(0);
    expect(seedCalc.summary.turningPoints.every((tp) => D(tp.releasedAmount).gte(1))).toBe(true);
    expect((seedCalc.summary.milestones ?? []).some((ms) => ms.kind === 'turning_point')).toBe(true);
    // Regression: calculateProbabilityBranches exposes weighted monthly intraday lows matching individual branches!
    const seedProb = calculateProbabilityBranches(seed.ledger, seed.prePeriod, seed.entries);
    expect(seedProb.expectedMonthly.length).toBe(seedCalc.monthlyViews.length);
    expect(seedProb.expectedMonthly.every((pt) => pt.expectedMinIntraday !== undefined && Boolean(pt.minIntradayDate))).toBe(true);

    // Explicit opt-in modes (zero / auto_full_rigid) remain computed accurately
    const zeroKill = computeAutoKillLine(seed.entries, seedCalc.monthlyViews, {
      killLineMode: 'zero',
    });
    expect(zeroKill.mode).toBe('zero');
    expect(zeroKill.killLineAmount).toBe('0.00');
    const autoFull = computeAutoKillLine(seed.entries, seedCalc.monthlyViews, {
      killLineMode: 'auto_full_rigid',
    });
    expect(D(autoFull.killLineAmount).gt(D('9000'))).toBe(true);

    // Remove existing financing from seed ledger so February's red envelope breaches the calculated Kill-Line & ¥0!
    const noLoanEntries = seed.entries.filter((e) => e.kind !== 'financing');

    const baseReport = analyzeKillLineAndRescue(seed.ledger, seed.prePeriod, noLoanEntries, {
      targetLevel: 'reserve',
      idealDrawdownDate: '2027-02-04',
      idealAprPct: '6.0',
    });

    expect(baseReport.diagnosis.status).toBe('breached');
    expect(baseReport.diagnosis.breachesKillLine).toBe(true);
    expect(D(baseReport.diagnosis.maxCashDeficit).gt(0)).toBe(true);
    expect(D(baseReport.diagnosis.avgMonthlyRigidOutflow).gt(0)).toBe(true);
    expect(baseReport.diagnosis.firstKillBreachDate).not.toBeNull();
    expect(baseReport.diagnosis.nextReliefTurningPoint).not.toBeNull();
    expect(baseReport.idealMatrix).toHaveLength(4);
    const opt24 = baseReport.idealMatrix.find((o) => o.periods === 24)!;
    expect(opt24.feasible).toBe(true);
    expect(D(opt24.minPrincipal!).gt(0)).toBe(true);
    expect(D(opt24.maxTolerableAprPct!).gte(6)).toBe(true);

    // 3. Stage B: Under-sized real offer (only 2500 approved) => residual_gap with exact deficit & conflicts
    const shortOfferReport = analyzeKillLineAndRescue(seed.ledger, seed.prePeriod, noLoanEntries, {
      realOffers: [
        {
          id: 'r-short',
          name: '通道 A',
          enabled: true,
          principal: '2500',
          periods: 12,
          quoteMode: 'apr',
          aprPct: '9.6',
          monthlyPer10k: '0',
          monthlyFeePct: '0',
          repaymentMethod: 'equal_installment',
          drawdownDate: '2027-02-04',
          firstPaymentMonth: '2027-03',
          paymentDayOfMonth: 5,
          allowEarlySettlement: true,
          earlyPenaltyPct: '0',
        },
      ],
    });
    expect(shortOfferReport.realEval.verdict).toBe('residual_gap');
    expect(D(shortOfferReport.realEval.residualKillDeficit).gt(0)).toBe(true);
    expect(shortOfferReport.realEval.identityPassed).toBe(true);

    // 4. Stage B + Own Liquidity Pool: combine Housing Fund (3000) + real offer (7000 / 24 mo @ 10.8%) => solved_full + turning-point early settlement!
    const comboReport = analyzeKillLineAndRescue(seed.ledger, seed.prePeriod, noLoanEntries, {
      pool: {
        housingFund: {
          enabled: true,
          withdrawableBalance: '3000',
          monthlyAccrual: '510',
          cadence: 'once',
          earliestDate: '2027-02-04',
        },
        liquidAssets: [],
        pauseDcaDuringShortfall: false,
      },
      activateHousingFund: true,
      realOffers: [
        {
          id: 'r-combo',
          name: '真实获批通道',
          enabled: true,
          principal: '7000',
          periods: 24,
          quoteMode: 'apr',
          aprPct: '10.8',
          monthlyPer10k: '0',
          monthlyFeePct: '0',
          repaymentMethod: 'equal_installment',
          drawdownDate: '2027-02-04',
          firstPaymentMonth: '2027-03',
          paymentDayOfMonth: 5,
          allowEarlySettlement: true,
          earlyPenaltyPct: '0',
        },
      ],
    });
    expect(comboReport.ownBuffer.activated).toBe(true);
    expect(comboReport.ownBuffer.housingFundAdded).toBe('3000.00');
    expect(comboReport.realEval.identityPassed).toBe(true);
    expect(comboReport.realEval.verdict).toBe('solved_full');
    expect(comboReport.realEval.earlySettlementRoute).not.toBeNull();
    expect(D(comboReport.realEval.earlySettlementRoute!.interestSaved).gt(0)).toBe(true);
    expect(comboReport.overlaySeries.length).toBe(seed.ledger.horizonMonths + 1);
  });

  it('reconciles daily expenses inside the monthly living budget pool with zero double-counting and spills exact overspend into future cashflow', () => {
    const seed = createSeedBundle('seed-daily-budget', 'u1');
    const cleanLedger = {
      ...seed.ledger,
      cashAdvanceConfig: { ...seed.ledger.cashAdvanceConfig, enabled: false },
    };
    const baseCalc = calculateCashflow(cleanLedger, seed.prePeriod, seed.entries);

    // Seed has monthly living expense = 1400 in 2027-01 (Period 1: 2027-01-05 .. 2027-01-31).
    // 1. Logging 500 of daily spending inside 2027-01 MUST NOT reduce cashflow at all!
    const withinBudgetLedger = {
      ...cleanLedger,
      dailyExpenses: [
        {
          id: 'd1',
          date: '2027-01-10',
          amount: '120',
          category: 'food' as const,
          note: '聚餐',
          createdAt: '2027-01-10T12:00:00Z',
        },
        {
          id: 'd2',
          date: '2027-01-15',
          amount: '380',
          category: 'shopping' as const,
          note: '日用品',
          createdAt: '2027-01-15T12:00:00Z',
        },
      ],
    };
    const summaryWithin = computeMonthlyDailyBudgetSummary(
      withinBudgetLedger,
      seed.entries,
      '2027-01',
      '2027-01-15',
    );
    expect(summaryWithin.budgetMonthly).toBe('1400.00');
    expect(summaryWithin.spentThisMonth).toBe('500.00');
    expect(summaryWithin.remaining).toBe('900.00');
    expect(summaryWithin.overspend).toBe('0.00');
    expect(summaryWithin.todaySpent).toBe('380.00');

    const calcWithin = calculateCashflow(withinBudgetLedger, seed.prePeriod, seed.entries);
    expect(calcWithin.identityCheck.passed).toBe(true);
    expect(calcWithin.summary.globalMinAvailableBuffer).toBe(
      baseCalc.summary.globalMinAvailableBuffer,
    );
    expect(calcWithin.summary.finalBalance).toBe(baseCalc.summary.finalBalance);
    expect(calcWithin.events.some((e) => e.entryCode === 'daily_overspend')).toBe(false);

    // 2. Logging 2000 total in 2027-01 exceeds the 1400 living budget by EXACTLY 600 -> emits ONE 600 overspend event!
    const overBudgetLedger = {
      ...cleanLedger,
      dailyExpenses: [
        ...withinBudgetLedger.dailyExpenses,
        {
          id: 'd3',
          date: '2027-01-20',
          amount: '1500',
          category: 'entertainment' as const,
          note: '周末聚会超支',
          createdAt: '2027-01-20T18:00:00Z',
        },
      ],
    };
    const summaryOver = computeMonthlyDailyBudgetSummary(
      overBudgetLedger,
      seed.entries,
      '2027-01',
      '2027-01-20',
    );
    expect(summaryOver.spentThisMonth).toBe('2000.00');
    expect(summaryOver.overspend).toBe('600.00');

    const calcOver = calculateCashflow(overBudgetLedger, seed.prePeriod, seed.entries);
    expect(calcOver.identityCheck.passed).toBe(true);
    const overspendEvents = calcOver.events.filter((e) => e.entryCode === 'daily_overspend');
    expect(overspendEvents).toHaveLength(1);
    expect(D(overspendEvents[0].signedCashDelta).toNumber()).toBeCloseTo(-600, 2);
    expect(
      D(baseCalc.summary.finalBalance).minus(D(calcOver.summary.finalBalance)).toNumber(),
    ).toBeCloseTo(600, 2);
    expect(
      D(baseCalc.summary.globalMinAvailableBuffer)
        .minus(D(calcOver.summary.globalMinAvailableBuffer))
        .toNumber(),
    ).toBeCloseTo(600, 2);

    // 3. Cash + Credit Card split: budget = 1400, cash = 1000, card = 800 -> overspend = 400 shifts to NEXT month (2027-02), NOT 2027-01!
    const cardOverLedger = {
      ...cleanLedger,
      dailyExpenses: [
        {
          id: 'c1',
          date: '2027-01-10',
          amount: '1000',
          category: 'food' as const,
          payMethod: 'cash' as const,
          note: '现金吃饭',
          createdAt: '2027-01-10T12:00:00Z',
        },
        {
          id: 'c2',
          date: '2027-01-18',
          amount: '800',
          category: 'shopping' as const,
          payMethod: 'credit_card' as const,
          note: '刷卡购物',
          createdAt: '2027-01-18T15:00:00Z',
        },
      ],
    };
    const cardSummary = computeMonthlyDailyBudgetSummary(
      cardOverLedger,
      seed.entries,
      '2027-01',
      '2027-01-18',
    );
    expect(cardSummary.cashSpentThisMonth).toBe('1000.00');
    expect(cardSummary.creditCardSpentThisMonth).toBe('800.00');
    expect(cardSummary.cashOverspend).toBe('0.00');
    expect(cardSummary.creditCardOverspend).toBe('400.00');

    const calcCardOver = calculateCashflow(cardOverLedger, seed.prePeriod, seed.entries);
    expect(calcCardOver.identityCheck.passed).toBe(true);
    // Period 1 (2027-01) closing balance MUST stay identical to baseline!
    expect(calcCardOver.monthlyViews[1].closingBalance).toBe(
      baseCalc.monthlyViews[1].closingBalance,
    );
    // Period 2 (2027-02) closing balance drops by EXACTLY 400 via credit-card overspend repayment!
    expect(
      D(baseCalc.monthlyViews[2].closingBalance)
        .minus(D(calcCardOver.monthlyViews[2].closingBalance))
        .toNumber(),
    ).toBeCloseTo(400, 2);
    const cardRepayEvs = calcCardOver.events.filter(
      (e) => e.entryCode === 'daily_card_overspend_repay',
    );
    expect(cardRepayEvs).toHaveLength(1);
    expect(cardRepayEvs[0].monthKey).toBe('2027-02');
    expect(D(cardRepayEvs[0].signedCashDelta).toNumber()).toBeCloseTo(-400, 2);

    // 4. Mixed overspend: budget = 1400, cash = 1600, card = 200 -> 200 hits 2027-01, 200 hits 2027-02!
    const mixedOverLedger = {
      ...cleanLedger,
      dailyExpenses: [
        {
          id: 'm1',
          date: '2027-01-10',
          amount: '1600',
          category: 'food' as const,
          payMethod: 'cash' as const,
          note: '现金大聚餐',
          createdAt: '2027-01-10T12:00:00Z',
        },
        {
          id: 'm2',
          date: '2027-01-18',
          amount: '200',
          category: 'transport' as const,
          payMethod: 'credit_card' as const,
          note: '刷卡打车',
          createdAt: '2027-01-18T15:00:00Z',
        },
      ],
    };
    const calcMixed = calculateCashflow(mixedOverLedger, seed.prePeriod, seed.entries);
    expect(calcMixed.identityCheck.passed).toBe(true);
    expect(
      D(baseCalc.monthlyViews[1].closingBalance)
        .minus(D(calcMixed.monthlyViews[1].closingBalance))
        .toNumber(),
    ).toBeCloseTo(200, 2);
    expect(
      D(baseCalc.monthlyViews[2].closingBalance)
        .minus(D(calcMixed.monthlyViews[2].closingBalance))
        .toNumber(),
    ).toBeCloseTo(400, 2);
  });

  it('propagates income and recurring expense fluctuation bounds directly into Monte Carlo cash volatility bands even with zero investments', () => {
    const seed = createSeedBundle('seed-fluct', 'u1');
    const noInvestEntries = seed.entries.filter((e) => e.kind !== 'investment');

    // Baseline with 0 fluctuation and 0 investments has flat cash band (p90Cash === p10Cash)
    const flatReport = runMonteCarloAndStressTest(seed.ledger, seed.prePeriod, noInvestEntries, {
      simulations: 300,
    });
    expect(flatReport.monteCarlo.hasInvestments).toBe(false);
    expect(flatReport.monteCarlo.hasCashFluctuation).toBe(false);
    const flatEnd = flatReport.monteCarlo.series[flatReport.monteCarlo.series.length - 1];
    expect(D(flatEnd.p90Cash ?? '0').minus(D(flatEnd.p10Cash ?? '0')).abs().toNumber()).toBeCloseTo(0, 1);

    // Add ±15% monthly fluctuation on salary -> hasCashFluctuation = true and p90Cash > p50Cash > p10Cash
    const fluctEntries = noInvestEntries.map((e) =>
      e.kind === 'income'
        ? {
            ...e,
            payload: {
              ...(e.payload as unknown as Record<string, unknown>),
              fluctuationPct: '15',
            } as unknown as typeof e.payload,
          }
        : e,
    );
    const fluctReport = runMonteCarloAndStressTest(seed.ledger, seed.prePeriod, fluctEntries, {
      simulations: 300,
    });
    expect(fluctReport.monteCarlo.hasCashFluctuation).toBe(true);
    const fluctEnd = fluctReport.monteCarlo.series[fluctReport.monteCarlo.series.length - 1];
    expect(D(fluctEnd.p90Cash ?? '0').gt(D(fluctEnd.p50Cash ?? '0'))).toBe(true);
    expect(D(fluctEnd.p50Cash ?? '0').gt(D(fluctEnd.p10Cash ?? '0'))).toBe(true);
    expect(D(fluctEnd.p90Cash ?? '0').minus(D(fluctEnd.p10Cash ?? '0')).gt(1000)).toBe(true);
  });

  it('safely evaluates Decimal four-operation money expressions and extracts inline math from quick-log text', () => {
    expect(evaluateMoneyExpression('900+300+200')?.formatted).toBe('1400');
    expect(evaluateMoneyExpression('2800+650*2')?.formatted).toBe('4100');
    expect(evaluateMoneyExpression('(1200+600)/3')?.formatted).toBe('600');
    expect(evaluateMoneyExpression('15000×0.85')?.formatted).toBe('12750');
    expect(evaluateMoneyExpression('360÷4')?.formatted).toBe('90');
    expect(evaluateMoneyExpression('0.1+0.2')?.formatted).toBe('0.3');
    expect(evaluateMoneyExpression('100/3')?.formatted).toBe('33.33');
    expect(evaluateMoneyExpression('3x50+25')?.formatted).toBe('175');
    expect(evaluateMoneyExpression('100/0')).toBeNull();
    expect(evaluateMoneyExpression('100+')).toBeNull();
    expect(evaluateMoneyExpression('100-500')).toBeNull();
    expect(evaluateMoneyExpression('100-500', { allowNegative: true })?.formatted).toBe('-400');

    const meal = extractInlineMoneyMath('午饭 18+12');
    expect(meal?.evaluated.formatted).toBe('30');
    expect(meal?.evaluated.hadExpression).toBe(true);
    expect(meal?.remainingText).toBe('午饭');

    const aa = extractInlineMoneyMath('聚餐 360/4 刷卡');
    expect(aa?.evaluated.formatted).toBe('90');
    expect(aa?.remainingText).toBe('聚餐 刷卡');

    const groceries = extractInlineMoneyMath('买菜 23.5+14.8+9');
    expect(groceries?.evaluated.formatted).toBe('47.3');
    expect(groceries?.remainingText).toBe('买菜');
  });

  it('excludes annual/quarterly entries from monthly daily budget, distinguishes pre-period vs monthly mode, avoids Jan 1-4 double counting, and computes exact age labels', () => {
    const seed = createSeedBundle('seed-preperiod-daily', 'u1');
    // Add an annual gift with subKind='living' and annual commute with subKind='commute'
    const entriesWithAnnual = [
      ...seed.entries,
      {
        ...seed.entries[0],
        id: 'annual-gift',
        code: 'annual_gift',
        kind: 'recurring' as const,
        name: '纪念日礼物',
        isActive: true,
        payload: {
          subKind: 'living' as const,
          amount: '2400',
          frequency: 'yearly' as const,
          dayOfMonth: 15,
          chargeMonth: 11,
          startMonth: null,
          endMonth: null,
        },
      },
      {
        ...seed.entries[0],
        id: 'annual-trip',
        code: 'annual_trip',
        kind: 'recurring' as const,
        name: '春节往返',
        isActive: true,
        payload: {
          subKind: 'commute' as const,
          amount: '1200',
          frequency: 'yearly' as const,
          dayOfMonth: 15,
          chargeMonth: 1,
          startMonth: null,
          endMonth: null,
        },
      },
    ];

    const preZero = { ...seed.prePeriod, actualSpent: '0' }; // 2026-12-25 -> 2027-01-05
    const testLedger = {
      ...seed.ledger,
      birthDate: '1998-07-14',
      cashAdvanceConfig: {
        ...seed.ledger.cashAdvanceConfig,
        enabled: false,
      },
      dailyExpenses: [
        {
          id: 'p1',
          date: '2026-12-30',
          amount: '53.56',
          category: 'food' as const,
          payMethod: 'cash' as const,
          note: '午饭/地铁',
          createdAt: '2026-12-30T10:00:00Z',
        },
        {
          id: 'p2',
          date: '2027-01-02',
          amount: '46.44',
          category: 'transport' as const,
          payMethod: 'cash' as const,
          note: '元旦地铁',
          createdAt: '2027-01-02T10:00:00Z',
        },
        {
          id: 'm1',
          date: '2027-01-10',
          amount: '1500',
          category: 'food' as const,
          payMethod: 'cash' as const,
          note: '正式月餐饮',
          createdAt: '2027-01-10T10:00:00Z',
        },
      ],
    };

    // 1. Pre-period summary: excludes annual gifts, mode='pre_period', budget='0.00', regularMonthlyBudget='1400.00', includes both 12-30 & 01-02 (= 100.00)
    const preSummary = computeMonthlyDailyBudgetSummary(
      testLedger,
      entriesWithAnnual,
      '2026-12',
      '2026-12-30',
      preZero,
    );
    expect(preSummary.mode).toBe('pre_period');
    expect(preSummary.budgetMonthly).toBe('0.00');
    expect(preSummary.regularMonthlyBudget).toBe('1400.00');
    expect(preSummary.spentThisMonth).toBe('100.00');
    expect(preSummary.cashOverspend).toBe('100.00');

    // 2. Formal Month 1 summary (2027-01): ignores 2027-01-02 (belongs to pre-period) & excludes annual gifts -> budget 1400, spent 1500, overspend 100!
    const janSummary = computeMonthlyDailyBudgetSummary(
      testLedger,
      entriesWithAnnual,
      '2027-01',
      '2027-01-10',
      preZero,
    );
    expect(janSummary.mode).toBe('monthly');
    expect(janSummary.budgetMonthly).toBe('1400.00');
    expect(janSummary.spentThisMonth).toBe('1500.00');
    expect(janSummary.overspend).toBe('100.00');

    // 3. Engine calculation must NOT double-count 2027-01-02 across PRE and 2027-01!
    const baseNoDaily = calculateCashflow(
      { ...testLedger, dailyExpenses: [] },
      preZero,
      entriesWithAnnual,
    );
    const withDaily = calculateCashflow(testLedger, preZero, entriesWithAnnual);
    expect(withDaily.identityCheck.passed).toBe(true);
    // Pre-period loses exact 100.00; Period 1 loses exact 100.00 more (total 200.00, NOT 246.44!)
    expect(
      D(baseNoDaily.monthlyViews[0].closingBalance)
        .minus(D(withDaily.monthlyViews[0].closingBalance))
        .toNumber(),
    ).toBeCloseTo(100, 2);
    expect(
      D(baseNoDaily.monthlyViews[1].closingBalance)
        .minus(D(withDaily.monthlyViews[1].closingBalance))
        .toNumber(),
    ).toBeCloseTo(200, 2);

    // 4. Exact age-at-date & chart period label formatting
    expect(computeAgeAtDate('1998-07-14', '2026-12-30')).toBe(28);
    expect(computeAgeAtMonthKey('1998-07-14', '2035-06')).toBe(36);
    expect(computeAgeAtMonthKey('1998-07-14', '2035-07')).toBe(37);
    expect(computeAgeAtMonthKey('1998-07-14', '2035-12')).toBe(37);
    expect(computeAgeAtMonthKey(null, '2035-12')).toBeNull();
    expect(formatPeriodLabelWithAge('第 108 月 (2035-12)', '2035-12', '1998-07-14')).toBe(
      '第 108 月 (2035-12 · 37岁)',
    );
    expect(formatPeriodLabelWithAge('过渡期 (12-25–01-04)', 'PRE', '1998-07-14', '2026-12-30')).toBe(
      '过渡期 (12-25–01-04 · 28岁)',
    );
    expect(formatPeriodLabelWithAge('第 108 月 (2035-12)', '2035-12', null)).toBe(
      '第 108 月 (2035-12)',
    );
  });
});
