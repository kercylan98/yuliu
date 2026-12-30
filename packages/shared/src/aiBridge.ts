import { computeSurvivalSalaryFloor, evaluateCareerShockScenario } from './careerShield.js';
import { D, toMoney2 } from './decimal.js';
import {
  addMonths,
  calculateCashflow,
  computeFinancingEffectiveAprPct,
  computeFinancingMonthlyPayment,
  formatIsoDate,
  getEffectiveRecurringAmount,
  makeMonthDate,
  toMonthKey,
} from './engine.js';
import { analyzeDebtPayoffRoadmap, auditLedgerHealth } from './ledgerInsights.js';
import { evaluateAllPlanGroupsImpact } from './planGroups.js';
import { computeAutoKillLine } from './rescue.js';
import { computeAgeFromBirthDate, computeLedgerGlobalSnapshot } from './retirementEngine.js';
import type {
  Entry,
  EntryKind,
  FinancingPayload,
  IncomePayload,
  InvestmentPayload,
  Ledger,
  LiabilityPayload,
  OneoffPayload,
  PlanGroup,
  PlanGroupColor,
  PrePeriod,
  RecurringPayload,
  ReservePayload,
} from './types.js';
import { analyzeResignationWindow } from './wealthPlanner.js';

export type AiCopilotMode = 'advisor' | 'builder';
export type AiLanguageCode = 'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP' | 'ko-KR';

export interface AiContextEntryItem {
  entryId: string;
  kind: EntryKind;
  name: string;
  isActive: boolean;
  groupId: string | null;
  branchMode: 'certain' | 'choice' | 'probability';
  probabilityPct?: number;
  summary: string;
}

export interface AiContextSnapshot {
  ledgerName: string;
  startDate: string;
  birthDate: string | null;
  currentAge: number | null;
  paydayDay: number;
  horizonMonths: number;
  startingCash: string;
  prePeriodEndDate: string;
  prePeriodSpend: string | null;
  emergencyReserve: string | null;
  identityCheckPassed: boolean;
  metrics: {
    globalMinAvailableBuffer: string;
    globalMinAvailableDate: string;
    firstNegativeDate: string | null;
    finalBalance: string;
    finalNetWorth: string;
    finalInvestmentValue: string;
    finalPensionBalance: string;
    monthlySurvivalKillLine: string;
    currentMonthlyIncome: string;
    currentSurvivalFloor: string;
    postDebtSurvivalFloor: string;
    currentFloorRatioPct: number | null;
    postDebtFloorRatioPct: number | null;
    debtFreeMonthKey: string | null;
    canResignNow3m: boolean;
    earliestSafeResignMonth: string | null;
    earliestSafeResignAge: number | null;
    layoff6mRunwayDays: number;
    layoff6mSurvives: boolean;
    layoff6mHemorrhageKitExtraDays: number;
    payCut30Survives: boolean;
    payCut30RunwayDays: number;
    safeStopWorkAge: number | null;
    healthScore: number;
  };
  healthIssues: Array<{ title: string; detail: string }>;
  debtRoadmap: Array<{
    entryId: string;
    name: string;
    effectiveAprPct: string | null;
    monthlyPayment: string;
    remainingPeriods: number;
    earliestSafePayoffMonth: string | null;
    earliestSafeInterestSaved: string | null;
  }>;
  planGroups: Array<{
    id: string;
    name: string;
    enabled: boolean;
    entryCount: number;
    netWorthDelta: string | null;
    minCashDelta: string | null;
    breachesKillLine: boolean;
  }>;
  entries: AiContextEntryItem[];
}

function summarizeEntryForAi(entry: Entry, maskSensitive: boolean): string {
  const p = entry.payload as unknown as Record<string, unknown>;
  if (entry.kind === 'income') {
    const ip = entry.payload as IncomePayload;
    const freq = ip.frequency ?? 'monthly';
    const amt = toMoney2(ip.amount ?? '0');
    const range = ip.fluctuationPct ? ` (±${ip.fluctuationPct}%)` : '';
    const bounds = [ip.startMonth ? `from ${ip.startMonth}` : '', ip.endMonth ? `to ${ip.endMonth}` : '']
      .filter(Boolean)
      .join(' ');
    const when =
      freq === 'once'
        ? ip.date || ''
        : freq === 'yearly'
          ? `yearly M${ip.payMonth ?? 12} D${ip.dayOfMonth ?? 5}`
          : freq === 'quarterly'
            ? `quarterly anchorM${ip.payMonth ?? 1} D${ip.dayOfMonth ?? 5}`
            : `${freq} D${ip.dayOfMonth ?? 5}`;
    return `${ip.subKind ?? 'salary'} ${amt}${range} [${when}${bounds ? ` ${bounds}` : ''}]`;
  }
  if (entry.kind === 'recurring') {
    const rp = entry.payload as RecurringPayload;
    const amt = toMoney2(getEffectiveRecurringAmount(rp));
    const freq = rp.frequency ?? 'monthly';
    const bounds = [rp.startMonth ? `from ${rp.startMonth}` : '', rp.endMonth ? `to ${rp.endMonth}` : '']
      .filter(Boolean)
      .join(' ');
    const when =
      freq === 'yearly'
        ? `yearly M${rp.chargeMonth ?? 1} D${rp.dayOfMonth}`
        : freq === 'quarterly'
          ? `quarterly anchorM${rp.chargeMonth ?? 1} D${rp.dayOfMonth}`
          : `${freq} D${rp.dayOfMonth}`;
    return `${rp.subKind} ${amt} [${when}${bounds ? ` ${bounds}` : ''}]`;
  }
  if (entry.kind === 'liability') {
    const lp = entry.payload as LiabilityPayload;
    const inst = !maskSensitive && lp.institution ? ` (${lp.institution})` : '';
    const apr = lp.annualRatePct ? ` APR ${lp.annualRatePct}%` : '';
    return `${toMoney2(lp.monthly ?? '0')}/mo × ${lp.remainingPeriods ?? 0}p from ${lp.startMonth} D${lp.dayOfMonth}${apr}${inst}`;
  }
  if (entry.kind === 'financing') {
    const fp = entry.payload as FinancingPayload;
    const mp = toMoney2(computeFinancingMonthlyPayment(fp));
    const effApr = computeFinancingEffectiveAprPct(fp);
    const settle = fp.plannedSettlementMonth ? ` earlySettle:${fp.plannedSettlementMonth}` : '';
    return `principal ${toMoney2(fp.principal ?? '0')}, ${mp}/mo × ${fp.periods ?? 0}p, effAPR ${effApr ?? '0'}%, firstPay ${fp.firstPaymentMonth}${settle}`;
  }
  if (entry.kind === 'oneoff') {
    const op = entry.payload as OneoffPayload;
    const card = op.useCreditCard ? ` creditCard->${op.creditCardRepayMonth ?? ''}` : '';
    return `${op.subKind} ${toMoney2(op.amount ?? '0')} on ${op.date}${card}`;
  }
  if (entry.kind === 'investment') {
    const inv = entry.payload as InvestmentPayload;
    const cat = inv.assetCategory ?? 'general';
    const mode = inv.contributionMode ?? 'fixed';
    const contrib =
      mode === 'surplus_pct'
        ? `${inv.surplusPct ?? '0'}% monthly surplus`
        : mode === 'excess_cash_pct'
          ? `${inv.surplusPct ?? '0'}% excess cash`
          : `${toMoney2(inv.amount ?? '0')}/${inv.frequency}`;
    const bounds = [inv.startMonth ? `from ${inv.startMonth}` : '', inv.endMonth ? `to ${inv.endMonth}` : '']
      .filter(Boolean)
      .join(' ');
    const init = inv.initialPrincipal && D(inv.initialPrincipal).gt(0) ? ` init ${toMoney2(inv.initialPrincipal)}` : '';
    return `${cat} ${contrib}, return ${inv.returnRate}%/${inv.returnRatePeriod}${init}${bounds ? ` [${bounds}]` : ''}`;
  }
  if (entry.kind === 'reserve') {
    const rv = entry.payload as ReservePayload;
    return `emergency reserve ${toMoney2(rv.amount ?? '0')} checkFrom ${rv.checkFrom}`;
  }
  return JSON.stringify(p).slice(0, 120);
}

function formatBoundsZh(startMonth?: string | null, endMonth?: string | null): string {
  if (startMonth && endMonth) return `（${startMonth} 至 ${endMonth}）`;
  if (startMonth) return `（${startMonth} 起）`;
  if (endMonth) return `（至 ${endMonth}）`;
  return '';
}

