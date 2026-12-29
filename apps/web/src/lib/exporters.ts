import {
  D,
  computeFinancingMonthlyPayment,
  computeInvestmentRates,
  formatAmountStagesSummary,
  formatRateStagesSummary,
  getEffectiveRecurringAmount,
  resolveEntryBranchMode,
  type Entry,
  type FinancingPayload,
  type FullRunResponse,
  type IncomePayload,
  type InvestmentPayload,
  type Ledger,
  type LiabilityPayload,
  type OneoffPayload,
  type PrePeriod,
  type ProbabilityBranchReport,
  type RecurringPayload,
  type ReservePayload,
} from '@yuliu/shared';
import { triggerBlobDownload } from './compress.js';
import {
  ENTRY_KIND_META,
  INCOME_SUBKIND_LABEL,
  fmtCompactMoney,
  fmtDelta,
  fmtMoney,
  getActiveCurrencySymbol,
} from './format.js';
import { translateText, type LangMode } from './i18n.js';

export interface FullExportInput {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  runData: FullRunResponse;
  probabilityReport: ProbabilityBranchReport;
  lang: LangMode;
  scenarioName?: string;
}

function tr(zh: string, lang: LangMode): string {
  return lang === 'zh-CN' ? zh : translateText(zh, lang);
}