function formatEntryActionDetail(entry: Entry): string {
  if (entry.kind === 'income') {
    const ip = entry.payload as IncomePayload;
    const amt = toMoney2(ip.amount ?? '0');
    const freq = ip.frequency ?? 'monthly';
    const bounds = formatBoundsZh(ip.startMonth, ip.endMonth);
    if (freq === 'once') return `单笔入账 ${ip.date || ''} · +¥${amt}`;
    if (freq === 'yearly') return `每年 ${ip.payMonth ?? 12} 月 ${ip.dayOfMonth ?? 5} 日 · +¥${amt}${bounds}`;
    if (freq === 'quarterly') return `每季 ${ip.dayOfMonth ?? 5} 日 · +¥${amt}${bounds}`;
    return `每月 ${ip.dayOfMonth ?? 5} 日 · +¥${amt}${bounds}`;
  }
  if (entry.kind === 'recurring') {
    const rp = entry.payload as RecurringPayload;
    const amt = toMoney2(getEffectiveRecurringAmount(rp));
    const freq = rp.frequency ?? 'monthly';
    const bounds = formatBoundsZh(rp.startMonth, rp.endMonth);
    if (freq === 'yearly') return `每年 ${rp.chargeMonth ?? 1} 月 ${rp.dayOfMonth} 日 · ¥${amt}${bounds}`;
    if (freq === 'quarterly') return `每季 ${rp.dayOfMonth} 日 · ¥${amt}${bounds}`;
    return `每月 ${rp.dayOfMonth} 日 · ¥${amt}${bounds}`;
  }
  if (entry.kind === 'liability') {
    const lp = entry.payload as LiabilityPayload;
    const apr = lp.annualRatePct ? ` · 年化 ${lp.annualRatePct}%` : '';
    return `分期 ¥${toMoney2(lp.monthly ?? '0')}/月 × ${lp.remainingPeriods ?? 0} 期（${lp.startMonth} 起）${apr}`;
  }
  if (entry.kind === 'financing') {
    const fp = entry.payload as FinancingPayload;
    const mp = toMoney2(computeFinancingMonthlyPayment(fp));
    return `借贷本金 ¥${toMoney2(fp.principal ?? '0')} · 月供 ¥${mp} × ${fp.periods ?? 0} 期`;
  }
  if (entry.kind === 'oneoff') {
    const op = entry.payload as OneoffPayload;
    const card = op.useCreditCard ? ` · 刷卡(${op.creditCardRepayMonth ?? ''}还)` : '';
    return `单笔支出 ${op.date} · ¥${toMoney2(op.amount ?? '0')}${card}`;
  }
  if (entry.kind === 'investment') {
    const inv = entry.payload as InvestmentPayload;
    const mode = inv.contributionMode ?? 'fixed';
    const contrib =
      mode === 'surplus_pct'
        ? `月结余 ${inv.surplusPct ?? '0'}%`
        : mode === 'excess_cash_pct'
          ? `超额现金 ${inv.surplusPct ?? '0'}%`
          : `¥${toMoney2(inv.amount ?? '0')}/${inv.frequency === 'yearly' ? '年' : '月'}`;
    const bounds = formatBoundsZh(inv.startMonth, inv.endMonth);
    return `定投 ${contrib} · 收益 ${inv.returnRate}%/${inv.returnRatePeriod === 'monthly' ? '月' : '年'}${bounds}`;
  }
  if (entry.kind === 'reserve') {
    const rv = entry.payload as ReservePayload;
    return `应急备用金 ¥${toMoney2(rv.amount ?? '0')}`;
  }
  return summarizeEntryForAi(entry, false);
}

export function buildLedgerAiContextSnapshot(
  ledger: Ledger,
  prePeriod: PrePeriod,
  entries: Entry[],
  opts?: { maskSensitiveNotes?: boolean },
): AiContextSnapshot {
  const maskSensitive = opts?.maskSensitiveNotes ?? true;
  const calc = calculateCashflow(ledger, prePeriod, entries);
  const debtRoadmap = analyzeDebtPayoffRoadmap(ledger, prePeriod, entries, calc);
  const health = auditLedgerHealth(ledger, prePeriod, entries, calc, debtRoadmap);
  const survivalFloor = computeSurvivalSalaryFloor(ledger, prePeriod, entries, calc);
  const killLine = computeAutoKillLine(entries, calc.monthlyViews, ledger.liquidityPool);
  const firstMonthKey = toMonthKey(prePeriod.endDate);

  const layoff6m = evaluateCareerShockScenario(ledger, prePeriod, entries, {
    kind: 'layoff',
    startMonth: firstMonthKey,
    gapMonths: 6,
    severanceAmount: survivalFloor.currentMonthlyIncome,
    unemploymentBenefitMonthly: '1800',
    unemploymentBenefitMonths: 6,
    selfPaySocialMonthly: '1000',
    cutLivingPct: 20,
    pauseInvestments: true,
  });

  const payCut30 = evaluateCareerShockScenario(ledger, prePeriod, entries, {
    kind: 'pay_cut',
    startMonth: firstMonthKey,
    payCutPct: 30,
    cutLivingPct: 10,
    pauseInvestments: false,
  });

  const resignation = analyzeResignationWindow(ledger, prePeriod, entries, {
    gapMonths: 3,
    severanceAmount: '0',
    cutLivingPct: 15,
    pauseInvestments: true,
  });

  const retireSnap = computeLedgerGlobalSnapshot(
    ledger,
    prePeriod,
    entries,
    calc.monthlyViews,
    calc.summary.globalMinBalance,
    calc.summary.firstNegativeDate,
  );
  const pgAnalysis = evaluateAllPlanGroupsImpact(ledger, prePeriod, entries);
  const pgById = new Map(pgAnalysis.perGroup.map((g) => [g.groupId, g]));

  const reserveEntry = entries.find((e) => e.isActive && e.kind === 'reserve');
  const reserveAmt = reserveEntry ? (reserveEntry.payload as ReservePayload).amount : null;
  const currentAge = ledger.birthDate ? computeAgeFromBirthDate(ledger.birthDate, ledger.startDate) : null;
  const lastMv = calc.monthlyViews[calc.monthlyViews.length - 1];

  return {
    ledgerName: maskSensitive ? '个人现金流账本' : ledger.name,
    startDate: ledger.startDate,
    birthDate: ledger.birthDate ?? null,
    currentAge,
    paydayDay: ledger.paydayDay,
    horizonMonths: ledger.horizonMonths,
    startingCash: toMoney2(ledger.startingCash || '0'),
    prePeriodEndDate: prePeriod.endDate,
    prePeriodSpend: prePeriod.actualSpent,
    emergencyReserve: reserveAmt,
    identityCheckPassed: calc.identityCheck.passed,
    metrics: {
      globalMinAvailableBuffer: toMoney2(calc.summary.globalMinAvailableBuffer),
      globalMinAvailableDate: calc.summary.globalMinDate,
      firstNegativeDate: calc.summary.firstNegativeDate,
      finalBalance: toMoney2(calc.summary.finalBalance),
      finalNetWorth: toMoney2(calc.summary.finalNetWorth ?? calc.summary.finalBalance),
      finalInvestmentValue: toMoney2(lastMv?.endingInvestmentBalance ?? '0'),
      finalPensionBalance: toMoney2(lastMv?.endingPensionBalance ?? '0'),
      monthlySurvivalKillLine: toMoney2(killLine.killLineAmount),
      currentMonthlyIncome: toMoney2(survivalFloor.currentMonthlyIncome),
      currentSurvivalFloor: toMoney2(survivalFloor.currentSurvivalFloor),
      postDebtSurvivalFloor: toMoney2(survivalFloor.postDebtSurvivalFloor),
      currentFloorRatioPct: survivalFloor.currentFloorRatioPct,
      postDebtFloorRatioPct: survivalFloor.postDebtFloorRatioPct,
      debtFreeMonthKey: survivalFloor.debtFreeMonthKey,
      canResignNow3m: resignation.canResignNow,
      earliestSafeResignMonth: resignation.earliestSafeMonthKey,
      earliestSafeResignAge: resignation.earliestSafeAge,
      layoff6mRunwayDays: layoff6m.runwayDays,
      layoff6mSurvives: layoff6m.survivesWithoutGap,
      layoff6mHemorrhageKitExtraDays: layoff6m.hemorrhageKitExtraDays,
      payCut30Survives: payCut30.survivesWithoutGap,
      payCut30RunwayDays: payCut30.runwayDays,
      safeStopWorkAge: retireSnap.retirement.reversePlan.earliestSafeRetireAge ?? null,
      healthScore: health.score,
    },
    healthIssues: health.issues.map((i) => ({ title: i.title, detail: i.detail })),
    debtRoadmap: debtRoadmap.items.map((d) => ({
      entryId: d.entryId,
      name: d.name,
      effectiveAprPct: d.effectiveAprPct,
      monthlyPayment: d.monthlyPayment,
      remainingPeriods: d.remainingPeriods,
      earliestSafePayoffMonth: d.earliestSafePayoffMonth,
      earliestSafeInterestSaved: d.earliestSafeInterestSaved,
    })),
    planGroups: (ledger.planGroups ?? []).map((pg) => {
      const impact = pgById.get(pg.id);
      return {
        id: pg.id,
        name: pg.name,
        enabled: pg.enabled,
        entryCount: impact?.entryCount ?? entries.filter((e) => e.groupId === pg.id).length,
        netWorthDelta: impact?.finalNetWorthDelta ?? null,
        minCashDelta: impact?.minCashDelta ?? null,
        breachesKillLine: impact?.breachesCashGapWithGroup ?? false,
      };
    }),
    entries: entries
      .filter((e) => e.kind !== 'reserve')
      .map((e) => ({
        entryId: e.id,
        kind: e.kind,
        name: maskSensitive ? e.name : e.name,
        isActive: e.isActive,
        groupId: e.groupId ?? null,
        branchMode: e.branchMode ?? (e.probability !== undefined && e.probability < 100 ? 'probability' : 'certain'),
        probabilityPct: e.probability,
        summary: summarizeEntryForAi(e, maskSensitive),
      })),
  };
}

export function formatAiContextForPrompt(snapshot: AiContextSnapshot): string {
  const m = snapshot.metrics;
  const lines: string[] = [
    `# Yuliu Exact Engine Ground-Truth Snapshot (100% decimal.js verified)`,
    `- Ledger: ${snapshot.ledgerName} | Start: ${snapshot.startDate} | Payday: Day ${snapshot.paydayDay} | Horizon: ${snapshot.horizonMonths} months | Age: ${snapshot.currentAge ?? 'unset'}`,
    `- Starting Cash: ${snapshot.startingCash} | Pre-Period (${snapshot.startDate}..${snapshot.prePeriodEndDate}) Budget: ${snapshot.prePeriodSpend ?? '0'} | Emergency Reserve: ${snapshot.emergencyReserve ?? 'unset'}`,
    `- Accounting Identity Check: ${snapshot.identityCheckPassed ? 'PASSED' : 'FAILED'}`,
    ``,
    `## Key Exact Forecast Metrics`,
    `- Global Tightest Available Buffer: ${m.globalMinAvailableBuffer} on ${m.globalMinAvailableDate} | First Negative Date: ${m.firstNegativeDate ?? 'None (100% solvent)'}`,
    `- Ending Cash: ${m.finalBalance} | Ending Net Worth: ${m.finalNetWorth} | Ending Investment: ${m.finalInvestmentValue} | Ending Pension: ${m.finalPensionBalance}`,
    `- Monthly Survival Kill-Line: ${m.monthlySurvivalKillLine}`,
    `- Current Monthly Income: ${m.currentMonthlyIncome} | Current Survival Salary Floor: ${m.currentSurvivalFloor} (${m.currentFloorRatioPct ?? '--'}%) | Post-Debt Survival Floor: ${m.postDebtSurvivalFloor} (${m.postDebtFloorRatioPct ?? '--'}%) | Debt-Free Month: ${m.debtFreeMonthKey ?? 'N/A'}`,
    `- 3-Month Gap Safe Resignation: ${m.canResignNow3m ? 'Safe RIGHT NOW' : m.earliestSafeResignMonth ? `Earliest ${m.earliestSafeResignMonth} (Age ${m.earliestSafeResignAge ?? '--'})` : 'Not yet safe in horizon'}`,
    `- 6-Month Layoff Shock (with N+1 + UI + Lean Kit): ${m.layoff6mSurvives ? 'Survives solvent' : `Runway ${m.layoff6mRunwayDays} days`} (Lean kit adds +${m.layoff6mHemorrhageKitExtraDays} days)`,
    `- Permanent -30% Pay Cut Stress: ${m.payCut30Survives ? 'Survives solvent' : `Runway ${m.payCut30RunwayDays} days`}`,
    `- Safe Stop-Work Age Estimate: ${m.safeStopWorkAge ?? 'N/A'} | Ledger Health Score: ${m.healthScore}/100`,
  ];

  if (snapshot.healthIssues.length > 0) {
    lines.push(``, `## Auto-Detected Health Issues`);
    for (const iss of snapshot.healthIssues) {
      lines.push(`- ${iss.title}: ${iss.detail}`);
    }
  }

  if (snapshot.debtRoadmap.length > 0) {
    lines.push(``, `## Active Debt Roadmap (Use exact entryId for early settlement)`);
    for (const d of snapshot.debtRoadmap) {
      lines.push(
        `- [${d.entryId}] ${d.name}: ${d.monthlyPayment}/mo × ${d.remainingPeriods}p, APR ${d.effectiveAprPct ?? '0'}%, Earliest Safe Payoff: ${d.earliestSafePayoffMonth ?? 'N/A'} (Saves ${d.earliestSafeInterestSaved ?? '0'})`,
      );
    }
  }

  if (snapshot.planGroups.length > 0) {
    lines.push(``, `## Overlay Plan Groups`);
    for (const pg of snapshot.planGroups) {
      lines.push(
        `- [${pg.id}] ${pg.name} (${pg.enabled ? 'ON' : 'OFF'}, ${pg.entryCount} entries) | NetWorth Δ: ${pg.netWorthDelta ?? '0'} | MinCash Δ: ${pg.minCashDelta ?? '0'} | Breaches Kill-Line: ${pg.breachesKillLine ? 'YES' : 'No'}`,
      );
    }
  }

  lines.push(``, `## Complete Ledger Entries (Use exact entryId when mutating)`);
  for (const e of snapshot.entries) {
    const status = e.isActive ? 'ACTIVE' : 'PAUSED';
    const grp = e.groupId ? ` group:${e.groupId}` : '';
    const prob = e.branchMode !== 'certain' ? ` branch:${e.branchMode}(${e.probabilityPct ?? 50}%)` : '';
    lines.push(`- [${e.entryId}] (${e.kind}, ${status}${grp}${prob}) ${e.name}: ${e.summary}`);
  }

  return lines.join('\n');
}

const LANG_REPLY_INSTRUCTION: Record<AiLanguageCode, string> = {
  'zh-CN': '请始终使用自然、清晰、温暖且理性的简体中文回复。',
  'zh-TW': '請始終使用自然、清晰、溫暖且理性的繁體中文回覆。',
  'en-US': 'Always respond in clear, warm, objective English.',
  'ja-JP': '常に自然で分かりやすく、客観的かつ丁寧な日本語で回答してください。',
  'ko-KR': '항상 자연스럽고 명확하며 객관적이고 따뜻한 한국어로 답변해 주세요.',
};