function escXml(s: string | number | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escHtml(s: string | number | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilePart(s: string): string {
  return s.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 36) || 'ledger';
}

function sanitizeSheetName(name: string, fallback: string): string {
  const clean = name.replace(/[\\/:*?[\]]/g, ' ').trim().slice(0, 31);
  return clean || fallback;
}

function toNum(v: string | number | null | undefined): number {
  if (v === null || v === undefined || v === '') return 0;
  const n = D(v).toDecimalPlaces(2).toNumber();
  return Number.isFinite(n) ? n : 0;
}

function describeEntrySummary(entry: Entry, lang: LangMode): {
  subKind: string;
  amount: string;
  schedule: string;
  advanced: string;
} {
  if (entry.kind === 'income') {
    const p = entry.payload as IncomePayload;
    const sub = INCOME_SUBKIND_LABEL[p.subKind ?? 'salary'] ?? '收入';
    const amt = fmtMoney(p.amount ?? p.potentialAmount ?? '0');
    const sched =
      p.frequency === 'once'
        ? `${p.date ?? ''} ${tr('单次入账', lang)}`
        : p.frequency === 'yearly'
          ? tr(`每年 ${p.payMonth ?? 12} 月 ${p.dayOfMonth ?? 5} 日`, lang)
          : p.frequency === 'quarterly'
            ? tr(`每季 ${p.dayOfMonth ?? 5} 日`, lang)
            : tr(`每月 ${p.dayOfMonth ?? 5} 日`, lang);
    const parts: string[] = [];
    const st = formatAmountStagesSummary(p.amountStages, p.growthStages);
    if (st) parts.push(`${tr('阶段', lang)}: ${tr(st, lang)}`);
    if (p.monthlyOverrides && Object.keys(p.monthlyOverrides).length > 0) {
      parts.push(
        `${tr('单月覆写', lang)}: ${Object.entries(p.monthlyOverrides)
          .map(([k, v]) => `${k}=${fmtMoney(v)}`)
          .join(', ')}`,
      );
    }
    if (p.startMonth || p.endMonth) parts.push(`${p.startMonth ?? '—'} ~ ${p.endMonth ?? '—'}`);
    return { subKind: tr(sub, lang), amount: amt, schedule: sched, advanced: parts.join(' · ') };
  }

  if (entry.kind === 'recurring') {
    const p = entry.payload as RecurringPayload;
    const freq = p.frequency ?? 'monthly';
    const amt = fmtMoney(getEffectiveRecurringAmount(p).toFixed(2));
    const sched =
      freq === 'yearly'
        ? tr(`每年 ${p.chargeMonth ?? 1} 月 ${p.dayOfMonth ?? 5} 日`, lang)
        : freq === 'quarterly'
          ? tr(`每季 ${p.dayOfMonth ?? 5} 日`, lang)
          : tr(`每月 ${p.dayOfMonth ?? 5} 日`, lang);
    const parts: string[] = [];
    const st = formatAmountStagesSummary(p.amountStages, p.growthStages);
    if (st) parts.push(`${tr('阶段', lang)}: ${tr(st, lang)}`);
    else if (p.adjustWithInflation) {
      parts.push(`${tr('通胀联动', lang)} +${p.inflationRateAnnual ?? '2.5'}%/yr`);
    }
    if (p.startMonth || p.endMonth) parts.push(`${p.startMonth ?? '—'} ~ ${p.endMonth ?? '—'}`);
    return { subKind: tr('固定支出', lang), amount: amt, schedule: sched, advanced: parts.join(' · ') };
  }

  if (entry.kind === 'liability') {
    const p = entry.payload as LiabilityPayload;
    const amt = `${fmtMoney(p.monthly ?? '0')} × ${p.remainingPeriods ?? 0}`;
    const sched = `${p.startMonth} ~ (${p.remainingPeriods ?? 0} ${tr('期', lang)}, ${tr(`每月 ${p.dayOfMonth ?? 5} 日`, lang)})`;
    const parts: string[] = [];
    const st = formatAmountStagesSummary(p.paymentStages);
    if (st) parts.push(`${tr('调供', lang)}: ${tr(st, lang)}`);
    if (p.prepayments && p.prepayments.length > 0) {
      parts.push(
        `${tr('提前还本', lang)}: ${p.prepayments
          .map((pr) => `${pr.month} ${fmtMoney(pr.amount)}`)
          .join(', ')}`,
      );
    }
    return { subKind: tr('分期还款', lang), amount: amt, schedule: sched, advanced: parts.join(' · ') };
  }

  if (entry.kind === 'oneoff') {
    const p = entry.payload as OneoffPayload;
    const total =
      p.milestones && p.milestones.length > 0
        ? p.milestones.reduce((s, m) => s.plus(D(m.amount)), D(0)).toFixed(2)
        : p.amount ?? '0';
    const sched =
      p.milestones && p.milestones.length > 0
        ? p.milestones.map((m) => `${m.date} ${fmtMoney(m.amount)}`).join(' / ')
        : p.date;
    const parts: string[] = [];
    if (p.useCreditCard) {
      parts.push(`${tr('刷卡', lang)} (${p.creditCardRepayMonth ?? ''})`);
    }
    if (p.priceGrowthAnnual) parts.push(`${tr('调价', lang)} ${p.priceGrowthAnnual}%/yr`);
    return { subKind: tr('单笔计划', lang), amount: fmtMoney(total), schedule: sched, advanced: parts.join(' · ') };
  }

  if (entry.kind === 'financing') {
    const p = entry.payload as FinancingPayload;
    const pmt = computeFinancingMonthlyPayment(p).toFixed(2);
    const methodLabel =
      p.repaymentMethod === 'interest_only'
        ? tr('先息后本', lang)
        : p.repaymentMethod === 'equal_principal'
          ? tr('等额本金', lang)
          : tr('等额本息', lang);
    const sched = `${p.drawdownDate} → ${p.firstPaymentMonth} (${p.periods ?? 0})`;
    const parts = [methodLabel, `${tr('月供', lang)} ${fmtMoney(pmt)}`];
    if (p.annualInterestRate) parts.push(`APR ${p.annualInterestRate}%`);
    if (p.plannedSettlementMonth) parts.push(`${p.plannedSettlementMonth} ${tr('提前结清', lang)}`);
    return { subKind: tr('借贷周转', lang), amount: fmtMoney(p.principal ?? '0'), schedule: sched, advanced: parts.join(' · ') };
  }

  if (entry.kind === 'investment') {
    const p = entry.payload as InvestmentPayload;
    const isPct = p.contributionMode === 'surplus_pct' || p.contributionMode === 'excess_cash_pct';
    const rates = computeInvestmentRates(p.returnRate, p.returnRatePeriod ?? 'annual');
    const sched =
      p.contributionMode === 'surplus_pct'
        ? tr('每月末按净结余结算', lang)
        : p.contributionMode === 'excess_cash_pct'
          ? tr('每月末超备用金归集', lang)
          : p.frequency === 'yearly'
            ? tr(`每年 ${p.investMonth ?? 1} 月投入`, lang)
            : tr(`每月 ${p.dayOfMonth ?? 10} 日定投`, lang);
    const parts: string[] = [];
    const rs = formatRateStagesSummary(p.returnStages);
    parts.push(rs ? `${tr('阶段收益', lang)}: ${tr(rs, lang)}` : `${tr('年化', lang)} ${rates.effectiveAnnualRatePct}%`);
    const cs = !isPct ? formatAmountStagesSummary(p.contributionStages) : null;
    if (cs) parts.push(`${tr('投入阶段', lang)}: ${tr(cs, lang)}`);
    if (isPct && p.monthlyCap && D(p.monthlyCap).gt(0)) {
      parts.push(`${tr('单月上限', lang)} ${fmtMoney(p.monthlyCap)}`);
    }
    if (p.initialPrincipal && D(p.initialPrincipal).gt(0)) {
      parts.push(`${tr('已有持仓', lang)} ${fmtMoney(p.initialPrincipal)}`);
    }
    if (p.targetAmount && D(p.targetAmount).gt(0)) {
      parts.push(`${tr('目标', lang)} ${fmtMoney(p.targetAmount)}`);
    }
    if (p.withdrawalMode && p.withdrawalMode !== 'none') {
      parts.push(
        `${p.withdrawalStartMonth ?? ''} ${tr('提取', lang)} ${
          p.withdrawalMode === 'fixed'
            ? fmtMoney(p.withdrawalAmount ?? '0')
            : `${p.withdrawalRateAnnual ?? '4'}%/yr`
        }`,
      );
    }
    const amtText =
      p.contributionMode === 'surplus_pct'
        ? tr(`月余 ${p.surplusPct ?? '0'}%`, lang)
        : p.contributionMode === 'excess_cash_pct'
          ? tr(`超备用金 ${p.surplusPct ?? '0'}%`, lang)
          : fmtMoney(p.amount ?? '0');
    return { subKind: tr('定投理财', lang), amount: amtText, schedule: sched, advanced: parts.join(' · ') };
  }

  const p = entry.payload as ReservePayload;
  return {
    subKind: tr('应急备用金', lang),
    amount: fmtMoney(p.amount ?? '0'),
    schedule: `${tr('底线起始日', lang)} ${p.checkFrom}`,
    advanced: '',
  };
}

function describeBranchMode(entry: Entry, lang: LangMode): string {
  const mode = resolveEntryBranchMode(entry);
  if (mode === 'choice') return tr('做 / 不做（抉择分支）', lang);
  if (mode === 'probability') return `${entry.probability ?? 50}% ${tr('概率事件', lang)}`;
  return tr('100% 确定', lang);
}

// ================= 1. Pure Zero-Dependency OOXML Multi-Sheet .xlsx Builder =================

interface XlsxCell {
  v: string | number | null | undefined;
  t?: 's' | 'n';
  s?: number; // style index
}

interface XlsxSheet {
  name: string;
  rows: XlsxCell[][];
  colWidths?: number[];
  freezeTopRow?: boolean;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipStore(files: Array<{ path: string; content: string }>): Uint8Array {
  const enc = new TextEncoder();
  const entries = files.map((f) => {
    const nameBytes = enc.encode(f.path);
    const dataBytes = enc.encode(f.content);
    return { nameBytes, dataBytes, crc: crc32(dataBytes) };
  });

  let offset = 0;
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];

  for (const e of entries) {
    const local = new Uint8Array(30 + e.nameBytes.length + e.dataBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression: STORE
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, e.crc, true);
    lv.setUint32(18, e.dataBytes.length, true);
    lv.setUint32(22, e.dataBytes.length, true);
    lv.setUint16(26, e.nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(e.nameBytes, 30);
    local.set(e.dataBytes, 30 + e.nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + e.nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, e.crc, true);
    cv.setUint32(20, e.dataBytes.length, true);
    cv.setUint32(24, e.dataBytes.length, true);
    cv.setUint16(28, e.nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(e.nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((s, a) => s + a.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // End of central directory
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

function colRef(colIdx: number): string {
  let n = colIdx + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function renderSheetXml(sheet: XlsxSheet): string {
  const maxCols = sheet.rows.reduce((m, r) => Math.max(m, r.length), 1);
  const widths = Array.from({ length: maxCols }, (_, ci) => {
    if (sheet.colWidths?.[ci]) return sheet.colWidths[ci];
    let best = 10;
    for (const r of sheet.rows.slice(0, 80)) {
      const cell = r[ci];
      if (!cell || cell.v === null || cell.v === undefined) continue;
      const isMoney = cell.t === 'n' && (cell.s === 3 || cell.s === 4);
      const str = isMoney
        ? `¥${Number(cell.v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : String(cell.v);
      let len = 0;
      for (const ch of str) len += ch.charCodeAt(0) > 255 ? 2.1 : 1.15;
      const minW = isMoney ? 15 : 10;
      const cand = Math.max(minW, len + 3.5);
      if (cand > best) best = Math.min(46, cand);
    }
    return Number(best.toFixed(1));
  });

  const colsXml = `<cols>${widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('')}</cols>`;

  const viewsXml = sheet.freezeTopRow
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

  const rowsXml = sheet.rows
    .map((row, ri) => {
      const cells = row
        .map((cell, ci) => {
          const ref = `${colRef(ci)}${ri + 1}`;
          const styleAttr = cell.s !== undefined ? ` s="${cell.s}"` : '';
          if (cell.v === null || cell.v === undefined || cell.v === '') {
            return `<c r="${ref}"${styleAttr}/>`;
          }
          const isNum = cell.t === 'n' || (cell.t === undefined && typeof cell.v === 'number');
          if (isNum && Number.isFinite(Number(cell.v))) {
            return `<c r="${ref}"${styleAttr}><v>${Number(cell.v)}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${escXml(
            cell.v,
          )}</t></is></c>`;
        })
        .join('');
      return `<row r="${ri + 1}">${cells}</row>`;
    })
    .join('');

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    viewsXml +
    colsXml +
    `<sheetData>${rowsXml}</sheetData>` +
    `</worksheet>`
  );
}

export function buildFullDetailXlsxBytes(input: FullExportInput): Uint8Array {
  const { ledger, prePeriod, entries, runData, probabilityReport, lang } = input;
  const { run, columns, monthlyViews, events } = runData;
  const { summary, identityCheck } = run;
  const sym = getActiveCurrencySymbol();
  const invSummary = summary.investmentSummary;

  const hCell = (v: string): XlsxCell => ({ v, t: 's', s: 2 });
  const secCell = (v: string): XlsxCell => ({ v, t: 's', s: 1 });
  const strCell = (v: string | number | null | undefined): XlsxCell => ({ v: v ?? '', t: 's', s: 0 });
  const moneyCell = (v: string | number | null | undefined, bold = false): XlsxCell => ({
    v: toNum(v),
    t: 'n',
    s: bold ? 4 : 3,
  });
  const pctCell = (v: number): XlsxCell => ({ v: Number(v.toFixed(1)), t: 'n', s: 5 });

  // Sheet 1: Overview & KPIs
  const overviewRows: XlsxCell[][] = [
    [secCell(`${tr('预流', lang)} · ${ledger.name}`), secCell(tr('全细节现金流预测报告', lang)), secCell(`${tr('导出时间', lang)}: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`)],
    [],
    [hCell(tr('核心指标', lang)), hCell(tr('数值', lang)), hCell(tr('补充说明', lang))],
    [strCell(tr('起算日期', lang)), strCell(ledger.startDate), strCell(`${tr('推演周期', lang)}: ${ledger.horizonMonths} ${tr('个月', lang)}`)],
    [strCell(tr('起算现金', lang)), moneyCell(ledger.startingCash, true), strCell(`${tr('币种', lang)}: ${sym}`)],
    [strCell(tr('过渡期花费', lang)), moneyCell(summary.prePeriodSpent), strCell(`${prePeriod.startDate} ~ ${prePeriod.endDate}`)],
    [strCell(tr('应急备用金', lang)), moneyCell(summary.reserveAmount), strCell(summary.reserveCheckFrom ? `${tr('底线起始日', lang)}: ${summary.reserveCheckFrom}` : '')],
    [strCell(tr('最低可花余额', lang)), moneyCell(summary.globalMinAvailableBuffer, true), strCell(`${tr('最低日', lang)}: ${summary.globalMinDate} (${tr('账面', lang)} ${fmtMoney(summary.globalMinBalance)})`)],
    [strCell(tr('前 12 月稳态月结余', lang)), moneyCell(summary.checkpoints.steadyMonthlySurplusFirst12 ?? '0'), strCell('')],
    [strCell(tr('期末现金余额', lang)), moneyCell(summary.finalBalance, true), strCell(monthlyViews[monthlyViews.length - 1]?.monthKey ?? '')],
    [strCell(tr('期末投资市值', lang)), moneyCell(invSummary?.totalEndingBalance ?? '0'), strCell(invSummary?.hasInvestments ? `${tr('本金', lang)} ${fmtMoney(invSummary.totalPrincipal)} · ${tr('收益', lang)} ${fmtDelta(invSummary.totalGain)}` : '—')],
    [strCell(tr('期末融资欠款', lang)), moneyCell(monthlyViews[monthlyViews.length - 1]?.endingFinancingDebt ?? '0'), strCell(`${tr('累计利息', lang)}: ${fmtMoney(summary.totalFinancingInterest)}`)],
    [strCell(tr('期末总净资产', lang)), moneyCell(summary.finalNetWorth ?? summary.finalBalance, true), strCell(`${tr('恒等式校验', lang)}: ${identityCheck.passed ? tr('全部通过', lang) : tr('存在异常', lang)} (${identityCheck.totalPeriods}/${identityCheck.totalPeriods})`)],
    [],
    [hCell(tr('还款释放拐点', lang)), hCell(tr('释放金额/月', lang)), hCell(tr('释放后月结余', lang)), hCell(tr('累计释放/月', lang))],
    ...summary.turningPoints.map((tp) => [
      strCell(`${tp.monthKey} (${tr(`第 ${tp.periodIndex} 月`, lang)})`),
      moneyCell(tp.releasedAmount, true),
      moneyCell(tp.monthlyNetAfter),
      moneyCell(tp.cumulativeReleased),
    ]),
  ];

  // Sheet 2: All Entries Configuration
  const entriesRows: XlsxCell[][] = [
    [
      hCell('#'),
      hCell(tr('项目名称', lang)),
      hCell(tr('分类', lang)),
      hCell(tr('子类型', lang)),
      hCell(tr('启用状态', lang)),
      hCell(tr('分支模式', lang)),
      hCell(tr('备选金额', lang)),
      hCell(tr('金额/月供', lang)),
      hCell(tr('周期与日期', lang)),
      hCell(tr('进阶规则（分阶段/提前还本/提取）', lang)),
      hCell(tr('来源', lang)),
      hCell(tr('备注', lang)),
    ],
    ...entries.map((entry, idx) => {
      const desc = describeEntrySummary(entry, lang);
      return [
        strCell(idx + 1),
        strCell(tr(entry.name, lang)),
        strCell(tr(ENTRY_KIND_META[entry.kind].label, lang)),
        strCell(desc.subKind),
        strCell(entry.isActive ? tr('启用中', lang) : tr('已停用', lang)),
        strCell(describeBranchMode(entry, lang)),
        entry.altAmount ? moneyCell(entry.altAmount) : strCell('—'),
        strCell(desc.amount),
        strCell(desc.schedule),
        strCell(desc.advanced || '—'),
        strCell(entry.source ? tr(entry.source, lang) : '—'),
        strCell(entry.notes ? tr(entry.notes, lang) : '—'),
      ];
    }),
  ];

  // Sheet 3: Full Monthly Breakdown (ALL Columns Expanded!)
  const ownInCols = columns.filter((c) => c.group === 'own_inflow');
  const finInCols = columns.filter((c) => c.group === 'financing_inflow');
  const outCols = columns.filter((c) => c.group === 'outflow');

  const monthlyHeader: XlsxCell[] = [
    hCell(tr('期次', lang)),
    hCell(tr('日期区间', lang)),
    hCell(tr('期初', lang)),
    ...ownInCols.map((c) => hCell(tr(c.label, lang))),
    ...finInCols.map((c) => hCell(`${tr(c.label, lang)} (${tr('融资', lang)})`)),
    hCell(tr('进账合计', lang)),
    ...outCols.map((c) => hCell(tr(c.label, lang))),
    hCell(tr('开支合计', lang)),
    hCell(tr('当期净现金流', lang)),
    hCell(tr('月末余额', lang)),
    hCell(tr('应急备用金', lang)),
    hCell(tr('可花余额', lang)),
    hCell(tr('投资本金', lang)),
    hCell(tr('投资市值', lang)),
    hCell(tr('投资收益', lang)),
    hCell(tr('总资产', lang)),
    hCell(tr('融资欠款', lang)),
    hCell(tr('总净资产', lang)),
    hCell(tr('日内最低余额', lang)),
    hCell(tr('最低余额日期', lang)),
    hCell(tr('恒等式核对', lang)),
  ];

  const monthlyRows: XlsxCell[][] = [
    monthlyHeader,
    ...monthlyViews.map((mv) => [
      strCell(mv.periodIndex === 0 ? tr('过渡期', lang) : `${tr(`第 ${mv.periodIndex} 月`, lang)} (${mv.monthKey})`),
      strCell(`${mv.startDate} ~ ${mv.endDate}`),
      moneyCell(mv.openingBalance),
      ...ownInCols.map((c) => moneyCell(mv.inflowByColumn[c.key] ?? '0')),
      ...finInCols.map((c) => moneyCell(mv.inflowByColumn[c.key] ?? '0')),
      moneyCell(mv.totalInflow, true),
      ...outCols.map((c) => moneyCell(mv.outflowByColumn[c.key] ?? '0')),
      moneyCell(mv.totalOutflow, true),
      moneyCell(mv.netCashflow),
      moneyCell(mv.closingBalance, true),
      moneyCell(mv.reserveAmount),
      moneyCell(mv.availableBuffer, true),
      moneyCell(mv.endingInvestmentPrincipal ?? '0'),
      moneyCell(mv.endingInvestmentBalance ?? '0'),
      moneyCell(mv.endingInvestmentGain ?? '0'),
      moneyCell(mv.endingTotalAssets ?? mv.closingBalance),
      moneyCell(mv.endingFinancingDebt),
      moneyCell(mv.endingNetWorth ?? mv.closingBalance, true),
      moneyCell(mv.minIntradayBalance),
      strCell(mv.minIntradayDate),
      strCell(mv.identityPassed ? tr('通过', lang) : tr('异常', lang)),
    ]),
  ];

  // Sheet 4: Full Daily Event Ledger
  const eventsRows: XlsxCell[][] = [
    [
      hCell('#'),
      hCell(tr('日期', lang)),
      hCell(tr('期次', lang)),
      hCell(tr('事件', lang)),
      hCell(tr('资金性质', lang)),
      hCell(tr('归属列', lang)),
      hCell(tr('现金变动', lang)),
      hCell(tr('变动后余额', lang)),
      hCell(tr('债务变动', lang)),
      hCell(tr('变动后欠款', lang)),
      hCell(tr('确定性', lang)),
      hCell(tr('备注', lang)),
    ],
    ...events.map((ev, idx) => [
      strCell(idx + 1),
      strCell(ev.date),
      strCell(ev.monthKey),
      strCell(tr(ev.title, lang)),
      strCell(
        tr(
          ev.flowType === 'own_inflow'
            ? '自有收入'
            : ev.flowType === 'financing_inflow'
              ? '融资流入'
              : ev.flowType === 'repayment'
                ? '债务偿还'
                : '开支扣款',
          lang,
        ),
      ),
      strCell(tr(ev.columnLabel, lang)),
      moneyCell(ev.signedCashDelta, true),
      moneyCell(ev.balanceAfter),
      moneyCell(ev.debtDelta),
      moneyCell(ev.debtAfter),
      strCell(ev.confirmedStatus === 'confirmed' ? tr('已确认', lang) : tr('分支/待定', lang)),
      strCell(ev.notes ? tr(ev.notes, lang) : ''),
    ]),
  ];

  // Sheet 5: Choice (Do vs Skip) & Probability Branches
  const branchRows: XlsxCell[][] = [];
  if (probabilityReport.decisionComparisons.length > 0) {
    branchRows.push([
      secCell(tr('抉择分支对比（做 vs 不做）', lang)),
      secCell(''),
      secCell(''),
      secCell(''),
      secCell(''),
      secCell(''),
      secCell(''),
      secCell(''),
    ]);
    branchRows.push([
      hCell(tr('抉择项', lang)),
      hCell(tr('金额', lang)),
      hCell(tr('做 · 最低可花', lang)),
      hCell(tr('不做 · 最低可花', lang)),
      hCell(tr('最低可花差额', lang)),
      hCell(tr('做 · 期末净资产', lang)),
      hCell(tr('不做 · 期末净资产', lang)),
      hCell(tr('净资产差额', lang)),
      hCell(tr('做 · 安全率', lang)),
      hCell(tr('不做 · 安全率', lang)),
    ]);
    for (const c of probabilityReport.decisionComparisons) {
      branchRows.push([
        strCell(tr(c.name, lang)),
        moneyCell(c.occursAmount),
        moneyCell(c.doMinAvailableBuffer, true),
        moneyCell(c.skipMinAvailableBuffer, true),
        moneyCell(c.minAvailDelta, true),
        moneyCell(c.doFinalNetWorth),
        moneyCell(c.skipFinalNetWorth),
        moneyCell(c.finalNetWorthDelta),
        pctCell(c.doSafeProbabilityPct),
        pctCell(c.skipSafeProbabilityPct),
      ]);
    }
    branchRows.push([]);
  }
  branchRows.push([
    hCell(tr('分支编号', lang)),
    hCell(tr('分支组合', lang)),
    hCell(tr('类型', lang)),
    hCell(tr('权重/概率', lang)),
    hCell(tr('最低可花余额', lang)),
    hCell(tr('最低余额日', lang)),
    hCell(tr('期末现金', lang)),
    hCell(tr('期末总净资产', lang)),
    hCell(tr('备用金状态', lang)),
  ]);
  for (const br of probabilityReport.branches) {
    branchRows.push([
      strCell(br.id),
      strCell(tr(br.label, lang)),
      strCell(br.isDecisionOnly ? tr('抉择方案', lang) : tr('概率分支', lang)),
      br.isDecisionOnly ? strCell('—') : pctCell(Number(br.probabilityPct)),
      moneyCell(br.minAvailableBuffer, true),
      strCell(br.minDate),
      moneyCell(br.finalBalance),
      moneyCell(br.finalNetWorth, true),
      strCell(br.breachesZero ? tr('现金穿底', lang) : br.breachesReserve ? tr('低于备用金', lang) : tr('安全', lang)),
    ]);
  }

  // Sheet 6: Investments & Assumptions
  const invRows: XlsxCell[][] = [
    [
      hCell(tr('定投账户', lang)),
      hCell(tr('期初持仓', lang)),
      hCell(tr('累计投入本金', lang)),
      hCell(tr('期末市值', lang)),
      hCell(tr('累计收益', lang)),
      hCell(tr('年化收益率', lang)),
      hCell(tr('财富目标', lang)),
      hCell(tr('预计达标月', lang)),
    ],
    ...(invSummary?.plans ?? []).map((p) => [
      strCell(tr(p.name, lang)),
      moneyCell(p.initialPrincipal),
      moneyCell(p.totalContributed),
      moneyCell(p.endingBalance, true),
      moneyCell(p.totalGain, true),
      pctCell(Number(p.effectiveAnnualRatePct)),
      p.targetAmount ? moneyCell(p.targetAmount) : strCell('—'),
      strCell(p.targetReachedMonth ?? '—'),
    ]),
    [],
    [hCell(tr('假设与待确认项', lang)), hCell(tr('状态', lang)), hCell(tr('当前值', lang)), hCell(tr('潜在影响', lang))],
    ...summary.assumptions.items.map((a) => [
      strCell(tr(a.name, lang)),
      strCell(a.confirmedStatus === 'confirmed' ? tr('已确认', lang) : tr('分支/待定', lang)),
      strCell(tr(a.currentValue, lang)),
      strCell(a.impactDescription ? tr(a.impactDescription, lang) : '—'),
    ]),
  ];

  const sheets: XlsxSheet[] = [
    { name: sanitizeSheetName(tr('概览与指标', lang), 'Overview'), rows: overviewRows },
    { name: sanitizeSheetName(tr('条目全量配置', lang), 'Entries'), rows: entriesRows, freezeTopRow: true },
    { name: sanitizeSheetName(tr('月度全明细表', lang), 'Monthly'), rows: monthlyRows, freezeTopRow: true },
    { name: sanitizeSheetName(tr('逐日事件流水', lang), 'DailyEvents'), rows: eventsRows, freezeTopRow: true },
    { name: sanitizeSheetName(tr('抉择与概率分支', lang), 'Branches'), rows: branchRows, freezeTopRow: false },
    { name: sanitizeSheetName(tr('定投与假设清单', lang), 'Investments'), rows: invRows, freezeTopRow: true },
  ];

  const rawMoneyFmt = `"${sym}"#,##0.00;-"${sym}"#,##0.00;"${sym}"0.00`;
  const rawPctFmt = `0.0"%"`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<numFmts count="2">` +
    `<numFmt numFmtId="164" formatCode="${escXml(rawMoneyFmt)}"/>` +
    `<numFmt numFmtId="165" formatCode="${escXml(rawPctFmt)}"/>` +
    `</numFmts>` +
    `<fonts count="3">` +
    `<font><sz val="10"/><name val="Arial"/></font>` +
    `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>` +
    `<font><b/><sz val="10"/><color rgb="FF18181B"/><name val="Arial"/></font>` +
    `</fonts>` +
    `<fills count="4">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FF18181B"/></patternFill></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFF4F4F5"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="2">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border><left/><right/><top/><bottom style="thin"><color rgb="FFD4D4D8"/></bottom><diagonal/></border>` +
    `</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="6">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` + // 0: normal
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>` + // 1: dark section banner
    `<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>` + // 2: table header
    `<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` + // 3: money
    `<xf numFmtId="164" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/>` + // 4: bold money
    `<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` + // 5: percent
    `</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    sheets
      .map(
        (_, i) =>
          `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
      )
      .join('') +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>` +
    sheets
      .map((s, i) => `<sheet name="${escXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('') +
    `</sheets></workbook>`;

  const workbookRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    sheets
      .map(
        (_, i) =>
          `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
      )
      .join('') +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const zipFiles = [
    { path: '[Content_Types].xml', content: contentTypesXml },
    { path: '_rels/.rels', content: rootRelsXml },
    { path: 'xl/workbook.xml', content: workbookXml },
    { path: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { path: 'xl/styles.xml', content: stylesXml },
    ...sheets.map((s, i) => ({
      path: `xl/worksheets/sheet${i + 1}.xml`,
      content: renderSheetXml(s),
    })),
  ];

  return buildZipStore(zipFiles);
}

export function exportFullDetailExcel(input: FullExportInput): void {
  const bytes = buildFullDetailXlsxBytes(input);
  const blob = new Blob([new Uint8Array(bytes)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `${sanitizeFilePart(tr('预流全细节报表', input.lang))}_${sanitizeFilePart(
    tr(input.ledger.name, input.lang),
  )}${input.scenarioName ? `_${sanitizeFilePart(tr(input.scenarioName, input.lang))}` : ''}_${dateTag}.xlsx`;
  triggerBlobDownload(blob, fileName);
}

// ================= 2. Crisp Inline Vector SVG Cashflow Trajectory Builder =================

function buildCashflowSvgChart(
  input: FullExportInput,
  options?: { interactive?: boolean; width?: number; height?: number },
): string {
  const { runData, probabilityReport, lang } = input;
  const { monthlyViews, run } = runData;
  const { summary } = run;
  const W = options?.width ?? 860;
  const H = options?.height ?? 260;
  const padL = 70;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const hasInv = Boolean(summary.investmentSummary?.hasInvestments);
  const hasBranches = probabilityReport.hasBranches;
  const isDecisionOnly = probabilityReport.hasChoiceBranches && !probabilityReport.hasChanceBranches;
  const reserveVal = D(summary.reserveAmount).toNumber();

  const pts = monthlyViews.map((mv, i) => {
    const pm = probabilityReport.expectedMonthly[i];
    return {
      idx: mv.periodIndex,
      label: mv.periodIndex === 0 ? tr('过渡', lang) : `${mv.periodIndex}M`,
      fullLabel: mv.periodIndex === 0 ? tr('过渡期', lang) : mv.monthKey,
      closing: D(mv.closingBalance).toNumber(),
      available: D(mv.availableBuffer).toNumber(),
      netWorth: D(mv.endingNetWorth ?? mv.closingBalance).toNumber(),
      opt: pm ? D(pm.optimisticClosing).toNumber() : D(mv.closingBalance).toNumber(),
      pess: pm ? D(pm.pessimisticClosing).toNumber() : D(mv.closingBalance).toNumber(),
      exp: pm ? D(pm.expectedClosing).toNumber() : D(mv.closingBalance).toNumber(),
    };
  });

  const allVals: number[] = [0, reserveVal];
  for (const p of pts) {
    allVals.push(p.closing, p.opt, p.pess);
    if (hasInv) allVals.push(p.netWorth);
  }
  let minY = Math.min(...allVals);
  let maxY = Math.max(...allVals);
  if (maxY - minY < 100) {
    maxY += 1000;
    minY = Math.min(0, minY - 200);
  }
  const margin = (maxY - minY) * 0.08;
  minY -= margin;
  maxY += margin;

  const xOf = (i: number) =>
    pts.length <= 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW;
  const yOf = (v: number) => padT + (1 - (v - minY) / (maxY - minY)) * plotH;

  const linePath = (getter: (p: (typeof pts)[number]) => number) =>
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(getter(p)).toFixed(1)}`)
      .join(' ');

  const gridTicks = 5;
  const gridLines: string[] = [];
  for (let g = 0; g <= gridTicks; g++) {
    const val = minY + ((maxY - minY) * g) / gridTicks;
    const y = yOf(val);
    gridLines.push(
      `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 4"/>` +
        `<text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.55">${escXml(fmtCompactMoney(val))}</text>`,
    );
  }

  const xStep = Math.max(1, Math.ceil(pts.length / 10));
  const xLabels = pts
    .map((p, i) => {
      if (i !== 0 && i !== pts.length - 1 && i % xStep !== 0) return '';
      return `<text x="${xOf(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity="0.55">${escXml(p.fullLabel)}</text>`;
    })
    .join('');

  let fanPoly = '';
  if (hasBranches && pts.length > 1) {
    const topPts = pts.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.opt).toFixed(1)}`).join(' ');
    const botPts = [...pts]
      .reverse()
      .map((p, ri) => `${xOf(pts.length - 1 - ri).toFixed(1)},${yOf(p.pess).toFixed(1)}`)
      .join(' ');
    fanPoly = `<polygon points="${topPts} ${botPts}" fill="#0F766E" fill-opacity="0.13"/>`;
  }

  const reserveLine =
    reserveVal > 0
      ? `<line x1="${padL}" y1="${yOf(reserveVal).toFixed(1)}" x2="${W - padR}" y2="${yOf(reserveVal).toFixed(1)}" stroke="#DC2626" stroke-width="1.2" stroke-dasharray="4 4" stroke-opacity="0.7"/>` +
        `<text x="${W - padR - 4}" y="${(yOf(reserveVal) - 5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="#DC2626">${escXml(`${tr('备用线', lang)} ${fmtMoney(summary.reserveAmount)}`)}</text>`
      : '';

  const minIdx = pts.findIndex((p) => p.idx === summary.globalMinPeriodIndex);
  const minDot =
    !hasBranches && minIdx >= 0
      ? `<circle cx="${xOf(minIdx).toFixed(1)}" cy="${yOf(pts[minIdx].closing).toFixed(1)}" r="4.5" fill="#DC2626" stroke="#fff" stroke-width="1.8"/>`
      : '';

  const hitDots = options?.interactive
    ? pts
        .map(
          (p, i) =>
            `<circle class="chart-hit" data-idx="${i}" cx="${xOf(i).toFixed(1)}" cy="${yOf(
              hasBranches ? (isDecisionOnly ? p.pess : p.exp) : p.closing,
            ).toFixed(1)}" r="7" fill="transparent" style="cursor:pointer"/>`,
        )
        .join('')
    : '';

  const curves = hasBranches
    ? `<path d="${linePath((p) => p.opt)}" fill="none" stroke="#0F766E" stroke-width="${isDecisionOnly ? '2.2' : '1.6'}" ${isDecisionOnly ? '' : 'stroke-dasharray="5 4"'}/>` +
      `<path d="${linePath((p) => p.pess)}" fill="none" stroke="#DC2626" stroke-width="${isDecisionOnly ? '2.2' : '1.6'}" ${isDecisionOnly ? '' : 'stroke-dasharray="5 4"'}/>` +
      (!isDecisionOnly
        ? `<path d="${linePath((p) => p.exp)}" fill="none" stroke="currentColor" stroke-width="2.3"/>`
        : '')
    : `<path d="${linePath((p) => p.closing)}" fill="none" stroke="#0F766E" stroke-width="2.3"/>` +
      (hasInv
        ? `<path d="${linePath((p) => p.netWorth)}" fill="none" stroke="#7C3AED" stroke-width="1.9" stroke-dasharray="4 3"/>`
        : '');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-height:${H}px;overflow:visible" xmlns="http://www.w3.org/2000/svg">
    ${gridLines.join('')}
    ${xLabels}
    ${fanPoly}
    ${reserveLine}
    ${curves}
    ${minDot}
    ${hitDots}
  </svg>`;
}

// ================= 3. 1-Click Publication-Grade PDF Report (Hidden Print Iframe, Native CJK/Latin/Hangul) =================

export function buildPdfReportHtml(input: FullExportInput): string {
  const { ledger, prePeriod, entries, runData, probabilityReport, lang } = input;
  const { run, columns, monthlyViews, events } = runData;
  const { summary, identityCheck } = run;
  const ownInCols = columns.filter((c) => c.group === 'own_inflow');
  const finInCols = columns.filter((c) => c.group === 'financing_inflow');
  const outCols = columns.filter((c) => c.group === 'outflow');
  const invSummary = summary.investmentSummary;
  const hasInv = Boolean(invSummary?.hasInvestments);
  const svgChart = buildCashflowSvgChart(input, { width: 920, height: 240 });
  const exportedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const brandSvg = `<svg width="26" height="26" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="32" height="32" rx="8" fill="#111827"/>
    <path d="M5 23.5H27" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="2.5 2.5"/>
    <path d="M5.5 21C9.5 21 11.2 16 15.5 16C19.5 16 21 9.5 26.5 8.5" stroke="#2DD4BF" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="26.5" cy="8.5" r="2.2" fill="#99F6E4"/>
  </svg>`;

  return `<!DOCTYPE html>
<html lang="${escHtml(lang)}">
<head>
<meta charset="UTF-8"/>
<title>${escHtml(`${tr('预流', lang)} · ${ledger.name}`)}</title>
<style>
  @page { size: A4 landscape; margin: 11mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 18px 22px; color: #18181B; background: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans JP", "Noto Sans KR", sans-serif;
    font-size: 11px; line-height: 1.48;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #18181B; padding-bottom: 10px; margin-bottom: 14px; }
  .brand { display: flex; align-items: center; gap: 10px; }
  .title { font-size: 17px; font-weight: 800; letter-spacing: -0.02em; }
  .sub { font-size: 10px; color: #71717A; margin-top: 2px; }
  .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 700; background: #CCFBF1; color: #115E59; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi { border: 1px solid #E4E4E7; border-radius: 10px; padding: 10px 12px; background: #FAFAFA; }
  .kpi-l { font-size: 10px; color: #71717A; }
  .kpi-v { font-size: 18px; font-weight: 800; margin-top: 3px; font-variant-numeric: tabular-nums; }
  .kpi-s { font-size: 10px; color: #52525B; margin-top: 2px; font-variant-numeric: tabular-nums; }
  .teal { color: #0F766E; } .rose { color: #DC2626; } .violet { color: #7C3AED; }
  .sec { margin-top: 16px; }
  .sec-t { font-size: 12.5px; font-weight: 700; margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #0F766E; }
  .chart-box { border: 1px solid #E4E4E7; border-radius: 10px; padding: 10px 12px; background: #FFFFFF; break-inside: avoid; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5px; font-variant-numeric: tabular-nums; }
  th, td { border-bottom: 1px solid #E4E4E7; padding: 5px 6px; text-align: right; white-space: nowrap; }
  th { background: #F4F4F5; color: #52525B; font-weight: 700; font-size: 9px; }
  td.l, th.l { text-align: left; white-space: normal; }
  tr { break-inside: avoid; }
  .row-min { background: #FEF3C7; }
  .row-warn { background: #FFE4E6; }
  .row-tp { background: #F0FDFA; }
  .pill { display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 8.5px; font-weight: 700; }
  .pill-v { background: #EDE9FE; color: #5B21B6; }
  .pill-t { background: #CCFBF1; color: #115E59; }
  .pill-g { background: #F4F4F5; color: #52525B; }
  .page-break { page-break-before: always; break-before: page; }
  .footer { margin-top: 16px; border-top: 1px solid #E4E4E7; padding-top: 8px; display: flex; justify-content: space-between; font-size: 9.5px; color: #71717A; }
</style>
</head>
<body>
  <div class="hdr">
    <div class="brand">
      ${brandSvg}
      <div>
        <div class="title">${escHtml(`${ledger.name} · ${tr('现金流预测全细节报告', lang)}`)}</div>
        <div class="sub">${escHtml(`${tr('起算日期', lang)} ${ledger.startDate} · ${tr('起算现金', lang)} ${fmtMoney(ledger.startingCash)} · ${tr('过渡期', lang)} ${fmtMoney(summary.prePeriodSpent)} (${prePeriod.startDate} ~ ${prePeriod.endDate}) · ${tr('推演周期', lang)} ${ledger.horizonMonths} ${tr('个月', lang)}`)}</div>
      </div>
    </div>
    <div style="text-align:right">
      <span class="badge">${escHtml(identityCheck.passed ? `${tr('账平', lang)} ${identityCheck.totalPeriods}/${identityCheck.totalPeriods}` : tr('核对异常', lang))}</span>
      <div class="sub">${escHtml(`${tr('生成时间', lang)}: ${exportedAt}`)}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-l">${escHtml(tr('最低可花余额', lang))}</div>
      <div class="kpi-v ${D(summary.globalMinAvailableBuffer).lt(0) ? 'rose' : 'teal'}">${escHtml(fmtMoney(summary.globalMinAvailableBuffer))}</div>
      <div class="kpi-s">${escHtml(`${tr('最低日', lang)} ${summary.globalMinDate} · ${tr('账面', lang)} ${fmtMoney(summary.globalMinBalance)}`)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-l">${escHtml(tr('应急备用金底线', lang))}</div>
      <div class="kpi-v">${escHtml(fmtMoney(summary.reserveAmount))}</div>
      <div class="kpi-s">${escHtml(summary.reserveCheckFrom ? `${tr('底线起始日', lang)} ${summary.reserveCheckFrom}` : tr('全程生效', lang))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-l">${escHtml(`${tr('期末现金余额', lang)} (${monthlyViews[monthlyViews.length - 1]?.monthKey ?? ''})`)}</div>
      <div class="kpi-v">${escHtml(fmtMoney(summary.finalBalance))}</div>
      <div class="kpi-s">${escHtml(`${tr('前 12 月稳态月结余', lang)} ${fmtDelta(summary.checkpoints.steadyMonthlySurplusFirst12)}`)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-l">${escHtml(hasInv ? tr('期末总净资产', lang) : tr('融资总利息', lang))}</div>
      <div class="kpi-v ${hasInv ? 'violet' : ''}">${escHtml(hasInv ? fmtMoney(summary.finalNetWorth ?? summary.finalBalance) : fmtMoney(summary.totalFinancingInterest))}</div>
      <div class="kpi-s">${escHtml(hasInv && invSummary ? `${tr('含投资市值', lang)} ${fmtMoney(invSummary.totalEndingBalance)}` : `${tr('还款释放拐点', lang)} ${summary.turningPoints.length}`)}</div>
    </div>
  </div>

  <div class="chart-box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <strong style="font-size:11px">${escHtml(tr('资金走势与安全底线', lang))}</strong>
      <span style="font-size:9.5px;color:#71717A">${escHtml(hasInv ? `${tr('绿色实线', lang)}: ${tr('现金余额', lang)} · ${tr('紫色虚线', lang)}: ${tr('总净资产', lang)}` : `${tr('绿色实线', lang)}: ${tr('现金余额', lang)}`)}</span>
    </div>
    ${svgChart}
  </div>

  ${
    probabilityReport.decisionComparisons.length > 0 || probabilityReport.hasBranches
      ? `<div class="sec">
          <h3 class="sec-t">${escHtml(tr('抉择分支（做 / 不做）与概率分支汇总', lang))}</h3>
          ${
            probabilityReport.decisionComparisons.length > 0
              ? `<table style="margin-bottom:10px"><thead><tr>
                  <th class="l">${escHtml(tr('抉择项', lang))}</th>
                  <th>${escHtml(tr('金额', lang))}</th>
                  <th>${escHtml(tr('做 · 最低可花', lang))}</th>
                  <th>${escHtml(tr('不做 · 最低可花', lang))}</th>
                  <th>${escHtml(tr('最低可花差额', lang))}</th>
                  <th>${escHtml(tr('做 · 期末净资产', lang))}</th>
                  <th>${escHtml(tr('不做 · 期末净资产', lang))}</th>
                  <th>${escHtml(tr('净资产差额', lang))}</th>
                </tr></thead><tbody>
                ${probabilityReport.decisionComparisons
                  .map(
                    (c) => `<tr>
                      <td class="l"><strong>${escHtml(tr(c.name, lang))}</strong></td>
                      <td>${escHtml(fmtMoney(c.occursAmount))}</td>
                      <td class="${D(c.doMinAvailableBuffer).lt(0) ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(c.doMinAvailableBuffer))}</strong></td>
                      <td class="${D(c.skipMinAvailableBuffer).lt(0) ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(c.skipMinAvailableBuffer))}</strong></td>
                      <td class="${D(c.minAvailDelta).lt(0) ? 'rose' : 'teal'}">${escHtml(fmtDelta(c.minAvailDelta))}</td>
                      <td>${escHtml(fmtMoney(c.doFinalNetWorth))}</td>
                      <td>${escHtml(fmtMoney(c.skipFinalNetWorth))}</td>
                      <td class="${D(c.finalNetWorthDelta).lt(0) ? 'rose' : 'teal'}">${escHtml(fmtDelta(c.finalNetWorthDelta))}</td>
                    </tr>`,
                  )
                  .join('')}
                </tbody></table>`
              : ''
          }
          <table><thead><tr>
            <th class="l">${escHtml(tr('分支组合', lang))}</th>
            <th>${escHtml(tr('权重/概率', lang))}</th>
            <th>${escHtml(tr('最低可花余额', lang))}</th>
            <th>${escHtml(tr('最低余额日', lang))}</th>
            <th>${escHtml(tr('期末现金', lang))}</th>
            <th>${escHtml(tr('期末总净资产', lang))}</th>
            <th>${escHtml(tr('状态', lang))}</th>
          </tr></thead><tbody>
          ${probabilityReport.branches
            .map(
              (b) => `<tr>
                <td class="l">${escHtml(tr(b.label, lang))}</td>
                <td>${escHtml(b.isDecisionOnly ? tr('抉择方案', lang) : `${b.probabilityPct}%`)}</td>
                <td class="${b.breachesReserve ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(b.minAvailableBuffer))}</strong></td>
                <td>${escHtml(b.minDate)}</td>
                <td>${escHtml(fmtMoney(b.finalBalance))}</td>
                <td>${escHtml(fmtMoney(b.finalNetWorth))}</td>
                <td>${escHtml(b.breachesZero ? tr('余额不足', lang) : b.breachesReserve ? tr('低于备用金', lang) : tr('安全', lang))}</td>
              </tr>`,
            )
            .join('')}
          </tbody></table>
        </div>`
      : ''
  }

  <div class="sec page-break">
    <h3 class="sec-t">${escHtml(`${tr('全部收支与规则明细', lang)} (${entries.length})`)}</h3>
    <table><thead><tr>
      <th class="l">${escHtml(tr('项目名称', lang))}</th>
      <th class="l">${escHtml(tr('分类', lang))}</th>
      <th class="l">${escHtml(tr('分支模式', lang))}</th>
      <th>${escHtml(tr('金额/月供', lang))}</th>
      <th class="l">${escHtml(tr('周期与日期', lang))}</th>
      <th class="l">${escHtml(tr('进阶规则与备注', lang))}</th>
    </tr></thead><tbody>
    ${entries
      .map((e) => {
        const d = describeEntrySummary(e, lang);
        const bm = resolveEntryBranchMode(e);
        const pillCls = bm === 'choice' ? 'pill-v' : bm === 'probability' ? 'pill-t' : 'pill-g';
        return `<tr style="${e.isActive ? '' : 'opacity:0.45'}">
          <td class="l"><strong>${escHtml(tr(e.name, lang))}</strong>${e.isActive ? '' : ` (${escHtml(tr('已停用', lang))})`}</td>
          <td class="l">${escHtml(`${tr(ENTRY_KIND_META[e.kind].short, lang)} · ${d.subKind}`)}</td>
          <td class="l"><span class="pill ${pillCls}">${escHtml(describeBranchMode(e, lang))}</span></td>
          <td><strong>${escHtml(d.amount)}</strong></td>
          <td class="l">${escHtml(d.schedule)}</td>
          <td class="l">${escHtml([d.advanced, e.notes ? tr(e.notes, lang) : ''].filter(Boolean).join(' · ') || '—')}</td>
        </tr>`;
      })
      .join('')}
    </tbody></table>
  </div>

  <div class="sec page-break">
    <h3 class="sec-t">${escHtml(`${tr('月度全明细表', lang)} (${monthlyViews.length})`)}</h3>
    <table><thead><tr>
      <th class="l">${escHtml(tr('期次', lang))}</th>
      <th>${escHtml(tr('期初', lang))}</th>
      ${ownInCols.map((c) => `<th>${escHtml(tr(c.label, lang))}</th>`).join('')}
      ${finInCols.map((c) => `<th>${escHtml(`${tr(c.label, lang)}(${tr('融', lang)})`)}</th>`).join('')}
      <th>${escHtml(tr('进账合计', lang))}</th>
      ${outCols.map((c) => `<th>${escHtml(tr(c.label, lang))}</th>`).join('')}
      <th>${escHtml(tr('开支合计', lang))}</th>
      <th>${escHtml(tr('月末余额', lang))}</th>
      <th>${escHtml(tr('可花余额', lang))}</th>
      ${hasInv ? `<th>${escHtml(tr('投资市值', lang))}</th><th>${escHtml(tr('总净资产', lang))}</th>` : ''}
      <th>${escHtml(tr('融资欠款', lang))}</th>
    </tr></thead><tbody>
    ${monthlyViews
      .map((mv) => {
        const cls = mv.reserveViolation
          ? 'row-warn'
          : mv.periodIndex === summary.globalMinPeriodIndex
            ? 'row-min'
            : '';
        return `<tr class="${cls}">
          <td class="l"><strong>${escHtml(mv.periodIndex === 0 ? tr('过渡期', lang) : `${mv.periodIndex}M ${mv.monthKey}`)}</strong></td>
          <td>${escHtml(fmtMoney(mv.openingBalance))}</td>
          ${ownInCols.map((c) => `<td>${D(mv.inflowByColumn[c.key] ?? '0').gt(0) ? escHtml(fmtMoney(mv.inflowByColumn[c.key])) : '—'}</td>`).join('')}
          ${finInCols.map((c) => `<td>${D(mv.inflowByColumn[c.key] ?? '0').gt(0) ? escHtml(fmtMoney(mv.inflowByColumn[c.key])) : '—'}</td>`).join('')}
          <td class="teal"><strong>${escHtml(fmtMoney(mv.totalInflow))}</strong></td>
          ${outCols.map((c) => `<td>${D(mv.outflowByColumn[c.key] ?? '0').gt(0) ? escHtml(fmtMoney(mv.outflowByColumn[c.key])) : '—'}</td>`).join('')}
          <td><strong>${escHtml(fmtMoney(mv.totalOutflow))}</strong></td>
          <td><strong>${escHtml(fmtMoney(mv.closingBalance))}</strong></td>
          <td class="${D(mv.availableBuffer).lt(0) ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(mv.availableBuffer))}</strong></td>
          ${hasInv ? `<td class="violet">${escHtml(fmtMoney(mv.endingInvestmentBalance ?? '0'))}</td><td><strong>${escHtml(fmtMoney(mv.endingNetWorth ?? mv.closingBalance))}</strong></td>` : ''}
          <td>${D(mv.endingFinancingDebt).gt(0) ? escHtml(fmtMoney(mv.endingFinancingDebt)) : '—'}</td>
        </tr>`;
      })
      .join('')}
    </tbody></table>
  </div>

  <div class="sec page-break">
    <h3 class="sec-t">${escHtml(`${tr('逐日事件流水', lang)} (${events.length})`)}</h3>
    <table><thead><tr>
      <th class="l">${escHtml(tr('日期', lang))}</th>
      <th class="l">${escHtml(tr('事件', lang))}</th>
      <th class="l">${escHtml(tr('归属列', lang))}</th>
      <th>${escHtml(tr('现金变动', lang))}</th>
      <th>${escHtml(tr('当日余额', lang))}</th>
      <th>${escHtml(tr('欠款余额', lang))}</th>
    </tr></thead><tbody>
    ${events
      .map(
        (ev) => `<tr>
          <td class="l">${escHtml(ev.date)}</td>
          <td class="l">${escHtml(tr(ev.title, lang))}</td>
          <td class="l">${escHtml(tr(ev.columnLabel, lang))}</td>
          <td class="${D(ev.signedCashDelta).gte(0) ? 'teal' : ''}"><strong>${escHtml(fmtDelta(ev.signedCashDelta))}</strong></td>
          <td>${escHtml(fmtMoney(ev.balanceAfter))}</td>
          <td>${D(ev.debtAfter).gt(0) ? escHtml(fmtMoney(ev.debtAfter)) : '—'}</td>
        </tr>`,
      )
      .join('')}
    </tbody></table>
  </div>

  <div class="footer">
    <span>${escHtml(`${tr('预流', lang)} · ${tr('只读分析报告（纯客观算账，不含任何编辑项）', lang)}`)}</span>
    <span>${escHtml(`${tr('数据基准', lang)}: ${ledger.startDate} · ${exportedAt}`)}</span>
  </div>
</body>
</html>`;
}

export function exportFullPdfReport(input: FullExportInput): void {
  const html = buildPdfReportHtml(input);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => iframe.remove(), 1200);
  };
  iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(cleanup, 15000);
  }, 120);
}

// ================= 4. Standalone Zero-Edit Read-Only Interactive HTML Page =================

export function buildReadOnlyHtmlDocument(input: FullExportInput): string {
  const { ledger, prePeriod, entries, runData, probabilityReport, lang } = input;
  const { run, columns, monthlyViews, events } = runData;
  const { summary, identityCheck } = run;
  const ownInCols = columns.filter((c) => c.group === 'own_inflow');
  const finInCols = columns.filter((c) => c.group === 'financing_inflow');
  const outCols = columns.filter((c) => c.group === 'outflow');
  const invSummary = summary.investmentSummary;
  const hasInv = Boolean(invSummary?.hasInvestments);
  const exportedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const svgChart = buildCashflowSvgChart(input, { interactive: true, width: 920, height: 270 });

  // Pre-localized interactive tooltip payload (zero external scripts!)
  const chartPointsJson = JSON.stringify(
    monthlyViews.map((mv) => ({
      label: mv.periodIndex === 0 ? tr('过渡期', lang) : `${tr(`第 ${mv.periodIndex} 月`, lang)} (${mv.monthKey})`,
      closing: fmtMoney(mv.closingBalance),
      available: fmtMoney(mv.availableBuffer),
      inflow: fmtMoney(mv.totalInflow),
      outflow: fmtMoney(mv.totalOutflow),
      netWorth: fmtMoney(mv.endingNetWorth ?? mv.closingBalance),
      debt: fmtMoney(mv.endingFinancingDebt),
    })),
  ).replace(/</g, '\\u003c');

  const monthKeys = Array.from(new Set(events.map((e) => e.monthKey)));

  return `<!DOCTYPE html>
<html lang="${escHtml(lang)}">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${escHtml(`${tr('预流', lang)} · ${ledger.name} (${tr('只读视图', lang)})`)}</title>
<style>
  :root {
    --bg: #F6F6F4; --card: #FFFFFF; --muted: #F4F4F5; --border: #E4E4E7;
    --fg: #18181B; --sub: #71717A; --teal: #0F766E; --rose: #DC2626; --violet: #7C3AED;
  }
  [data-theme="dark"] {
    --bg: #0C0C0E; --card: #141418; --muted: #1E1E24; --border: #27272E;
    --fg: #F4F4F5; --sub: #A1A1AA; --teal: #2DD4BF; --rose: #FB7185; --violet: #A78BFA;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: var(--bg); color: var(--fg);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans JP", "Noto Sans KR", sans-serif;
    font-size: 13px; line-height: 1.5;
  }
  .topbar {
    position: sticky; top: 0; z-index: 20; border-bottom: 1px solid var(--border);
    background: var(--card); padding: 10px 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
  }
  .brand { display: flex; align-items: center; gap: 10px; }
  .ro-pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: rgba(15,118,110,0.12); color: var(--teal); }
  .tabs { display: flex; gap: 4px; background: var(--muted); padding: 3px; border-radius: 10px; }
  .tab { border: 0; background: transparent; color: var(--sub); padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
  .tab.active { background: var(--card); color: var(--fg); box-shadow: 0 1px 2px rgba(0,0,0,0.08); }
  .btn { border: 1px solid var(--border); background: var(--card); color: var(--fg); padding: 6px 11px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
  .wrap { max-width: 1280px; margin: 0 auto; padding: 18px 20px 40px; }
  .panel { display: none; } .panel.active { display: block; }
  .grid4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 16px; margin-bottom: 16px; }
  .kpi-l { font-size: 11px; color: var(--sub); }
  .kpi-v { font-size: 24px; font-weight: 800; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .kpi-s { font-size: 11px; color: var(--sub); margin-top: 4px; font-variant-numeric: tabular-nums; }
  .teal { color: var(--teal); } .rose { color: var(--rose); } .violet { color: var(--violet); }
  .tbl-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
  th, td { border-bottom: 1px solid var(--border); padding: 8px 10px; text-align: right; white-space: nowrap; }
  th { color: var(--sub); font-weight: 600; font-size: 11px; background: var(--muted); }
  th.l, td.l { text-align: left; white-space: normal; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 700; }
  .b-v { background: rgba(124,58,237,0.14); color: var(--violet); }
  .b-t { background: rgba(15,118,110,0.14); color: var(--teal); }
  .b-g { background: var(--muted); color: var(--sub); }
  .detail-col { display: none; }
  .show-in .in-col, .show-out .out-col { display: table-cell; }
  .tip { min-height: 28px; padding: 6px 10px; border-radius: 8px; background: var(--muted); font-size: 11.5px; color: var(--sub); margin-top: 8px; font-variant-numeric: tabular-nums; }
  .footer { text-align: center; font-size: 11px; color: var(--sub); margin-top: 24px; }
  @media print { .topbar .tabs, .topbar .actions, .no-print { display: none !important; } .panel { display: block !important; page-break-after: always; } }
</style>
</head>
<body>
  <header class="topbar">
    <div class="brand">
      <svg width="26" height="26" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="#111827"/><path d="M5 23.5H27" stroke="#5EEAD4" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="2.5 2.5"/><path d="M5.5 21C9.5 21 11.2 16 15.5 16C19.5 16 21 9.5 26.5 8.5" stroke="#2DD4BF" stroke-width="2.4" stroke-linecap="round"/><circle cx="26.5" cy="8.5" r="2.2" fill="#99F6E4"/></svg>
      <div>
        <div style="font-weight:800;font-size:14px">${escHtml(ledger.name)}</div>
        <div style="font-size:11px;color:var(--sub)">${escHtml(`${tr('起算日期', lang)} ${ledger.startDate} · ${ledger.horizonMonths} ${tr('个月', lang)} · ${identityCheck.passed ? tr('账平', lang) : tr('核对异常', lang)}`)}</div>
      </div>
      <span class="ro-pill">${escHtml(tr('只读视图 · 不可编辑', lang))}</span>
    </div>

    <nav class="tabs" role="tablist">
      <button type="button" class="tab active" data-tab="overview">${escHtml(tr('总览', lang))}</button>
      <button type="button" class="tab" data-tab="entries">${escHtml(`${tr('条目', lang)} (${entries.length})`)}</button>
      <button type="button" class="tab" data-tab="monthly">${escHtml(tr('月度明细', lang))}</button>
      <button type="button" class="tab" data-tab="events">${escHtml(`${tr('逐日流水', lang)} (${events.length})`)}</button>
    </nav>

    <div class="actions" style="display:flex;gap:8px">
      <button type="button" class="btn" id="themeBtn">${escHtml(tr('切换明暗', lang))}</button>
      <button type="button" class="btn" onclick="window.print()">${escHtml(tr('打印 / 存为 PDF', lang))}</button>
    </div>
  </header>

  <main class="wrap">
    <!-- 1. Overview -->
    <section id="panel-overview" class="panel active">
      <div class="grid4">
        <div class="card" style="margin:0">
          <div class="kpi-l">${escHtml(tr('最低可花余额', lang))}</div>
          <div class="kpi-v ${D(summary.globalMinAvailableBuffer).lt(0) ? 'rose' : 'teal'}">${escHtml(fmtMoney(summary.globalMinAvailableBuffer))}</div>
          <div class="kpi-s">${escHtml(`${tr('最低日', lang)} ${summary.globalMinDate} · ${tr('账面', lang)} ${fmtMoney(summary.globalMinBalance)}`)}</div>
        </div>
        <div class="card" style="margin:0">
          <div class="kpi-l">${escHtml(tr('应急备用金底线', lang))}</div>
          <div class="kpi-v">${escHtml(fmtMoney(summary.reserveAmount))}</div>
          <div class="kpi-s">${escHtml(`${tr('起算现金', lang)} ${fmtMoney(ledger.startingCash)} · ${tr('过渡期', lang)} ${fmtMoney(summary.prePeriodSpent)}`)}</div>
        </div>
        <div class="card" style="margin:0">
          <div class="kpi-l">${escHtml(tr('期末现金余额', lang))}</div>
          <div class="kpi-v">${escHtml(fmtMoney(summary.finalBalance))}</div>
          <div class="kpi-s">${escHtml(`${tr('前 12 月稳态月结余', lang)} ${fmtDelta(summary.checkpoints.steadyMonthlySurplusFirst12)}`)}</div>
        </div>
        <div class="card" style="margin:0">
          <div class="kpi-l">${escHtml(hasInv ? tr('期末总净资产', lang) : tr('还款释放拐点', lang))}</div>
          <div class="kpi-v ${hasInv ? 'violet' : ''}">${escHtml(hasInv ? fmtMoney(summary.finalNetWorth ?? summary.finalBalance) : String(summary.turningPoints.length))}</div>
          <div class="kpi-s">${escHtml(hasInv && invSummary ? `${tr('投资市值', lang)} ${fmtMoney(invSummary.totalEndingBalance)}` : `${prePeriod.startDate} ~ ${prePeriod.endDate}`)}</div>
        </div>
      </div>

      <div class="card">
        <div style="font-weight:700;margin-bottom:8px">${escHtml(tr('资金走势与安全底线', lang))}</div>
        ${svgChart}
        <div class="tip" id="chartTip">${escHtml(tr('将鼠标移至曲线节点查看各月精确数据', lang))}</div>
      </div>

      ${
        probabilityReport.decisionComparisons.length > 0
          ? `<div class="card"><div style="font-weight:700;margin-bottom:10px">${escHtml(tr('抉择分支对比（做 vs 不做）', lang))}</div>
              <div class="tbl-wrap"><table><thead><tr>
                <th class="l">${escHtml(tr('抉择项', lang))}</th>
                <th>${escHtml(tr('做 · 最低可花', lang))}</th>
                <th>${escHtml(tr('不做 · 最低可花', lang))}</th>
                <th>${escHtml(tr('最低可花差额', lang))}</th>
                <th>${escHtml(tr('做 · 期末净资产', lang))}</th>
                <th>${escHtml(tr('不做 · 期末净资产', lang))}</th>
                <th>${escHtml(tr('净资产差额', lang))}</th>
              </tr></thead><tbody>
              ${probabilityReport.decisionComparisons
                .map(
                  (c) => `<tr>
                    <td class="l"><strong>${escHtml(tr(c.name, lang))}</strong> (${escHtml(fmtMoney(c.occursAmount))})</td>
                    <td class="${D(c.doMinAvailableBuffer).lt(0) ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(c.doMinAvailableBuffer))}</strong></td>
                    <td class="${D(c.skipMinAvailableBuffer).lt(0) ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(c.skipMinAvailableBuffer))}</strong></td>
                    <td class="${D(c.minAvailDelta).lt(0) ? 'rose' : 'teal'}">${escHtml(fmtDelta(c.minAvailDelta))}</td>
                    <td>${escHtml(fmtMoney(c.doFinalNetWorth))}</td>
                    <td>${escHtml(fmtMoney(c.skipFinalNetWorth))}</td>
                    <td class="${D(c.finalNetWorthDelta).lt(0) ? 'rose' : 'teal'}">${escHtml(fmtDelta(c.finalNetWorthDelta))}</td>
                  </tr>`,
                )
                .join('')}
              </tbody></table></div></div>`
          : ''
      }

      ${
        probabilityReport.hasBranches
          ? `<div class="card"><div style="font-weight:700;margin-bottom:10px">${escHtml(`${tr('全部分支轨迹', lang)} (${probabilityReport.branchCount})`)}</div>
              <div class="tbl-wrap"><table><thead><tr>
                <th class="l">${escHtml(tr('分支组合', lang))}</th>
                <th>${escHtml(tr('权重/概率', lang))}</th>
                <th>${escHtml(tr('最低可花余额', lang))}</th>
                <th>${escHtml(tr('最低余额日', lang))}</th>
                <th>${escHtml(tr('期末总净资产', lang))}</th>
                <th>${escHtml(tr('状态', lang))}</th>
              </tr></thead><tbody>
              ${probabilityReport.branches
                .map(
                  (b) => `<tr>
                    <td class="l">${escHtml(tr(b.label, lang))}</td>
                    <td>${escHtml(b.isDecisionOnly ? tr('抉择方案', lang) : `${b.probabilityPct}%`)}</td>
                    <td class="${b.breachesReserve ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(b.minAvailableBuffer))}</strong></td>
                    <td>${escHtml(b.minDate)}</td>
                    <td>${escHtml(fmtMoney(b.finalNetWorth))}</td>
                    <td>${escHtml(b.breachesZero ? tr('余额不足', lang) : b.breachesReserve ? tr('低于备用金', lang) : tr('安全', lang))}</td>
                  </tr>`,
                )
                .join('')}
              </tbody></table></div></div>`
          : ''
      }

      ${
        summary.turningPoints.length > 0
          ? `<div class="card"><div style="font-weight:700;margin-bottom:10px">${escHtml(tr('还款释放拐点', lang))}</div>
              <div class="tbl-wrap"><table><thead><tr>
                <th class="l">${escHtml(tr('月份', lang))}</th>
                <th>${escHtml(tr('当月新增释放', lang))}</th>
                <th>${escHtml(tr('累计月释放', lang))}</th>
                <th>${escHtml(tr('该月后月结余', lang))}</th>
              </tr></thead><tbody>
              ${summary.turningPoints
                .map(
                  (tp) => `<tr>
                    <td class="l"><strong>${escHtml(`${tp.monthKey} (${tr(`第 ${tp.periodIndex} 月`, lang)})`)}</strong></td>
                    <td class="teal"><strong>+${escHtml(fmtMoney(tp.releasedAmount))}</strong></td>
                    <td>+${escHtml(fmtMoney(tp.cumulativeReleased))}</td>
                    <td>${escHtml(fmtDelta(tp.monthlyNetAfter))}</td>
                  </tr>`,
                )
                .join('')}
              </tbody></table></div></div>`
          : ''
      }
    </section>

    <!-- 2. Entries (Zero Edit Controls) -->
    <section id="panel-entries" class="panel">
      <div class="card">
        <div style="font-weight:700;margin-bottom:10px">${escHtml(`${tr('全部条目与规则明细（只读）', lang)} (${entries.length})`)}</div>
        <div class="tbl-wrap"><table><thead><tr>
          <th class="l">${escHtml(tr('项目名称', lang))}</th>
          <th class="l">${escHtml(tr('分类', lang))}</th>
          <th class="l">${escHtml(tr('分支模式', lang))}</th>
          <th>${escHtml(tr('金额/月供', lang))}</th>
          <th class="l">${escHtml(tr('周期与日期', lang))}</th>
          <th class="l">${escHtml(tr('进阶规则与备注', lang))}</th>
        </tr></thead><tbody>
        ${entries
          .map((e) => {
            const d = describeEntrySummary(e, lang);
            const bm = resolveEntryBranchMode(e);
            const cls = bm === 'choice' ? 'b-v' : bm === 'probability' ? 'b-t' : 'b-g';
            return `<tr style="${e.isActive ? '' : 'opacity:0.45'}">
              <td class="l"><strong>${escHtml(tr(e.name, lang))}</strong>${e.isActive ? '' : ` (${escHtml(tr('已停用', lang))})`}</td>
              <td class="l">${escHtml(`${tr(ENTRY_KIND_META[e.kind].short, lang)} · ${d.subKind}`)}</td>
              <td class="l"><span class="badge ${cls}">${escHtml(describeBranchMode(e, lang))}</span></td>
              <td><strong>${escHtml(d.amount)}</strong></td>
              <td class="l">${escHtml(d.schedule)}</td>
              <td class="l">${escHtml([d.advanced, e.notes ? tr(e.notes, lang) : ''].filter(Boolean).join(' · ') || '—')}</td>
            </tr>`;
          })
          .join('')}
        </tbody></table></div>
      </div>
    </section>

    <!-- 3. Monthly Table (Zero Edit Controls) -->
    <section id="panel-monthly" class="panel">
      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
          <div style="font-weight:700">${escHtml(`${tr('月度全明细表', lang)} (${monthlyViews.length})`)}</div>
          <div class="no-print" style="display:flex;gap:8px">
            <button type="button" class="btn" id="toggleInBtn">${escHtml(tr('进账拆列', lang))}</button>
            <button type="button" class="btn" id="toggleOutBtn">${escHtml(tr('开支拆列', lang))}</button>
          </div>
        </div>
        <div class="tbl-wrap" id="monthlyTblWrap"><table><thead><tr>
          <th class="l">${escHtml(tr('期次', lang))}</th>
          <th>${escHtml(tr('期初', lang))}</th>
          ${ownInCols.map((c) => `<th class="detail-col in-col">${escHtml(tr(c.label, lang))}</th>`).join('')}
          ${finInCols.map((c) => `<th class="detail-col in-col">${escHtml(`${tr(c.label, lang)}(${tr('融', lang)})`)}</th>`).join('')}
          <th>${escHtml(tr('进账合计', lang))}</th>
          ${outCols.map((c) => `<th class="detail-col out-col">${escHtml(tr(c.label, lang))}</th>`).join('')}
          <th>${escHtml(tr('开支合计', lang))}</th>
          <th>${escHtml(tr('月末余额', lang))}</th>
          <th>${escHtml(tr('可花余额', lang))}</th>
          ${hasInv ? `<th>${escHtml(tr('投资市值', lang))}</th><th>${escHtml(tr('总净资产', lang))}</th>` : ''}
          <th>${escHtml(tr('融资欠款', lang))}</th>
          <th>${escHtml(tr('核对', lang))}</th>
        </tr></thead><tbody>
        ${monthlyViews
          .map(
            (mv) => `<tr>
              <td class="l"><strong>${escHtml(mv.periodIndex === 0 ? tr('过渡期', lang) : `${tr(`第 ${mv.periodIndex} 月`, lang)} · ${mv.monthKey}`)}</strong></td>
              <td>${escHtml(fmtMoney(mv.openingBalance))}</td>
              ${ownInCols.map((c) => `<td class="detail-col in-col">${D(mv.inflowByColumn[c.key] ?? '0').gt(0) ? escHtml(fmtMoney(mv.inflowByColumn[c.key])) : '—'}</td>`).join('')}
              ${finInCols.map((c) => `<td class="detail-col in-col">${D(mv.inflowByColumn[c.key] ?? '0').gt(0) ? escHtml(fmtMoney(mv.inflowByColumn[c.key])) : '—'}</td>`).join('')}
              <td class="teal"><strong>${escHtml(fmtMoney(mv.totalInflow))}</strong></td>
              ${outCols.map((c) => `<td class="detail-col out-col">${D(mv.outflowByColumn[c.key] ?? '0').gt(0) ? escHtml(fmtMoney(mv.outflowByColumn[c.key])) : '—'}</td>`).join('')}
              <td><strong>${escHtml(fmtMoney(mv.totalOutflow))}</strong></td>
              <td><strong>${escHtml(fmtMoney(mv.closingBalance))}</strong></td>
              <td class="${D(mv.availableBuffer).lt(0) ? 'rose' : 'teal'}"><strong>${escHtml(fmtMoney(mv.availableBuffer))}</strong></td>
              ${hasInv ? `<td class="violet">${escHtml(fmtMoney(mv.endingInvestmentBalance ?? '0'))}</td><td><strong>${escHtml(fmtMoney(mv.endingNetWorth ?? mv.closingBalance))}</strong></td>` : ''}
              <td>${D(mv.endingFinancingDebt).gt(0) ? escHtml(fmtMoney(mv.endingFinancingDebt)) : '—'}</td>
              <td class="${mv.identityPassed ? 'teal' : 'rose'}">${mv.identityPassed ? '✓' : '!'}</td>
            </tr>`,
          )
          .join('')}
        </tbody></table></div>
      </div>
    </section>

    <!-- 4. Daily Events (Zero Edit Controls) -->
    <section id="panel-events" class="panel">
      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
          <div style="font-weight:700">${escHtml(`${tr('逐日事件流水', lang)} (${events.length})`)}</div>
          <div class="no-print" style="display:flex;flex-wrap:wrap;gap:4px" id="monthFilters">
            <button type="button" class="btn" data-mk="ALL">${escHtml(tr('全部', lang))}</button>
            ${monthKeys
              .slice(0, 14)
              .map((mk) => `<button type="button" class="btn" data-mk="${escHtml(mk)}">${escHtml(mk === 'PRE' ? tr('过渡期', lang) : mk)}</button>`)
              .join('')}
          </div>
        </div>
        <div class="tbl-wrap"><table><thead><tr>
          <th class="l">${escHtml(tr('日期', lang))}</th>
          <th class="l">${escHtml(tr('事件', lang))}</th>
          <th class="l">${escHtml(tr('归属列', lang))}</th>
          <th>${escHtml(tr('现金变动', lang))}</th>
          <th>${escHtml(tr('当日余额', lang))}</th>
          <th>${escHtml(tr('欠款余额', lang))}</th>
        </tr></thead><tbody id="eventsBody">
        ${events
          .map(
            (ev) => `<tr data-mk="${escHtml(ev.monthKey)}">
              <td class="l">${escHtml(ev.date)}</td>
              <td class="l"><strong>${escHtml(tr(ev.title, lang))}</strong></td>
              <td class="l">${escHtml(tr(ev.columnLabel, lang))}</td>
              <td class="${D(ev.signedCashDelta).gte(0) ? 'teal' : ''}"><strong>${escHtml(fmtDelta(ev.signedCashDelta))}</strong></td>
              <td>${escHtml(fmtMoney(ev.balanceAfter))}</td>
              <td>${D(ev.debtAfter).gt(0) ? escHtml(fmtMoney(ev.debtAfter)) : '—'}</td>
            </tr>`,
          )
          .join('')}
        </tbody></table></div>
      </div>
    </section>

    <div class="footer">${escHtml(`${tr('预流', lang)} · ${tr('独立只读报告页面（不含任何编辑功能）', lang)} · ${exportedAt}`)}</div>
  </main>

  <script>
    (function(){
      var pts = ${chartPointsJson};
      var lblClose = ${JSON.stringify(tr('月末余额', lang))};
      var lblAvail = ${JSON.stringify(tr('可花余额', lang))};
      var lblIn = ${JSON.stringify(tr('进账', lang))};
      var lblOut = ${JSON.stringify(tr('开支', lang))};
      var lblNW = ${JSON.stringify(tr('总净资产', lang))};
      var tip = document.getElementById('chartTip');
      document.querySelectorAll('.chart-hit').forEach(function(el){
        el.addEventListener('mouseenter', function(){
          var p = pts[Number(el.getAttribute('data-idx'))];
          if (p && tip) {
            tip.textContent = p.label + '  ·  ' + lblClose + ' ' + p.closing + '  ·  ' + lblAvail + ' ' + p.available + '  ·  ' + lblIn + ' +' + p.inflow + '  ·  ' + lblOut + ' -' + p.outflow + '  ·  ' + lblNW + ' ' + p.netWorth;
          }
        });
      });
      document.querySelectorAll('.tab').forEach(function(btn){
        btn.addEventListener('click', function(){
          document.querySelectorAll('.tab').forEach(function(b){ b.classList.remove('active'); });
          document.querySelectorAll('.panel').forEach(function(p){ p.classList.remove('active'); });
          btn.classList.add('active');
          var target = document.getElementById('panel-' + btn.getAttribute('data-tab'));
          if (target) target.classList.add('active');
        });
      });
      var wrap = document.getElementById('monthlyTblWrap');
      var inBtn = document.getElementById('toggleInBtn');
      var outBtn = document.getElementById('toggleOutBtn');
      if (inBtn && wrap) inBtn.addEventListener('click', function(){ wrap.classList.toggle('show-in'); });
      if (outBtn && wrap) outBtn.addEventListener('click', function(){ wrap.classList.toggle('show-out'); });
      document.querySelectorAll('#monthFilters button').forEach(function(btn){
        btn.addEventListener('click', function(){
          var mk = btn.getAttribute('data-mk');
          document.querySelectorAll('#eventsBody tr').forEach(function(trEl){
            trEl.style.display = (mk === 'ALL' || trEl.getAttribute('data-mk') === mk) ? '' : 'none';
          });
        });
      });
      var themeBtn = document.getElementById('themeBtn');
      if (themeBtn) themeBtn.addEventListener('click', function(){
        var cur = document.documentElement.getAttribute('data-theme');
        document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
      });
    })();
  </script>
</body>
</html>`;
}

export function exportReadOnlyHtmlPage(input: FullExportInput): void {
  const html = buildReadOnlyHtmlDocument(input);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `${sanitizeFilePart(tr('预流只读报告', input.lang))}_${sanitizeFilePart(
    tr(input.ledger.name, input.lang),
  )}_${dateTag}.html`;
  triggerBlobDownload(blob, fileName);
}