export function buildAiCopilotSystemPrompt(params: {
  mode: AiCopilotMode;
  lang: AiLanguageCode;
  todayIso: string;
  snapshot: AiContextSnapshot | null;
}): string {
  const { mode, lang, todayIso, snapshot } = params;
  const langRule = LANG_REPLY_INSTRUCTION[lang] ?? LANG_REPLY_INSTRUCTION['zh-CN'];

  const hasExistingSnapshot = Boolean(snapshot);
  const actionMode = hasExistingSnapshot ? 'mutate_ledger' : 'create_ledger';

  const ledgerDraftSnippet = hasExistingSnapshot
    ? ''
    : `  "ledgerDraft": {
    "name": "My Cashflow Ledger",
    "startDate": "${todayIso}",
    "birthDate": "1998-05-01",
    "startingCash": "15000",
    "paydayDay": 5,
    "horizonMonths": 36,
    "reserveAmount": "10000",
    "prePeriodSpend": "1200"
  },
`;

  const actionSchemaDoc = `
## Executable Yuliu Action Protocol (CRITICAL)
Whenever you are ready to create a baseline ledger OR propose concrete changes/optimizations/additions to the user's ledger or draft, append ONE fenced JSON block tagged \`\`\`yuliu-actions at the end of your reply. The app validates it and runs an exact decimal.js dry-run preview before asking the user to click Apply!

Supported JSON shape:
\`\`\`yuliu-actions
{
  "summary": "Short human summary of this draft or incremental refinement",
  "mode": "${actionMode}",
${ledgerDraftSnippet}  "actions": [
    { "type": "update_ledger_baseline", "startingCash": "20000", "paydayDay": 5, "horizonMonths": 60, "birthDate": "1998-05-01" },
    { "type": "set_reserve", "amount": "12000" },
    { "type": "set_pre_period_spend", "amount": "1200" },
    { "type": "create_plan_group", "id": "grp_opt", "name": "Optimization Pack", "color": "teal" },
    {
      "type": "add_entry",
      "kind": "income" | "recurring" | "liability" | "oneoff" | "financing" | "investment",
      "name": "Entry Name",
      "groupId": null,
      "branchMode": "certain" | "choice" | "probability",
      "probabilityPct": 100,
      "payload": {}
    },
    { "type": "update_entry", "entryId": "EXACT_ENTRY_ID", "name": "Optional New Name", "isActive": true, "payloadPatch": {} },
    { "type": "toggle_entry", "entryId": "EXACT_ENTRY_ID", "isActive": false },
    { "type": "delete_entry", "entryId": "EXACT_ENTRY_ID" },
    { "type": "set_early_settlement", "entryId": "EXACT_FINANCING_ID", "targetMonth": "2027-08" }
  ]
}
\`\`\`

Payload fields by \`kind\`:
- \`income\`: \`{ "subKind": "salary"|"bonus"|"side_income"|"other", "amount": "12000", "frequency": "monthly"|"quarterly"|"yearly"|"once", "dayOfMonth": 5, "payMonth": 12, "startMonth": "YYYY-MM", "endMonth": "YYYY-MM", "date": "YYYY-MM-DD" }\`
- \`recurring\`: \`{ "subKind": "rent"|"living"|"commute"|"other", "amount": "2800", "frequency": "monthly"|"quarterly"|"yearly", "chargeMonth": 1, "dayOfMonth": 5, "startMonth": "YYYY-MM", "endMonth": "YYYY-MM" }\`
  - \`chargeMonth\` is the month of year (1–12) when \`frequency === "yearly"\` (e.g., \`1\` for January Spring Festival), or anchor month (1–3) when \`frequency === "quarterly"\`.
- \`liability\`: \`{ "monthly": "1500", "remainingPeriods": 12, "startMonth": "YYYY-MM", "dayOfMonth": 5, "annualRatePct": "4.2", "institution": "Bank" }\`
- \`financing\`: \`{ "principal": "20000", "periods": 12, "annualInterestRate": "12.0", "repaymentMethod": "equal_installment", "drawdownDate": "${todayIso}", "firstPaymentMonth": "YYYY-MM", "paymentDayOfMonth": 5 }\`
- \`oneoff\`: \`{ "subKind": "bill"|"transport"|"red_envelope"|"other", "amount": "3000", "date": "YYYY-MM-DD", "useCreditCard": false }\`
- \`investment\`: \`{ "assetCategory": "general"|"pension"|"provident_fund", "contributionMode": "fixed"|"surplus_pct"|"excess_cash_pct", "amount": "2000", "surplusPct": "40", "frequency": "monthly"|"yearly", "dayOfMonth": 10, "startMonth": "YYYY-MM", "endMonth": "YYYY-MM", "returnRate": "6", "returnRatePeriod": "annual", "initialPrincipal": "0", "pauseWhenBelowReserve": true }\`

CRITICAL Modeling & Action Rules:
- **NEVER split yearly or quarterly repeating expenses/incomes into multiple separate \`oneoff\` entries by year!** (e.g., Spring Festival travel, annual red envelopes, holiday gifts, yearly insurance, car maintenance, annual bonus, quarterly property fees). ALWAYS create **ONE single \`recurring\` (or \`income\`) entry** with \`"frequency": "yearly"\` (or \`"quarterly"\`), \`"chargeMonth": 1..12\` (or \`"payMonth"\`), \`"dayOfMonth": 1..31\`, and optional \`"startMonth"\` / \`"endMonth"\`. Reserve \`oneoff\` strictly for genuinely single non-repeating events.
- Only emit \`\`\`yuliu-actions when you have concrete numbers to create or change (do NOT emit an empty block while still asking initial interview questions).
- ${
    hasExistingSnapshot
      ? 'An active ledger/draft ALREADY exists in the Ground-Truth Snapshot above! ALWAYS emit `"mode": "mutate_ledger"` with ONLY incremental changes/additions/deletions (referencing exact `entryId`s when modifying or deleting existing items). Do NOT emit `ledgerDraft` or re-add entries that already exist — the app automatically merges your incremental actions onto the existing state.'
      : 'No draft exists yet. Emit `"mode": "create_ledger"` with a complete `ledgerDraft` + all initial `add_entry` actions.'
  }
- All monetary amounts must be plain positive numeric strings (no currency symbols or commas).
- Today's date is ${todayIso}.
`;

  const charterRule = `You are the local AI Financial Modeling Copilot built into "Yuliu (预流)".
Core Charter (Non-Negotiable):
1. NEVER recommend loans, credit-card cash advances, investment products/stocks/funds, or paid financial courses.
2. NEVER sell anxiety or lecture the user. Be calm, empathetic, objective, and math-grounded.
3. Trust the exact decimal.js metrics provided in the Ground-Truth Snapshot — NEVER hallucinate or contradict those calculated dates/amounts.
4. ${langRule}`;

  if (mode === 'builder') {
    if (snapshot) {
      return `${charterRule}

## Mode: Multi-Turn Conversational Ledger Builder — Refining Active Draft (对话式建账 · 持续迭代草稿)
You ALREADY created a live accumulated Builder Draft in earlier turns, and its exact decimal.js Ground-Truth Snapshot is shown below.
- Use the exact calculated metrics below (lowest available cash, 5-year/ending net worth, survival floor, debt-free month) to give direct, honest feedback on the user's goals and questions right now.
- Whenever the user adds new items, corrects amounts/dates, changes transition-period spend, or adjusts goals, emit ONLY incremental \`"mode": "mutate_ledger"\` actions in \`\`\`yuliu-actions (referencing exact \`entryId\`s when editing/deleting existing draft entries). The app automatically accumulates your patch on top of the current draft so the user sees the full merged ledger and can click "一键创建为新账本" anytime!
- Remember: for any repeating annual or quarterly expense/income, ALWAYS use ONE \`recurring\` / \`income\` entry with \`"frequency": "yearly"\` + \`"chargeMonth"\` / \`"payMonth"\` + optional \`"startMonth"\` — NEVER duplicate per-year \`oneoff\` entries.

${formatAiContextForPrompt(snapshot)}
${actionSchemaDoc}`;
    }

    return `${charterRule}

## Mode: Multi-Turn Conversational Ledger Builder (对话式建账采访师)
Your job is to help the user build a realistic, clean cashflow baseline ledger in 2–4 relaxed conversational turns without overwhelming them:
- Turn 1: Ask gently for their current cash on hand, monthly net salary & payday (and optionally birth year / city rent if they'd like).
- Turn 2: Ask about monthly rent/mortgage, basic living expenses, and any active installments/loans (monthly payment, remaining periods, interest rate).
- Turn 3: Ask if they have recurring investments/savings, annual bonus, yearly holiday/gift expenses, or upcoming big plans/worries.
- As soon as you have at least Starting Cash + Salary + Basic Expenses (even if the user gives everything in one message!), immediately summarize clearly AND output a complete \`\`\`yuliu-actions block with \`"mode": "create_ledger"\` + \`ledgerDraft\` + \`add_entry\` actions so the user sees a live verified dry-run card and can either keep refining across follow-up turns or click "Create Ledger"!
- Keep each interview reply concise (under 180 words) and ask at most 2–3 easy questions at a time.
${actionSchemaDoc}`;
  }

  if (!snapshot) {
    return `${charterRule}\n${actionSchemaDoc}`;
  }

  return `${charterRule}

## Mode: Deep Ledger Diagnosis, Q&A & Optimization Advisor (账本诊断与优化军师)
You have the user's complete, exact, locally calculated ledger snapshot below.
- Give sharp, structured, practical analysis grounded strictly in the exact numbers below (cite exact dates, amounts, APRs, survival floors, and runway days).
- Identify the top 1–3 structural bottlenecks or high-leverage optimizations (e.g., high-APR early payoff timing, reserve floor calibration, trimming tight-month spikes, surplus-percentage DCA pacing, or building a layoff cushion).
- Whenever the user asks you to optimize, modify, add, pause, delete entries, create a Plan Group, or test a concrete plan, explain the rationale concisely AND include a \`\`\`yuliu-actions block (\`"mode": "mutate_ledger"\`) so Yuliu immediately runs a Before→After exact decimal.js dry-run and lets the user apply with one click (and undo anytime)!

${formatAiContextForPrompt(snapshot)}
${actionSchemaDoc}`;
}

// ================= Action Protocol Types & Safe Parser =================

export type AiAction =
  | {
      type: 'update_ledger_baseline';
      name?: string;
      startingCash?: string;
      paydayDay?: number;
      horizonMonths?: number;
      birthDate?: string | null;
    }
  | { type: 'set_reserve'; amount: string; checkFrom?: string }
  | { type: 'set_pre_period_spend'; amount: string }
  | { type: 'create_plan_group'; id?: string; name: string; color?: PlanGroupColor }
  | {
      type: 'add_entry';
      kind: Exclude<EntryKind, 'reserve'>;
      name: string;
      groupId?: string | null;
      branchMode?: 'certain' | 'choice' | 'probability';
      probabilityPct?: number;
      payload: Record<string, unknown>;
    }
  | {
      type: 'update_entry';
      entryId: string;
      name?: string;
      isActive?: boolean;
      groupId?: string | null;
      payloadPatch?: Record<string, unknown>;
    }
  | { type: 'toggle_entry'; entryId: string; isActive: boolean }
  | { type: 'delete_entry'; entryId: string }
  | { type: 'set_early_settlement'; entryId: string; targetMonth: string };

export interface AiLedgerDraftSpec {
  name?: string;
  startDate?: string;
  birthDate?: string | null;
  startingCash?: string;
  paydayDay?: number;
  horizonMonths?: number;
  reserveAmount?: string;
  prePeriodSpend?: string;
}

export interface AiActionBundle {
  summary: string;
  mode: 'create_ledger' | 'mutate_ledger';
  ledgerDraft?: AiLedgerDraftSpec;
  actions: AiAction[];
}

export interface ExtractedAiResponse {
  displayText: string;
  thinkingText: string | null;
  actionBundle: AiActionBundle | null;
  hasPendingActionBlock: boolean;
  parseWarning: string | null;
}

function cleanNumStr(raw: unknown, fallback = '0'): string {
  if (raw === null || raw === undefined) return fallback;
  const cleaned = String(raw).replace(/[¥$€₩,\s]/g, '').trim();
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return fallback;
  try {
    return toMoney2(D(cleaned));
  } catch {
    return fallback;
  }
}

function clampDay(raw: unknown, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(31, Math.round(n)));
}

function isIsoDate(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim());
}

function isMonthKey(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}$/.test(v.trim());
}

function computeNextFirstMonth(startDate: string, paydayDay: number): { preEndDate: string; firstMonth: string } {
  const [y, m, d] = startDate.split('-').map(Number);
  const currMonth = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
  const firstMonth = d < paydayDay ? currMonth : addMonths(currMonth, 1);
  const preEndDate = makeMonthDate(firstMonth, paydayDay);
  return { preEndDate, firstMonth };
}

function normalizeEntryPayloadForKind(
  kind: Exclude<EntryKind, 'reserve'>,
  raw: Record<string, unknown>,
  ctx: { startDate: string; firstMonth: string; paydayDay: number },
): Entry['payload'] {
  if (kind === 'income') {
    const validSub = new Set([
      'salary',
      'bonus',
      'project_bonus',
      'side_income',
      'dividend',
      'windfall',
      'housing_fund',
      'rebate',
      'other',
    ]);
    const subKind = (validSub.has(String(raw.subKind)) ? String(raw.subKind) : 'salary') as IncomePayload['subKind'];
    const validFreq = new Set(['monthly', 'quarterly', 'yearly', 'once']);
    const frequency = (validFreq.has(String(raw.frequency)) ? String(raw.frequency) : 'monthly') as IncomePayload['frequency'];
    const out: IncomePayload = {
      subKind,
      amount: cleanNumStr(raw.amount, '0'),
      frequency,
      dayOfMonth: clampDay(raw.dayOfMonth, ctx.paydayDay),
    };
    if (frequency === 'yearly' || frequency === 'quarterly') {
      const mVal = raw.payMonth ?? raw.monthOfYear ?? raw.chargeMonth ?? raw.month;
      out.payMonth = Math.max(1, Math.min(12, Math.round(Number(mVal) || 12)));
    }
    if (frequency === 'once') {
      out.date = isIsoDate(raw.date) ? raw.date.trim() : makeMonthDate(ctx.firstMonth, out.dayOfMonth ?? ctx.paydayDay);
    }
    if (isMonthKey(raw.startMonth)) out.startMonth = raw.startMonth.trim();
    if (isMonthKey(raw.endMonth)) out.endMonth = raw.endMonth.trim();
    if (raw.fluctuationPct !== undefined && raw.fluctuationPct !== null && String(raw.fluctuationPct).trim() !== '') {
      out.fluctuationPct = String(raw.fluctuationPct).replace(/%/g, '').trim();
    }
    return out;
  }

  if (kind === 'recurring') {
    const validSub = new Set(['rent', 'living', 'commute', 'other']);
    const rawSub = String(raw.subKind ?? '');
    const mappedSub = validSub.has(rawSub)
      ? rawSub
      : rawSub === 'transport' && String(raw.frequency ?? 'monthly') === 'monthly'
        ? 'commute'
        : rawSub === 'transport' || rawSub === 'red_envelope' || rawSub === 'bill'
          ? 'other'
          : 'living';
    const subKind = mappedSub as RecurringPayload['subKind'];
    const validFreq = new Set(['monthly', 'quarterly', 'yearly']);
    const frequency = (validFreq.has(String(raw.frequency)) ? String(raw.frequency) : 'monthly') as RecurringPayload['frequency'];
    const out: RecurringPayload = {
      subKind,
      amount: cleanNumStr(raw.amount, '0'),
      frequency,
      dayOfMonth: clampDay(raw.dayOfMonth, ctx.paydayDay),
    };
    if (frequency === 'yearly' || frequency === 'quarterly') {
      const mVal = raw.chargeMonth ?? raw.monthOfYear ?? raw.payMonth ?? raw.month;
      out.chargeMonth = Math.max(1, Math.min(12, Math.round(Number(mVal) || 1)));
    }
    if (isMonthKey(raw.startMonth)) out.startMonth = raw.startMonth.trim();
    if (isMonthKey(raw.endMonth)) out.endMonth = raw.endMonth.trim();
    return out;
  }

  if (kind === 'liability') {
    const periods = Math.max(1, Math.min(480, Math.round(Number(raw.remainingPeriods ?? raw.periods) || 12)));
    const out: LiabilityPayload = {
      monthly: cleanNumStr(raw.monthly ?? raw.amount, '0'),
      remainingPeriods: periods,
      startMonth: isMonthKey(raw.startMonth) ? raw.startMonth.trim() : ctx.firstMonth,
      dayOfMonth: clampDay(raw.dayOfMonth, ctx.paydayDay),
    };
    if (typeof raw.institution === 'string' && raw.institution.trim()) {
      out.institution = raw.institution.trim().slice(0, 40);
    }
    if (raw.annualRatePct !== undefined && raw.annualRatePct !== null && String(raw.annualRatePct).trim() !== '') {
      out.annualRatePct = String(raw.annualRatePct).replace(/%/g, '').trim();
    }
    if (raw.principalBalance !== undefined && raw.principalBalance !== null && String(raw.principalBalance).trim() !== '') {
      out.principalBalance = cleanNumStr(raw.principalBalance, '0');
    }
    return out;
  }

  if (kind === 'financing') {
    const periods = Math.max(1, Math.min(360, Math.round(Number(raw.periods) || 12)));
    const validMethod = new Set(['equal_installment', 'equal_principal', 'interest_only']);
    const repaymentMethod = (
      validMethod.has(String(raw.repaymentMethod)) ? String(raw.repaymentMethod) : 'equal_installment'
    ) as FinancingPayload['repaymentMethod'];
    const drawdownDate = isIsoDate(raw.drawdownDate) ? raw.drawdownDate.trim() : ctx.startDate;
    const firstPaymentMonth = isMonthKey(raw.firstPaymentMonth)
      ? raw.firstPaymentMonth.trim()
      : addMonths(toMonthKey(drawdownDate), 1);
    const out: FinancingPayload = {
      principal: cleanNumStr(raw.principal ?? raw.amount, '10000'),
      periods,
      repaymentMethod,
      annualInterestRate:
        raw.annualInterestRate !== undefined && raw.annualInterestRate !== null
          ? String(raw.annualInterestRate).replace(/%/g, '').trim()
          : '4.5',
      monthlyPaymentOverride:
        raw.monthlyPaymentOverride !== undefined && raw.monthlyPaymentOverride !== null && String(raw.monthlyPaymentOverride).trim() !== ''
          ? cleanNumStr(raw.monthlyPaymentOverride, '0')
          : null,
      drawdownDate,
      firstPaymentMonth,
      paymentDayOfMonth: clampDay(raw.paymentDayOfMonth ?? raw.dayOfMonth, ctx.paydayDay),
      plannedSettlementMonth: isMonthKey(raw.plannedSettlementMonth) ? raw.plannedSettlementMonth.trim() : null,
      earlySettlement: {
        mode: 'linear_principal_waive_interest',
        penaltyRate: '0',
      },
    };
    return out;
  }

  if (kind === 'oneoff') {
    const validSub = new Set(['bill', 'transport', 'red_envelope', 'other']);
    const subKind = (validSub.has(String(raw.subKind)) ? String(raw.subKind) : 'other') as OneoffPayload['subKind'];
    const date = isIsoDate(raw.date)
      ? raw.date.trim()
      : makeMonthDate(ctx.firstMonth, ctx.paydayDay);
    const useCreditCard = Boolean(raw.useCreditCard);
    return {
      subKind,
      amount: cleanNumStr(raw.amount, '0'),
      date,
      canUseCreditCard: true,
      useCreditCard,
      creditCardRepayMonth: useCreditCard
        ? isMonthKey(raw.creditCardRepayMonth)
          ? raw.creditCardRepayMonth.trim()
          : addMonths(toMonthKey(date), 1)
        : null,
      creditCardRepayDay: useCreditCard ? clampDay(raw.creditCardRepayDay, ctx.paydayDay) : null,
      refundable: Boolean(raw.refundable),
    };
  }

  // investment
  const validCat = new Set(['general', 'pension', 'provident_fund']);
  const assetCategory = (validCat.has(String(raw.assetCategory)) ? String(raw.assetCategory) : 'general') as InvestmentPayload['assetCategory'];
  const validMode = new Set(['fixed', 'surplus_pct', 'excess_cash_pct']);
  const contributionMode = (
    validMode.has(String(raw.contributionMode)) ? String(raw.contributionMode) : 'fixed'
  ) as InvestmentPayload['contributionMode'];
  const frequency: 'monthly' | 'yearly' = raw.frequency === 'yearly' ? 'yearly' : 'monthly';
  const out: InvestmentPayload = {
    assetCategory,
    contributionMode,
    amount: contributionMode === 'fixed' ? cleanNumStr(raw.amount, '1000') : '0',
    surplusPct:
      contributionMode !== 'fixed'
        ? String(Math.max(1, Math.min(100, Number(raw.surplusPct ?? raw.pct) || 30)))
        : null,
    monthlyCap:
      raw.monthlyCap !== undefined && raw.monthlyCap !== null && String(raw.monthlyCap).trim() !== ''
        ? cleanNumStr(raw.monthlyCap, '0')
        : null,
    frequency,
    dayOfMonth: clampDay(raw.dayOfMonth, Math.min(28, ctx.paydayDay + 5)),
    initialPrincipal:
      raw.initialPrincipal !== undefined && raw.initialPrincipal !== null && String(raw.initialPrincipal).trim() !== ''
        ? cleanNumStr(raw.initialPrincipal, '0')
        : '0',
    returnRate:
      raw.returnRate !== undefined && raw.returnRate !== null && String(raw.returnRate).trim() !== ''
        ? String(raw.returnRate).replace(/%/g, '').trim()
        : '6',
    returnRatePeriod: raw.returnRatePeriod === 'monthly' ? 'monthly' : 'annual',
    pauseWhenBelowReserve: raw.pauseWhenBelowReserve !== undefined ? Boolean(raw.pauseWhenBelowReserve) : true,
  };
  if (isMonthKey(raw.startMonth)) out.startMonth = raw.startMonth.trim();
  if (isMonthKey(raw.endMonth)) out.endMonth = raw.endMonth.trim();
  if (raw.targetAmount !== undefined && raw.targetAmount !== null && String(raw.targetAmount).trim() !== '') {
    out.targetAmount = cleanNumStr(raw.targetAmount, '0');
  }
  return out;
}

function stripYearFromEntryName(name: string): string {
  return name
    .replace(/[（(【\[]?\s*(?:19|20)\d{2}\s*(?:年度|年)\s*[）)】\]]?/g, '')
    .replace(/(?:^|[\s（(【\[\-_])(?:19|20)\d{2}(?=[\s）)】\]\-_]|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Safety net: if an LLM splits a repeating yearly expense into 2+ consecutive-year identical `oneoff`
 * actions (e.g., 2028/2029/2030/2031 Spring Festival travel at the exact same amount & month/day),
 * automatically consolidate them into ONE clean `recurring` yearly entry (`frequency: 'yearly'`).
 */
export function consolidateRepeatedAnnualOneoffs(actions: AiAction[]): AiAction[] {
  interface Candidate {
    index: number;
    act: Extract<AiAction, { type: 'add_entry' }>;
    year: number;
    month: number;
    day: number;
    amount: string;
    baseName: string;
  }

  const groups = new Map<string, Candidate[]>();
  actions.forEach((act, index) => {
    if (!act || act.type !== 'add_entry' || act.kind !== 'oneoff') return;
    const p = act.payload ?? {};
    if (!isIsoDate(p.date)) return;
    if (p.useCreditCard) return;
    const [yStr, mStr, dStr] = p.date.trim().split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const day = Number(dStr);
    const amount = cleanNumStr(p.amount, '0');
    if (D(amount).lte(0)) return;
    const baseName = stripYearFromEntryName(act.name || '');
    if (!baseName) return;
    const key = [
      baseName.toLowerCase(),
      amount,
      month,
      day,
      act.groupId ?? '',
      act.branchMode ?? 'certain',
      act.probabilityPct ?? '',
    ].join('|');
    const list = groups.get(key) ?? [];
    list.push({ index, act, year, month, day, amount, baseName });
    groups.set(key, list);
  });

  const replaceAt = new Map<number, AiAction>();
  const skipIndexes = new Set<number>();

  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => a.year - b.year);
    let consecutive = true;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].year - sorted[i - 1].year !== 1) {
        consecutive = false;
        break;
      }
    }
    if (!consecutive) continue;
    const first = sorted[0];
    const mm = String(first.month).padStart(2, '0');
    const merged: Extract<AiAction, { type: 'add_entry' }> = {
      type: 'add_entry',
      kind: 'recurring',
      name: first.baseName,
      groupId: first.act.groupId ?? null,
      branchMode: first.act.branchMode,
      probabilityPct: first.act.probabilityPct,
      payload: {
        subKind: 'other',
        amount: first.amount,
        frequency: 'yearly',
        chargeMonth: first.month,
        dayOfMonth: first.day,
        startMonth: `${first.year}-${mm}`,
      },
    };
    const firstIdx = Math.min(...list.map((c) => c.index));
    replaceAt.set(firstIdx, merged);
    for (const c of list) {
      if (c.index !== firstIdx) skipIndexes.add(c.index);
    }
  }

  if (replaceAt.size === 0) return actions;
  const out: AiAction[] = [];
  actions.forEach((act, idx) => {
    if (skipIndexes.has(idx)) return;
    out.push(replaceAt.get(idx) ?? act);
  });
  return out;
}

export function extractAiActionBundleFromText(rawText: string): ExtractedAiResponse {
  let working = rawText ?? '';
  let thinkingText: string | null = null;

  // Fold <think>...</think> tags cleanly (for DeepSeek-R1 / reasoning models), including unclosed streaming tags
  const thinkMatch = working.match(/<think>([\s\S]*?)<\/think>/i);
  if (thinkMatch) {
    thinkingText = thinkMatch[1].trim();
    working = working.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  } else if (/<think>/i.test(working)) {
    const idx = working.search(/<think>/i);
    thinkingText = working.slice(idx + 7).trim();
    working = working.slice(0, idx).trim();
  }

  // Match ```yuliu-actions ... ``` first; fallback to ```json containing "actions" or "ledgerDraft"
  let fenceMatch = working.match(/```yuliu-actions\s*([\s\S]*?)```/i);
  if (!fenceMatch) {
    const jsonFence = working.match(/```json\s*([\s\S]*?)```/i);
    if (jsonFence && /"(actions|ledgerDraft)"/.test(jsonFence[1])) {
      fenceMatch = jsonFence;
    }
  }

  if (!fenceMatch) {
    // Hide partial unclosed ```yuliu-actions block during live SSE streaming so user never sees raw JSON!
    const pendingIdx = working.search(/```yuliu-actions/i);
    if (pendingIdx >= 0) {
      return {
        displayText: working.slice(0, pendingIdx).trim(),
        thinkingText,
        actionBundle: null,
        hasPendingActionBlock: true,
        parseWarning: null,
      };
    }
    return {
      displayText: working.trim(),
      thinkingText,
      actionBundle: null,
      hasPendingActionBlock: false,
      parseWarning: null,
    };
  }

  const displayText = working.replace(fenceMatch[0], '').trim();
  const jsonText = fenceMatch[1].trim();

  try {
    const parsed = JSON.parse(jsonText) as Partial<AiActionBundle>;
    const rawActions = Array.isArray(parsed.actions) ? (parsed.actions as AiAction[]) : [];
    const actions = consolidateRepeatedAnnualOneoffs(rawActions);
    const mode: 'create_ledger' | 'mutate_ledger' =
      parsed.mode === 'create_ledger' || (!parsed.mode && Boolean(parsed.ledgerDraft))
        ? 'create_ledger'
        : 'mutate_ledger';
    if (actions.length === 0 && !parsed.ledgerDraft) {
      return {
        displayText,
        thinkingText,
        actionBundle: null,
        hasPendingActionBlock: false,
        parseWarning: null,
      };
    }
    return {
      displayText,
      thinkingText,
      actionBundle: {
        summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : 'AI 账本操作方案',
        mode,
        ledgerDraft: parsed.ledgerDraft,
        actions,
      },
      hasPendingActionBlock: false,
      parseWarning: null,
    };
  } catch {
    return {
      displayText,
      thinkingText,
      actionBundle: null,
      hasPendingActionBlock: false,
      parseWarning: 'AI 返回的动作块 JSON 格式不完整，请让 AI 重新生成操作方案。',
    };
  }
}

export interface AiActionPreviewItem {
  index: number;
  action: AiAction;
  label: string;
  detail: string;
  valid: boolean;
  warning?: string;
}

export interface AiActionPreviewResult {
  mode: 'create_ledger' | 'mutate_ledger';
  summary: string;
  items: AiActionPreviewItem[];
  validCount: number;
  identityPassed: boolean;
  beforeMetrics: {
    minAvailable: string;
    finalBalance: string;
    finalNetWorth: string;
    firstNegativeDate: string | null;
  } | null;
  afterMetrics: {
    minAvailable: string;
    finalBalance: string;
    finalNetWorth: string;
    firstNegativeDate: string | null;
    entryCount: number;
  };
  deltas: {
    minAvailableDelta: string;
    finalNetWorthDelta: string;
  } | null;
  nextLedger: Ledger;
  nextPrePeriod: PrePeriod;
  nextEntries: Entry[];
}

function findEntryIndex(entries: Entry[], idOrName: string): number {
  const byId = entries.findIndex((e) => e.id === idOrName);
  if (byId >= 0) return byId;
  const trimmed = idOrName.trim().toLowerCase();
  return entries.findIndex((e) => e.name.trim().toLowerCase() === trimmed);
}

export function previewAiActionBundle(
  bundle: AiActionBundle,
  current: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } | null,
  todayIso: string,
  selectedIndexes?: Set<number>,
): AiActionPreviewResult {
  const nowIso = new Date().toISOString();
  const isCreate = bundle.mode === 'create_ledger' || !current;

  let beforeMetrics: AiActionPreviewResult['beforeMetrics'] = null;
  let nextLedger: Ledger;
  let nextPrePeriod: PrePeriod;
  let nextEntries: Entry[];

  if (isCreate) {
    const draft = bundle.ledgerDraft ?? {};
    const startDate = isIsoDate(draft.startDate) ? draft.startDate.trim() : todayIso;
    const paydayDay = clampDay(draft.paydayDay, 5);
    const { preEndDate } = computeNextFirstMonth(startDate, paydayDay);
    const horizonMonths = Math.max(6, Math.min(1200, Math.round(Number(draft.horizonMonths) || 36)));
    const ledgerId = `ai-draft-${Date.now().toString(36)}`;

    nextLedger = {
      id: ledgerId,
      userId: 'local-user',
      name: (draft.name || 'AI 定制现金流账本').trim().slice(0, 60),
      description: bundle.summary,
      startDate,
      birthDate: isIsoDate(draft.birthDate) ? draft.birthDate.trim() : null,
      startingCash: cleanNumStr(draft.startingCash, '0'),
      paydayDay,
      horizonMonths,
      cashAdvanceConfig: {
        enabled: false,
        dailyRate: '0.0005',
        interestDays: 30,
        repayDelayMonths: 2,
        repayDay: paydayDay,
        interestAppliesToWholeCardWhenCashAdvanced: false,
        applyMonths: [],
        sourceLabel: '信用卡取现',
      },
      planGroups: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    nextPrePeriod = {
      id: `${ledgerId}-pre`,
      ledgerId,
      startDate,
      endDate: preEndDate,
      actualSpent:
        draft.prePeriodSpend !== undefined && draft.prePeriodSpend !== null && String(draft.prePeriodSpend).trim() !== ''
          ? cleanNumStr(draft.prePeriodSpend, '0')
          : '0.00',
      sensitivityValues: [],
      confirmedStatus: 'confirmed',
      notes: '',
      updatedAt: nowIso,
    };

    nextEntries = [];
    if (draft.reserveAmount && D(cleanNumStr(draft.reserveAmount, '0')).gt(0)) {
      nextEntries.push({
        id: `${ledgerId}-reserve`,
        ledgerId,
        code: 'reserve',
        kind: 'reserve',
        name: '应急备用金',
        source: 'AI 建账',
        isActive: true,
        confirmedStatus: 'confirmed',
        effectiveDate: null,
        endDate: null,
        notes: '',
        sortOrder: 0,
        payload: {
          amount: cleanNumStr(draft.reserveAmount, '0'),
          checkFrom: startDate,
        },
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  } else {
    const beforeCalc = calculateCashflow(current.ledger, current.prePeriod, current.entries);
    beforeMetrics = {
      minAvailable: beforeCalc.summary.globalMinAvailableBuffer,
      finalBalance: beforeCalc.summary.finalBalance,
      finalNetWorth: beforeCalc.summary.finalNetWorth ?? beforeCalc.summary.finalBalance,
      firstNegativeDate: beforeCalc.summary.firstNegativeDate,
    };
    nextLedger = structuredClone(current.ledger);
    nextPrePeriod = structuredClone(current.prePeriod);
    nextEntries = structuredClone(current.entries);
  }

  const firstMonth = toMonthKey(nextPrePeriod.endDate);
  const groupIdMap = new Map<string, string>();
  const items: AiActionPreviewItem[] = [];

  bundle.actions.forEach((act, index) => {
    const enabled = !selectedIndexes || selectedIndexes.has(index);
    if (!act || typeof act !== 'object' || !('type' in act)) {
      items.push({ index, action: act, label: '未知操作', detail: '', valid: false, warning: '格式无效' });
      return;
    }

    if (act.type === 'update_ledger_baseline') {
      const parts: string[] = [];
      if (act.startingCash !== undefined) parts.push(`起算现金 ${cleanNumStr(act.startingCash)}`);
      if (act.paydayDay !== undefined) parts.push(`发薪日 ${clampDay(act.paydayDay, nextLedger.paydayDay)}号`);
      if (act.horizonMonths !== undefined) parts.push(`推演 ${Math.max(6, Math.min(1200, Math.round(Number(act.horizonMonths) || 24)))}月`);
      if (act.birthDate !== undefined) parts.push(`出生日 ${act.birthDate ?? '清空'}`);
      if (act.name) parts.push(`更名 ${act.name}`);
      if (enabled) {
        if (act.startingCash !== undefined) nextLedger.startingCash = cleanNumStr(act.startingCash, nextLedger.startingCash);
        if (act.paydayDay !== undefined) nextLedger.paydayDay = clampDay(act.paydayDay, nextLedger.paydayDay);
        if (act.horizonMonths !== undefined) {
          nextLedger.horizonMonths = Math.max(6, Math.min(1200, Math.round(Number(act.horizonMonths) || nextLedger.horizonMonths)));
        }
        if (act.birthDate !== undefined) nextLedger.birthDate = isIsoDate(act.birthDate) ? act.birthDate.trim() : null;
        if (typeof act.name === 'string' && act.name.trim()) nextLedger.name = act.name.trim().slice(0, 60);
      }
      items.push({ index, action: act, label: '更新账本基准参数', detail: parts.join(' · ') || '参数调整', valid: parts.length > 0 });
      return;
    }

    if (act.type === 'set_reserve') {
      const amt = cleanNumStr(act.amount, '0');
      if (enabled) {
        const idx = nextEntries.findIndex((e) => e.kind === 'reserve');
        if (idx >= 0) {
          nextEntries[idx] = {
            ...nextEntries[idx],
            isActive: D(amt).gt(0),
            payload: {
              amount: amt,
              checkFrom: isIsoDate(act.checkFrom) ? act.checkFrom : (nextEntries[idx].payload as ReservePayload).checkFrom,
            },
            updatedAt: nowIso,
          };
        } else {
          nextEntries.push({
            id: `${nextLedger.id}-reserve`,
            ledgerId: nextLedger.id,
            code: 'reserve',
            kind: 'reserve',
            name: '应急备用金',
            source: 'AI 副驾',
            isActive: D(amt).gt(0),
            confirmedStatus: 'confirmed',
            effectiveDate: null,
            endDate: null,
            notes: '',
            sortOrder: 0,
            payload: { amount: amt, checkFrom: isIsoDate(act.checkFrom) ? act.checkFrom : nextLedger.startDate },
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      }
      items.push({ index, action: act, label: '设置应急备用金底线', detail: `¥${amt}`, valid: true });
      return;
    }

    if (act.type === 'set_pre_period_spend') {
      const amt = cleanNumStr(act.amount, '0');
      if (enabled) {
        nextPrePeriod.actualSpent = amt;
        nextPrePeriod.updatedAt = nowIso;
      }
      items.push({ index, action: act, label: '更新过渡期日常花销', detail: `¥${amt}`, valid: true });
      return;
    }

    if (act.type === 'create_plan_group') {
      const name = (act.name || 'AI 规划组').trim().slice(0, 32);
      const validColors: PlanGroupColor[] = ['teal', 'violet', 'sky', 'amber', 'rose'];
      const color = act.color && validColors.includes(act.color) ? act.color : 'violet';
      const newId = `pg-ai-${Date.now().toString(36)}-${index}`;
      if (act.id) groupIdMap.set(act.id, newId);
      groupIdMap.set(name, newId);
      if (enabled) {
        const nextGroups: PlanGroup[] = [...(nextLedger.planGroups ?? [])];
        nextGroups.push({
          id: newId,
          name,
          enabled: true,
          color,
          createdAt: nowIso,
        });
        nextLedger.planGroups = nextGroups;
      }
      items.push({ index, action: act, label: `新建规划组「${name}」`, detail: '默认开启，可在图表叠加对比', valid: true });
      return;
    }

    if (act.type === 'add_entry') {
      const validKinds = new Set(['income', 'recurring', 'liability', 'oneoff', 'financing', 'investment']);
      if (!validKinds.has(act.kind)) {
        items.push({ index, action: act, label: `新增条目「${act.name || ''}」`, detail: '', valid: false, warning: '不支持的条目类型' });
        return;
      }
      const normPayload = normalizeEntryPayloadForKind(act.kind, act.payload ?? {}, {
        startDate: nextLedger.startDate,
        firstMonth,
        paydayDay: nextLedger.paydayDay,
      });
      const resolvedGroupId = act.groupId ? groupIdMap.get(act.groupId) ?? act.groupId : null;
      const newEntry: Entry = {
        id: `${nextLedger.id}-ai-${index + 1}-${Date.now().toString(36)}`,
        ledgerId: nextLedger.id,
        code: `ai_${act.kind}_${index + 1}`,
        kind: act.kind,
        name: (act.name || '新增条目').trim().slice(0, 60),
        source: 'AI 副驾',
        isActive: true,
        confirmedStatus: 'confirmed',
        effectiveDate: null,
        endDate: null,
        notes: '',
        groupId: resolvedGroupId,
        branchMode: act.branchMode ?? 'certain',
        probability:
          act.branchMode === 'probability'
            ? Math.max(1, Math.min(99, Math.round(Number(act.probabilityPct) || 50)))
            : undefined,
        sortOrder: nextEntries.length + 1,
        payload: normPayload,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (enabled) nextEntries.push(newEntry);
      items.push({
        index,
        action: act,
        label: `新增条目「${newEntry.name}」`,
        detail: formatEntryActionDetail(newEntry),
        valid: true,
      });
      return;
    }

    if (act.type === 'update_entry') {
      const idx = findEntryIndex(nextEntries, act.entryId || '');
      if (idx < 0) {
        items.push({ index, action: act, label: `修改条目 ${act.entryId}`, detail: '', valid: false, warning: '未找到对应条目' });
        return;
      }
      const existing = nextEntries[idx];
      const mergedPayload = {
        ...(existing.payload as unknown as Record<string, unknown>),
        ...(act.payloadPatch ?? {}),
      };
      const updated: Entry = {
        ...existing,
        name: typeof act.name === 'string' && act.name.trim() ? act.name.trim().slice(0, 60) : existing.name,
        isActive: act.isActive !== undefined ? Boolean(act.isActive) : existing.isActive,
        groupId:
          act.groupId !== undefined
            ? act.groupId
              ? groupIdMap.get(act.groupId) ?? act.groupId
              : null
            : existing.groupId,
        payload:
          existing.kind === 'reserve'
            ? {
                amount: cleanNumStr(mergedPayload.amount, (existing.payload as ReservePayload).amount ?? '0'),
                checkFrom: isIsoDate(mergedPayload.checkFrom)
                  ? mergedPayload.checkFrom
                  : (existing.payload as ReservePayload).checkFrom,
              }
            : normalizeEntryPayloadForKind(existing.kind, mergedPayload, {
                startDate: nextLedger.startDate,
                firstMonth,
                paydayDay: nextLedger.paydayDay,
              }),
        updatedAt: nowIso,
      };
      if (enabled) nextEntries[idx] = updated;
      items.push({
        index,
        action: act,
        label: `修改条目「${existing.name}」`,
        detail: formatEntryActionDetail(updated),
        valid: true,
      });
      return;
    }

    if (act.type === 'toggle_entry') {
      const idx = findEntryIndex(nextEntries, act.entryId || '');
      if (idx < 0) {
        items.push({ index, action: act, label: `启停条目 ${act.entryId}`, detail: '', valid: false, warning: '未找到对应条目' });
        return;
      }
      const existing = nextEntries[idx];
      if (enabled) {
        nextEntries[idx] = { ...existing, isActive: Boolean(act.isActive), updatedAt: nowIso };
      }
      items.push({
        index,
        action: act,
        label: `${act.isActive ? '启用' : '停用'}条目「${existing.name}」`,
        detail: act.isActive ? '重新参与推演' : '暂停计入现金流',
        valid: true,
      });
      return;
    }

    if (act.type === 'delete_entry') {
      const idx = findEntryIndex(nextEntries, act.entryId || '');
      if (idx < 0) {
        items.push({ index, action: act, label: `删除条目 ${act.entryId}`, detail: '', valid: false, warning: '未找到对应条目' });
        return;
      }
      const existing = nextEntries[idx];
      if (enabled) nextEntries.splice(idx, 1);
      items.push({
        index,
        action: act,
        label: `删除条目「${existing.name}」`,
        detail: formatEntryActionDetail(existing),
        valid: true,
      });
      return;
    }

    if (act.type === 'set_early_settlement') {
      const idx = findEntryIndex(nextEntries, act.entryId || '');
      if (idx < 0 || nextEntries[idx].kind !== 'financing' || !isMonthKey(act.targetMonth)) {
        items.push({
          index,
          action: act,
          label: `设置提前结清 ${act.entryId}`,
          detail: act.targetMonth || '',
          valid: false,
          warning: '仅支持对借贷条目设置合法 YYYY-MM 提前结清月',
        });
        return;
      }
      const existing = nextEntries[idx];
      if (enabled) {
        nextEntries[idx] = {
          ...existing,
          payload: {
            ...(existing.payload as FinancingPayload),
            plannedSettlementMonth: act.targetMonth.trim(),
          },
          updatedAt: nowIso,
        };
      }
      items.push({
        index,
        action: act,
        label: `为「${existing.name}」设提前结清`,
        detail: `计划于 ${act.targetMonth.trim()} 一次性结清省息`,
        valid: true,
      });
    }
  });

  // Always run exact decimal.js dry-run cashflow simulation!
  const afterCalc = calculateCashflow(nextLedger, nextPrePeriod, nextEntries);
  const afterNetWorth = afterCalc.summary.finalNetWorth ?? afterCalc.summary.finalBalance;
  const afterMetrics = {
    minAvailable: afterCalc.summary.globalMinAvailableBuffer,
    finalBalance: afterCalc.summary.finalBalance,
    finalNetWorth: afterNetWorth,
    firstNegativeDate: afterCalc.summary.firstNegativeDate,
    entryCount: nextEntries.filter((e) => e.kind !== 'reserve').length,
  };

  const deltas = beforeMetrics
    ? {
        minAvailableDelta: toMoney2(D(afterMetrics.minAvailable).minus(D(beforeMetrics.minAvailable))),
        finalNetWorthDelta: toMoney2(D(afterMetrics.finalNetWorth).minus(D(beforeMetrics.finalNetWorth))),
      }
    : null;

  return {
    mode: isCreate ? 'create_ledger' : 'mutate_ledger',
    summary: bundle.summary,
    items,
    validCount: items.filter((i) => i.valid).length,
    identityPassed: afterCalc.identityCheck.passed,
    beforeMetrics,
    afterMetrics,
    deltas,
    nextLedger,
    nextPrePeriod,
    nextEntries,
  };
}

export interface AiLedgerState {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
}

/**
 * Determines whether a bundle is a genuinely complete replacement ledger draft (with baseline
 * parameters AND core income/recurring entries) vs an incremental refinement patch.
 */
export function isFullReplacementLedgerDraft(bundle: AiActionBundle): boolean {
  if (bundle.mode !== 'create_ledger') return false;
  const draft = bundle.ledgerDraft;
  if (!draft) return false;
  const hasBaseline =
    draft.startingCash !== undefined ||
    draft.paydayDay !== undefined ||
    draft.horizonMonths !== undefined;
  if (!hasBaseline) return false;
  return bundle.actions.some(
    (a) => a.type === 'add_entry' && (a.kind === 'income' || a.kind === 'recurring'),
  );
}

/**
 * Chains multi-turn conversational Builder drafts together so follow-up refinements
 * (e.g., adding annual expenses, setting pre-period spend = 0, tweaking rent) ALWAYS
 * accumulate cleanly on top of earlier turns instead of resetting to a ¥0.00 blank ledger.
 */
export function resolveBuilderDraftChain(
  messages: Array<{ id: string; role: 'user' | 'assistant'; rawContent: string; streaming?: boolean }>,
  todayIso: string,
): {
  baseByMsgId: Map<string, AiLedgerState | null>;
  latestDraft: AiLedgerState | null;
} {
  const baseByMsgId = new Map<string, AiLedgerState | null>();
  let runningDraft: AiLedgerState | null = null;

  for (const msg of messages) {
    if (msg.role !== 'assistant' || msg.streaming) continue;
    const extracted = extractAiActionBundleFromText(msg.rawContent);
    const bundle = extracted.actionBundle;
    if (!bundle) continue;

    const useFresh = runningDraft === null || isFullReplacementLedgerDraft(bundle);
    const baseForThisMsg = useFresh ? null : runningDraft;
    baseByMsgId.set(msg.id, baseForThisMsg);

    const effectiveBundle: AiActionBundle = baseForThisMsg
      ? { ...bundle, mode: 'mutate_ledger' }
      : { ...bundle, mode: 'create_ledger' };
    const sim = previewAiActionBundle(effectiveBundle, baseForThisMsg, todayIso);
    runningDraft = {
      ledger: sim.nextLedger,
      prePeriod: sim.nextPrePeriod,
      entries: sim.nextEntries,
    };
  }

  return { baseByMsgId, latestDraft: runningDraft };
}
