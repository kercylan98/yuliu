import { D, toExactStr } from './decimal.js';
import { addMonths, formatIsoDate } from './engine.js';
import type {
  Entry,
  EntryKind,
  FinancingPayload,
  IncomePayload,
  InvestmentPayload,
  LiabilityPayload,
  OneoffPayload,
  RecurringPayload,
} from './types.js';

export interface QuickParseContext {
  baseDate: string; // YYYY-MM-DD
  firstMonthKey: string; // YYYY-MM
  paydayDay: number;
}

export type ParsedCommandItem =
  | {
      id: string;
      action: 'update_starting_cash';
      label: string;
      summary: string;
      amount: string;
      rawText: string;
    }
  | {
      id: string;
      action: 'update_reserve';
      label: string;
      summary: string;
      amount: string;
      rawText: string;
    }
  | {
      id: string;
      action: 'create_entry';
      label: string;
      summary: string;
      kind: Exclude<EntryKind, 'reserve'>;
      entryInput: Omit<Entry, 'id' | 'ledgerId' | 'code' | 'createdAt' | 'updatedAt' | 'sortOrder'>;
      rawText: string;
    };

const EN_MONTH_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const EN_MONTH_RE_PART =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

/** Parse multilingual numeric expressions like "1.5万", "50萬", "3만", "18k", "500K", "1.2M", "¥2000", "$3,500" */
function parseAmountToken(raw: string): number | null {
  const clean = raw
    .replace(/^(?:NT\$|HK\$|US\$)/i, '')
    .replace(/[¥￥$€£₩,\s]/g, '');
  const m = clean.match(/^(\d+(?:\.\d+)?)(万|萬|만|w|W|千|k|K|m|M)?$/);
  if (!m) return null;
  let val = Number(m[1]);
  if (!Number.isFinite(val)) return null;
  const unit = m[2];
  if (unit === '万' || unit === '萬' || unit === '만' || unit === 'w' || unit === 'W') val *= 10000;
  else if (unit === '千' || unit === 'k' || unit === 'K') val *= 1000;
  else if (unit === 'm' || unit === 'M') val *= 1000000;
  return val;
}

/** Extract primary monetary amount from a clause, skipping dates, days, periods, rates, probabilities, tickers, and targets */
function extractMainAmount(clause: string): number | null {
  const enMonthRe = new RegExp(`(?:next|this)?\\s*\\b(?:${EN_MONTH_RE_PART})\\b(?:\\s+\\d{1,4})?`, 'gi');
  const masked = clause
    .replace(/\d{4}[-年/.]\d{1,2}(?:[-月/.]\d{1,2}[日号號일]?)?/g, ' ')
    .replace(/(?:明年|今年|后年|後年|来年|來年|내년|올해|후년)?\s*\d{1,2}\s*[月월](?:\s*\d{1,2}\s*[日号號일])?/g, ' ')
    .replace(enMonthRe, ' ')
    .replace(/(?:on\s+)?\bday\s*\d{1,2}(?:st|nd|rd|th)?\b/gi, ' ')
    .replace(/\b\d{1,2}(?:st|nd|rd|th)\b/gi, ' ')
    .replace(/\d{1,2}\s*[日号號일]/g, ' ')
    .replace(/(?:年化|月化|年率|月率|利率|收益|收益率|概率|機率|確率|확률|연율|연|월)\s*[+-]?\d+(?:\.\d+)?\s*%?/gi, ' ')
    .replace(/@\s*[+-]?\d+(?:\.\d+)?\s*%(?:\s*\/\s*(?:yr|year|mo|month|年|月))?/gi, ' ')
    .replace(/\(\s*\d{1,3}\s*%\s*(?:odds|chance|prob(?:ability)?)?\s*\)/gi, ' ')
    .replace(/[+-]?\d+(?:\.\d+)?\s*%(?:\s*(?:odds|chance|prob(?:ability)?|\/\s*(?:yr|year|mo|month)))?/gi, ' ')
    .replace(/(?:剩|分|共|持续|持續|残|残り|잔여|총)?\s*\d+\s*(?:期|个月|個月|ヶ月|か月|개월|回|年|년)/g, ' ')
    .replace(/(?:\bx\b|×|\bfor\b)\s*\d+\s*(?:mo(?:nths?)?|mos|periods?|installments?|payments?|yrs?|years?)\b(?:\s*left)?/gi, ' ')
    .replace(/\b\d+\s*(?:mo(?:nths?)?|mos|periods?|installments?|payments?)\s*left\b/gi, ' ')
    .replace(/(?:目标|目標|攒到|攢到|목표|goal|target)\s*(?:NT\$|HK\$|US\$)?[¥￥$€£₩]?\s*\d+(?:,\d{3})*(?:\.\d+)?(?:万|萬|만|千|[wWkKmM](?![a-zA-Z]))?/gi, ' ')
    .replace(/(?:沪深|滬深|标普|標普|中证|中證|S&P\s*|CSI\s*|NASDAQ\s*)\d{2,3}\b/gi, ' ');

  const matches = masked.match(
    /(?:NT\$|HK\$|US\$)?[¥￥$€£₩]?\d+(?:,\d{3})*(?:\.\d+)?(?:万|萬|만|千|[wWkKmM](?![a-zA-Z]))?/g,
  );
  if (!matches || matches.length === 0) return null;
  let best: number | null = null;
  for (const tok of matches) {
    const v = parseAmountToken(tok);
    if (v !== null && v > 0 && (best === null || v > best)) {
      best = v;
    }
  }
  return best;
}

function extractDayOfMonth(clause: string, fallback: number): number {
  const m =
    clause.match(/(\d{1,2})\s*[日号號일]/) ||
    clause.match(/\bday\s*(\d{1,2})(?:st|nd|rd|th)?\b/i) ||
    clause.match(/\bon\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/i);
  if (!m) return fallback;
  return Math.max(1, Math.min(31, Number(m[1]) || fallback));
}

function extractMonthNumber(clause: string): number | null {
  const cjk = clause.match(/(?<![每매\d])(\d{1,2})\s*[月월]/);
  if (cjk) return Math.max(1, Math.min(12, Number(cjk[1])));
  const en = clause.match(new RegExp(`\\b(${EN_MONTH_RE_PART})\\b`, 'i'));
  if (en) return EN_MONTH_MAP[en[1].toLowerCase()] ?? null;
  return null;
}

function extractTargetDate(clause: string, baseDate: string): string {
  const baseY = Number(baseDate.slice(0, 4));
  const baseM = Number(baseDate.slice(5, 7));

  const iso = clause.match(/(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?/);
  if (iso) {
    return formatIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3] || 15));
  }
  const ymCjk = clause.match(/(\d{4})[年년]\s*(\d{1,2})[月월](?:\s*(\d{1,2})[日号號일])?/);
  if (ymCjk) {
    return formatIsoDate(Number(ymCjk[1]), Number(ymCjk[2]), Number(ymCjk[3] || 15));
  }
  const nextYrM = clause.match(
    /(明年|后年|後年|今年|来年|來年|내년|올해|후년)\s*(\d{1,2})\s*[月월](?:\s*(\d{1,2})\s*[日号號일])?/,
  );
  if (nextYrM) {
    const kw = nextYrM[1];
    const offset =
      kw === '明年' || kw === '来年' || kw === '來年' || kw === '내년'
        ? 1
        : kw === '后年' || kw === '後年' || kw === '후년'
          ? 2
          : 0;
    return formatIsoDate(baseY + offset, Number(nextYrM[2]), Number(nextYrM[3] || 15));
  }
  const enMonthYear = clause.match(new RegExp(`\\b(${EN_MONTH_RE_PART})\\s+(\\d{4})\\b`, 'i'));
  if (enMonthYear) {
    const mNum = EN_MONTH_MAP[enMonthYear[1].toLowerCase()] ?? baseM;
    return formatIsoDate(Number(enMonthYear[2]), mNum, 15);
  }
  const enRelMonth = clause.match(
    new RegExp(`\\b(next|this)\\s+(${EN_MONTH_RE_PART})\\b(?:\\s+(\\d{1,2}))?`, 'i'),
  );
  if (enRelMonth) {
    const mNum = EN_MONTH_MAP[enRelMonth[2].toLowerCase()] ?? baseM;
    const isNext = enRelMonth[1].toLowerCase() === 'next';
    const yNum = isNext && mNum <= baseM ? baseY + 1 : isNext && baseM >= 10 ? baseY + 1 : baseY;
    return formatIsoDate(yNum, mNum, Number(enRelMonth[3] || 15));
  }
  if (/下个?月|下個月|来月|來月|다음\s*달|\bnext\s+month\b/i.test(clause)) {
    const nm = addMonths(`${baseY}-${String(baseM).padStart(2, '0')}`, 1);
    return `${nm}-15`;
  }
  const justM = clause.match(/(?<![每매\d])(\d{1,2})\s*[月월](?:\s*(\d{1,2})\s*[日号號일])?/);
  if (justM) {
    const mNum = Math.max(1, Math.min(12, Number(justM[1])));
    const yNum = mNum < baseM ? baseY + 1 : baseY;
    return formatIsoDate(yNum, mNum, Number(justM[2] || 15));
  }
  const bareEnM = clause.match(new RegExp(`\\b(${EN_MONTH_RE_PART})\\b(?:\\s+(\\d{1,2}))?`, 'i'));
  if (bareEnM) {
    const mNum = EN_MONTH_MAP[bareEnM[1].toLowerCase()] ?? baseM;
    const yNum = mNum < baseM ? baseY + 1 : baseY;
    return formatIsoDate(yNum, mNum, Number(bareEnM[2] || 15));
  }
  return baseDate;
}

function extractProbability(clause: string): number {
  const m1 =
    clause.match(/(\d{1,3})\s*%\s*(?:概率|機率|確率|확률|odds|chance|prob(?:ability)?)/i) ||
    clause.match(/(?:概率|機率|確率|확률|odds|chance|prob(?:ability)?)\s*[:：]?\s*(\d{1,3})\s*%?/i) ||
    clause.match(/\(\s*(\d{1,3})\s*%\s*\)/);
  if (m1) return Math.max(0, Math.min(100, Number(m1[1])));
  if (/可能|大概|不确定|不確定|待定|たぶん|未定|아마|불확실|\b(?:maybe|possible|uncertain)\b/i.test(clause)) {
    return 50;
  }
  return 100;
}

function cleanLabel(clause: string, fallback: string): string {
  const relEnMonthRe = new RegExp(`\\b(?:next|this|in)\\s+(?:${EN_MONTH_RE_PART})\\b(?:\\s+\\d{1,4})?`, 'gi');
  const raw = clause
    .replace(
      /(?:我|现在|現在|以后|以後|准备|準備|打算|计划|計畫|每个月|每個月|每月|每季|每季度|每年|年度|今年|明年|后年|後年|来年|來年|下个月|下個月|下月|来月|來月|年間|매월|매달|매년|연간|분기별|올해|내년|후년|다음\s*달)/g,
      ' ',
    )
    .replace(relEnMonthRe, ' ')
    .replace(
      /\b(?:every\s+month|monthly|every\s+year|yearly|annual(?:ly)?|quarterly|per\s+month|next\s+month)\b/gi,
      ' ',
    )
    .replace(/\/\s*(?:mo(?:nth)?|yr|year|年|月)\b/gi, ' ')
    .replace(/\d{4}[-年/.]\d{1,2}(?:[-月/.]\d{1,2}[日号號일]?)?/g, ' ')
    .replace(/\d{1,2}\s*[月월](?:\s*\d{1,2}\s*[日号號일])?/g, ' ')
    .replace(/\d{1,2}\s*[日号號일]/g, ' ')
    .replace(/(?:on\s+)?\bday\s*\d{1,2}(?:st|nd|rd|th)?\b/gi, ' ')
    .replace(/\b\d{1,2}(?:st|nd|rd|th)\b/gi, ' ')
    .replace(
      /(?:年化|月化|年率|月率|利率|收益|收益率|概率|機率|確率|확률|目标|目標|攒到|攢到|목표|goal|target|剩|分|共|残|残り|잔여|约|約|大约|大約|发|發|扣|交|还|還|投|买|買|存|연율|연|월)\s*(?:NT\$|HK\$|US\$)?[¥￥$€£₩+-]?\s*\d+(?:,\d{3})*(?:\.\d+)?(?:万|萬|만|千|[wWkKmM](?![a-zA-Z])|%|期|个月|個月|ヶ月|か月|개월|回|年|년)?/gi,
      ' ',
    )
    .replace(/@\s*[+-]?\d+(?:\.\d+)?\s*%(?:\s*\/\s*(?:yr|year|mo|month|年|月))?/gi, ' ')
    .replace(/(?:\bx\b|×|\bfor\b)\s*\d+\s*(?:mo(?:nths?)?|mos|periods?|installments?|payments?|yrs?|years?)?\b/gi, ' ')
    .replace(/\(\s*\d{1,3}\s*%\s*(?:odds|chance|prob(?:ability)?)?\s*\)/gi, ' ')
    .replace(/\b(?:odds|chance|prob(?:ability)?|left|on|at)\b/gi, ' ')
    .replace(
      /(?:NT\$|HK\$|US\$)?[¥￥$€£₩]?\d+(?:,\d{3})*(?:\.\d+)?(?:万|萬|만|千|[wWkKmM](?![a-zA-Z])|%|期|回)?/g,
      ' ',
    )
    .replace(/[()（）]/g, ' ')
    .replace(/[：:，,、。@/·•]+/g, ' ');

  if (/[a-zA-Z가-힣]/.test(raw)) {
    const spaced = raw.replace(/\s+/g, ' ').trim();
    if (spaced.length >= 2 && spaced.length <= 28) {
      return /^[a-z]/.test(spaced) ? spaced[0].toUpperCase() + spaced.slice(1) : spaced;
    }
    return fallback;
  }

  const compact = raw.replace(/\s+/g, '').trim();
  if (compact.length >= 2 && compact.length <= 14) return compact;
  return fallback;
}

function splitInputClauses(text: string): string[] {
  const primary = text
    .split(/[，,；;。\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const out: string[] = [];
  for (const part of primary) {
    if (part.includes('、')) {
      const subs = part
        .split('、')
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const numericSubs = subs.filter((s) => /\d/.test(s));
      if (numericSubs.length >= 2) {
        out.push(...subs);
        continue;
      }
    }
    out.push(part);
  }
  return out;
}

/**
 * Zero-dependency multilingual (zh-CN / zh-TW / en-US / ja-JP / ko-KR) natural-language cashflow parser.
 * Turns human sentences like "每月10号发薪18000，房租3500，工行分期2400剩9期，每月定投纳指3000年化8%目标50万"
 * or "Salary 18000 on day 10, Rent 3500, Installment 2400 x 9 mo, Nasdaq DCA 3000/mo @ 8% goal 500K"
 * into clean, reviewable structured ledger actions.
 */
export function parseNaturalLanguageCommands(
  text: string,
  ctx: QuickParseContext,
): ParsedCommandItem[] {
  const clauses = splitInputClauses(text);

  const results: ParsedCommandItem[] = [];
  let seq = 0;

  for (const clause of clauses) {
    const amt = extractMainAmount(clause);
    if (amt === null || amt <= 0) continue;
    const amtStr = toExactStr(D(amt));
    const prob = extractProbability(clause);
    const day = extractDayOfMonth(clause, ctx.paydayDay);
    seq += 1;

    // 1. Starting cash update
    if (
      /手头现金|手頭現金|现有现金|現有現金|起始资金|起始資金|当前存款|當前存款|账户余额|帳戶餘額|手头有|手頭有|手元現金|開始残高|現在の現金|보유\s*현금|시작\s*현금|현재\s*현금|\b(?:cash\s+on\s+hand|starting\s+cash|initial\s+cash|current\s+cash|cash\s+balance)\b/i.test(
        clause,
      )
    ) {
      results.push({
        id: `nlp-${seq}`,
        action: 'update_starting_cash',
        label: '更新起始现金',
        summary: `起算现金调整为 ¥${amt.toLocaleString('zh-CN')}`,
        amount: amtStr,
        rawText: clause,
      });
      continue;
    }

    // 2. Reserve floor update
    if (
      /备用金|備用金|安全垫|安全墊|底线资金|底線資金|应急金|應急金|予備費|防衛資金|비상금|예비비|\b(?:reserve|emergency\s*fund|safety\s*floor|cash\s*buffer)\b/i.test(
        clause,
      )
    ) {
      results.push({
        id: `nlp-${seq}`,
        action: 'update_reserve',
        label: '更新应急备用金',
        summary: `应急备用金底线设为 ¥${amt.toLocaleString('zh-CN')}`,
        amount: amtStr,
        rawText: clause,
      });
      continue;
    }

    // 3. Investment / DCA
    if (
      /定投|纳指|納指|沪深|滬深|指数|指數|基金|股票|ETF|理财|理財|储蓄|儲蓄|国债|國債|黄金|黃金|積立|インデックス|投資信託|株式|NISA|적립|나스닥|지수|펀드|주식|투자|\b(?:dca|invest(?:ment|ing)?|nasdaq|index\s*fund|s&p|sp500|stocks?|mutual\s*fund|savings?\s*plan)\b/i.test(
        clause,
      )
    ) {
      const freq: 'monthly' | 'yearly' = /每年|年投|年間|매년|연간|\b(?:yearly|annual(?:ly)?|\/yr|\/year)\b/i.test(clause)
        ? 'yearly'
        : 'monthly';
      const rateMatch = clause.match(
        /(年化|月化|年率|月率|收益|收益率|연율|연|월|@)?\s*([+-]?\d+(?:\.\d+)?)\s*%(?:\s*\/\s*(yr|year|mo|month|年|月))?/i,
      );
      const ratePeriod: 'annual' | 'monthly' =
        rateMatch &&
        (rateMatch[1] === '月化' ||
          rateMatch[1] === '月率' ||
          rateMatch[1] === '월' ||
          /^(?:mo|month|月)$/i.test(rateMatch[3] ?? ''))
          ? 'monthly'
          : 'annual';
      const returnRate = rateMatch ? rateMatch[2] : '7';
      const targetMatch = clause.match(
        /(?:目标|目標|攒到|攢到|목표|goal|target)\s*(?:NT\$|HK\$|US\$)?[¥￥$€£₩]?\s*(\d+(?:,\d{3})*(?:\.\d+)?(?:万|萬|만|千|[wWkKmM](?![a-zA-Z]))?)/i,
      );
      const targetNum = targetMatch ? parseAmountToken(targetMatch[1]) : null;
      const name = cleanLabel(clause, '指数定投');
      const payload: InvestmentPayload = {
        amount: amtStr,
        frequency: freq,
        dayOfMonth: day,
        investMonth: 1,
        startMonth: ctx.firstMonthKey,
        endMonth: null,
        initialPrincipal: null,
        returnRate,
        returnRatePeriod: ratePeriod,
        targetAmount: targetNum ? toExactStr(D(targetNum)) : null,
        pauseWhenBelowReserve: true,
      };
      results.push({
        id: `nlp-${seq}`,
        action: 'create_entry',
        kind: 'investment',
        label: name,
        summary: `${freq === 'yearly' ? '每年' : '每月'}定投 ¥${amt.toLocaleString('zh-CN')} · ${ratePeriod === 'monthly' ? '月化' : '年化'} ${returnRate}%${targetNum ? ` · 目标 ¥${targetNum.toLocaleString('zh-CN')}` : ''}`,
        entryInput: {
          kind: 'investment',
          name,
          source: '一句话快记',
          isActive: true,
          confirmedStatus: prob < 100 ? 'assumed' : 'confirmed',
          probability: prob,
          altAmount: prob < 100 ? '0' : null,
          effectiveDate: null,
          endDate: null,
          notes: clause,
          payload,
        },
        rawText: clause,
      });
      continue;
    }

    // 4. Financing / Loan drawdown
    if (
      /借款|借钱|借錢|贷款提款|貸款提款|信用贷|信用貸|网贷|網貸|过桥|過橋|融资|融資|借入|ローン借入|대출\s*실행|신용대출|차입|\b(?:borrow(?:ing)?|personal\s*loan|loan\s*drawdown|bridge\s*loan|credit\s*line)\b/i.test(
        clause,
      )
    ) {
      const pMatch = clause.match(/(?:分|共|x|×|for)?\s*(\d+)\s*(?:期|回|个月|個月|ヶ月|개월|mo(?:nths?)?|mos)/i);
      const periods = pMatch ? Math.max(1, Number(pMatch[1])) : 24;
      const aprMatch = clause.match(/(?:年化|年率|利率|연|@)?\s*(\d+(?:\.\d+)?)\s*%/i);
      const apr = aprMatch ? aprMatch[1] : '4.5';
      const method: FinancingPayload['repaymentMethod'] = /先息后本|先息後本|interest\s*only/i.test(clause)
        ? 'interest_only'
        : /等额本金|等額本金|equal\s*principal/i.test(clause)
          ? 'equal_principal'
          : 'equal_installment';
      const drawDate = extractTargetDate(clause, ctx.baseDate);
      const name = cleanLabel(clause, '周转借款');
      const payload: FinancingPayload = {
        principal: amtStr,
        periods,
        repaymentMethod: method,
        annualInterestRate: apr,
        drawdownDate: drawDate,
        firstPaymentMonth: addMonths(drawDate.slice(0, 7), 1),
        paymentDayOfMonth: day,
        earlySettlement: { mode: 'linear_principal_waive_interest', penaltyRate: '0' },
      };
      results.push({
        id: `nlp-${seq}`,
        action: 'create_entry',
        kind: 'financing',
        label: name,
        summary: `借入 ¥${amt.toLocaleString('zh-CN')} · ${periods}期 · 年化 ${apr}%`,
        entryInput: {
          kind: 'financing',
          name,
          source: '一句话快记',
          isActive: true,
          confirmedStatus: prob < 100 ? 'assumed' : 'confirmed',
          probability: prob,
          altAmount: prob < 100 ? '0' : null,
          effectiveDate: null,
          endDate: null,
          notes: clause,
          payload,
        },
        rawText: clause,
      });
      continue;
    }

    // 5. Liability / Installment / Mortgage
    if (
      /分期|房贷|房貸|车贷|車貸|月供|花呗|花唄|白条|白條|信用卡还|信用卡還|分割|ローン返済|割賦|할부|주담대|대출상환|\b(?:installment|mortgage|car\s*loan|auto\s*loan|student\s*loan|emi|repayment)\b/i.test(
        clause,
      ) ||
      /(?:剩|残|残り|잔여)\s*\d+\s*(?:期|回|个月|個月|ヶ月|개월)/.test(clause) ||
      /(?:\bx\b|×)\s*\d+\s*(?:mo(?:nths?)?|mos|periods?|payments?)\b/i.test(clause)
    ) {
      const pMatch = clause.match(
        /(?:剩|共|还有|還有|残|残り|잔여|\bx\b|×|\bfor\b)\s*(\d+)\s*(?:期|回|个月|個月|ヶ月|か月|개월|mo(?:nths?)?|mos|periods?|payments?)/i,
      );
      const yrMatch = clause.match(/(?:剩|共|还有|還有|残|残り|잔여|\bfor\b)\s*(\d+)\s*(?:年|년|yrs?|years?)/i);
      const periods = pMatch
        ? Math.max(1, Number(pMatch[1]))
        : yrMatch
          ? Math.max(1, Number(yrMatch[1]) * 12)
          : 12;
      const name = cleanLabel(clause, '分期还款');
      const payload: LiabilityPayload = {
        monthly: amtStr,
        remainingPeriods: periods,
        startMonth: ctx.firstMonthKey,
        dayOfMonth: day,
      };
      results.push({
        id: `nlp-${seq}`,
        action: 'create_entry',
        kind: 'liability',
        label: name,
        summary: `每期 ¥${amt.toLocaleString('zh-CN')} × 剩 ${periods} 期`,
        entryInput: {
          kind: 'liability',
          name,
          source: '一句话快记',
          isActive: true,
          confirmedStatus: prob < 100 ? 'assumed' : 'confirmed',
          probability: prob,
          altAmount: prob < 100 ? '0' : null,
          effectiveDate: null,
          endDate: null,
          notes: clause,
          payload,
        },
        rawText: clause,
      });
      continue;
    }

    // 6. Income (salary, bonus, project bonus, windfall/lottery, quarterly, freelance, dividend, housing fund)
    if (
      /工资|工資|发薪|發薪|月薪|底薪|收入|年终奖|年終獎|13薪|项目奖|專案獎|奖金|獎金|提成|绩效|績效|分红|分紅|股息|副业|副業|兼职|兼職|顾问|顧問|回款|公积金|公積金|中奖|中獎|彩票|彩券|抽奖|抽獎|礼金收入|退税|退稅|报销|報銷|房租收入|給料|給与|賞与|ボーナス|プロジェクト賞与|宝くじ|当選|賞金|配当|収入|副業|배당|급여|월급|상여|성과급|인센티브|보너스|복권|당첨|수입|부업|\b(?:salary|paycheck|payday|wage|income|bonus|project\s*bonus|commission|dividend|freelance|consulting|side\s*hustle|stipend|refund|reimbursement|lottery|windfall|prize|jackpot)\b/i.test(
        clause,
      )
    ) {
      const isWindfall = /中奖|中獎|彩票|彩券|抽奖|抽獎|宝くじ|当選|賞金|복권|당첨|\b(?:lottery|windfall|prize|jackpot)\b/i.test(
        clause,
      );
      const isProjectBonus = /项目奖|專案獎|提成|绩效|績效|プロジェクト賞与|성과급|인센티브|\b(?:project\s*bonus|commission)\b/i.test(
        clause,
      );
      const isDividend = /分红|分紅|股息|配当|배당|\bdividend\b/i.test(clause);
      const isSide = /副业|副業|兼职|兼職|顾问|顧問|부업|\b(?:freelance|consulting|side\s*hustle)\b/i.test(clause);
      const isRebate = /退税|退稅|报销|報銷|回款|\b(?:refund|reimbursement|rebate)\b/i.test(clause);
      const isRecurringExplicit = /每|매|\b(?:monthly|yearly|annual|quarterly|every)\b/i.test(clause);
      const isYearly =
        !isWindfall &&
        /每年|年终奖|年終獎|13薪|年度|賞与|ボーナス|상여|보너스|매년|연간|\b(?:yearly|annual(?:ly)?|bonus)\b/i.test(
          clause,
        ) &&
        !(isProjectBonus && !isRecurringExplicit);
      const isQuarterly = /每季|季度|四半期|분기|\bquarterly\b/i.test(clause);
      const isOnce =
        (isWindfall ||
          (isProjectBonus && !isRecurringExplicit) ||
          /单次|單次|一次性|退税|退稅|报销|報銷|単発|일회성|환급|\b(?:once|one-?time|refund|reimbursement)\b/i.test(
            clause,
          )) &&
        !isRecurringExplicit;
      const freq: IncomePayload['frequency'] = isOnce
        ? 'once'
        : isYearly
          ? 'yearly'
          : isQuarterly
            ? 'quarterly'
            : 'monthly';
      const payMonth = extractMonthNumber(clause) ?? (isYearly ? 12 : isQuarterly ? 3 : 1);
      const subKind: IncomePayload['subKind'] = isWindfall
        ? 'windfall'
        : isProjectBonus
          ? 'project_bonus'
          : isDividend
            ? 'dividend'
            : isSide
              ? 'side_income'
              : isRebate
                ? 'rebate'
                : /公积金|公積金/.test(clause)
                  ? 'housing_fund'
                  : isYearly
                    ? 'bonus'
                    : 'salary';
      const isChoice = /做与不做|做不做|要不要|可选|可選|抉择|抉擇|\b(?:optional|or\s+skip|do\s+or\s+skip)\b/i.test(clause);
      const name = cleanLabel(
        clause,
        isWindfall ? '中奖/意外之财' : isProjectBonus ? '项目奖金' : isYearly ? '年终奖' : '月度收入',
      );
      const payload: IncomePayload = {
        subKind,
        amount: amtStr,
        frequency: freq,
        dayOfMonth: day,
        payMonth,
        date: isOnce ? extractTargetDate(clause, ctx.baseDate) : undefined,
      };
      const freqText =
        freq === 'yearly' ? `每年 ${payMonth} 月` : freq === 'quarterly' ? '每季' : freq === 'once' ? '单次' : `每月 ${day} 号`;
      results.push({
        id: `nlp-${seq}`,
        action: 'create_entry',
        kind: 'income',
        label: name,
        summary: `${freqText}入账 +¥${amt.toLocaleString('zh-CN')}${isChoice ? ' · 做/不做' : prob < 100 ? ` · ${prob}%概率` : ''}`,
        entryInput: {
          kind: 'income',
          name,
          source: '一句话快记',
          isActive: true,
          confirmedStatus: isChoice || prob < 100 ? 'assumed' : 'confirmed',
          branchMode: isChoice ? 'choice' : prob < 100 ? 'probability' : 'certain',
          probability: isChoice ? 50 : prob,
          altAmount: isChoice || prob < 100 ? '0' : null,
          effectiveDate: null,
          endDate: null,
          notes: clause,
          payload,
        },
        rawText: clause,
      });
      continue;
    }

    // 7. Recurring fixed expense (rent, living, insurance, subscription, commute)
    if (
      /房租|生活费|生活費|餐饮|餐飲|吃饭|吃飯|通勤|交通费|交通費|水电|水電|物业|物業|宽带|寬頻|话费|話費|会员|會員|车险|車險|保险|保險|育儿|育兒|学费|學費|家賃|食費|光熱費|通信費|保険|自動車保険|サブスク|월세|생활비|식비|교통비|관리비|통신비|보험|자동차보험|구독|每月|매월|매년|연간|年間|\b(?:rent|living(?:\s+expenses?)?|groceries|food|dining|commute|transit|utilities|insurance|subscription|tuition|childcare|gym|internet|phone\s*bill|monthly|annual(?:ly)?|yearly)\b/i.test(
        clause,
      )
    ) {
      const isYearly = /每年|年度|车险|車險|年费|年費|年間|自動車保険|매년|연간|자동차보험|\b(?:yearly|annual(?:ly)?)\b/i.test(
        clause,
      );
      const isQuarterly = /每季|季度|物业|物業|四半期|분기|\bquarterly\b/i.test(clause);
      const freq: RecurringPayload['frequency'] = isYearly ? 'yearly' : isQuarterly ? 'quarterly' : 'monthly';
      const chargeMonth = extractMonthNumber(clause) ?? 1;
      const name = cleanLabel(
        clause,
        /房租|家賃|월세|\brent\b/i.test(clause)
          ? '房租'
          : /生活|생활|\bliving\b/i.test(clause)
            ? '生活费'
            : '固定支出',
      );
      const payload: RecurringPayload = {
        subKind: /房租|家賃|월세|\brent\b/i.test(clause)
          ? 'rent'
          : /生活|餐饮|餐飲|吃|食費|식비|생활|\b(?:living|food|groceries|dining)\b/i.test(clause)
            ? 'living'
            : /通勤|交通|교통|\b(?:commute|transit)\b/i.test(clause)
              ? 'commute'
              : 'other',
        amount: amtStr,
        frequency: freq,
        chargeMonth,
        dayOfMonth: day,
      };
      const freqText = freq === 'yearly' ? `每年 ${chargeMonth} 月` : freq === 'quarterly' ? '每季' : `每月 ${day} 号`;
      results.push({
        id: `nlp-${seq}`,
        action: 'create_entry',
        kind: 'recurring',
        label: name,
        summary: `${freqText}固定支出 -¥${amt.toLocaleString('zh-CN')}`,
        entryInput: {
          kind: 'recurring',
          name,
          source: '一句话快记',
          isActive: true,
          confirmedStatus: prob < 100 ? 'assumed' : 'confirmed',
          probability: prob,
          altAmount: prob < 100 ? '0' : null,
          effectiveDate: null,
          endDate: null,
          notes: clause,
          payload,
        },
        rawText: clause,
      });
      continue;
    }

    // 8. Default fallback: One-off planned expense (buy car, renovation, travel, wedding, gift)
    const targetDate = extractTargetDate(clause, ctx.baseDate);
    const useCard = /刷卡|信用卡|クレカ|カード|신용카드|\b(?:credit\s*card|card)\b/i.test(clause);
    const isChoice = /做与不做|做不做|要不要|买不买|買不買|可选|可選|抉择|抉擇|\b(?:optional|or\s+skip|do\s+or\s+skip)\b/i.test(clause);
    const name = cleanLabel(clause, '单笔计划支出');
    const payload: OneoffPayload = {
      subKind: /红包|紅包|礼金|禮金|お年玉|ご祝儀|축의금|\b(?:gift|red\s*envelope)\b/i.test(clause)
        ? 'red_envelope'
        : 'other',
      amount: amtStr,
      date: targetDate,
      canUseCreditCard: useCard,
      useCreditCard: useCard,
      creditCardRepayMonth: useCard ? addMonths(targetDate.slice(0, 7), 1) : null,
      creditCardRepayDay: ctx.paydayDay,
      refundable: false,
    };
    results.push({
      id: `nlp-${seq}`,
      action: 'create_entry',
      kind: 'oneoff',
      label: name,
      summary: `${targetDate} 单笔支出 -¥${amt.toLocaleString('zh-CN')}${useCard ? ' (刷卡)' : ''}${isChoice ? ' · 做/不做' : prob < 100 ? ` · ${prob}%概率` : ''}`,
      entryInput: {
        kind: 'oneoff',
        name,
        source: '一句话快记',
        isActive: true,
        confirmedStatus: isChoice || prob < 100 ? 'assumed' : 'confirmed',
        branchMode: isChoice ? 'choice' : prob < 100 ? 'probability' : 'certain',
        probability: isChoice ? 50 : prob,
        altAmount: isChoice || prob < 100 ? '0' : null,
        effectiveDate: null,
        endDate: null,
        notes: clause,
        payload,
      },
      rawText: clause,
    });
  }

  return results;
}

// ================= Local WeChat / Alipay / Bank CSV Bill Analyzer =================

export interface CsvBillAnalysisResult {
  sourceDetected: 'wechat' | 'alipay' | 'generic';
  totalRowsParsed: number;
  monthsCovered: number;
  avgMonthlyInflow: string;
  avgMonthlyOutflow: string;
  suggestedItems: ParsedCommandItem[];
}

function splitCsvRow(line: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

/**
 * Pure in-browser privacy-preserving parser for WeChat Pay, Alipay, and generic bank CSV bills.
 * Zero bytes leave the user's device; clusters recurring bills, income, and monthly living baseline.
 */
export function parseBillCsvLocally(
  csvText: string,
  ctx: QuickParseContext,
): CsvBillAnalysisResult {
  const clean = csvText.replace(/^\uFEFF/, '');
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);

  let sourceDetected: CsvBillAnalysisResult['sourceDetected'] = 'generic';
  if (/微信支付账单明细/.test(clean)) sourceDetected = 'wechat';
  else if (/支付宝交易记录|电子客户回单/.test(clean)) sourceDetected = 'alipay';

  // Find actual header row (WeChat/Alipay put 15-24 preamble lines above the table header)
  let headerIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 40); i++) {
    const cols = splitCsvRow(lines[i]);
    const joined = cols.join('|');
    if (
      cols.length >= 4 &&
      (/交易时间|交易時間|日期|时间|時間|日付|取引日|거래일|날짜|date|time/i.test(joined)) &&
      (/金额|金額|금액|amount/i.test(joined))
    ) {
      headerIdx = i;
      headers = cols;
      break;
    }
  }

  if (headerIdx < 0) {
    return {
      sourceDetected,
      totalRowsParsed: 0,
      monthsCovered: 0,
      avgMonthlyInflow: '0',
      avgMonthlyOutflow: '0',
      suggestedItems: [],
    };
  }

  const colIdx = (pattern: RegExp) => headers.findIndex((h) => pattern.test(h));
  const timeIdx = colIdx(/交易时间|交易時間|日期|时间|時間|日付|取引日|거래일|날짜|date|time/i);
  const partyIdx =
    colIdx(/交易对方|交易對方|商户|商戶|取引先|店舗|거래처|가맹점|merchant|payee|counterparty/i) >= 0
      ? colIdx(/交易对方|交易對方|商户|商戶|取引先|店舗|거래처|가맹점|merchant|payee|counterparty/i)
      : colIdx(/商品|说明|說明|名称|名稱|摘要|内容|내용|desc|description/i);
  const itemIdx = colIdx(/商品说明|商品說明|商品名称|商品名稱|商品|备注|備註|内容|내용|item|note|desc/i);
  const dirIdx =
    colIdx(/收\/支|收支|资金流向|資金流向|入出金|区分|구분|입출금|direction|flow/i) >= 0
      ? colIdx(/收\/支|收支|资金流向|資金流向|入出金|区分|구분|입출금|direction|flow/i)
      : colIdx(/类型|類型|種別|유형|type/i);
  const amtIdx = colIdx(/金额|金額|금액|amount/i);

  interface TxRow {
    month: string;
    day: number;
    label: string;
    isIncome: boolean;
    amount: number;
  }

  const rows: TxRow[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = splitCsvRow(lines[i]);
    if (cols.length <= Math.max(timeIdx, amtIdx)) continue;
    const rawDate = cols[timeIdx] ?? '';
    const dateMatch = rawDate.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (!dateMatch) continue;
    const month = `${dateMatch[1]}-${dateMatch[2].padStart(2, '0')}`;
    const day = Number(dateMatch[3]) || 15;

    const rawDir = dirIdx >= 0 ? cols[dirIdx] ?? '' : '';
    if (/不计收支|不計收支|中性交易|资金转移|資金轉移|余额宝|餘額寶|振替|이체|\btransfer\b/i.test(rawDir)) continue;

    const rawAmt = (cols[amtIdx] ?? '')
      .replace(/^(?:NT\$|HK\$|US\$)/i, '')
      .replace(/[¥￥$€£₩,\s]/g, '');
    const parsedNum = Number(rawAmt);
    if (!Number.isFinite(parsedNum) || parsedNum === 0) continue;

    const isIncome =
      /收入|转入|轉入|工资|工資|入金|給与|給料|수입|입금|급여|income|inflow|credit|deposit|salary|payroll|\+/i.test(rawDir) ||
      (dirIdx < 0 && parsedNum > 0);
    const amount = Math.abs(parsedNum);
    const label =
      (partyIdx >= 0 && cols[partyIdx]) ||
      (itemIdx >= 0 && cols[itemIdx]) ||
      (isIncome ? '月度入账' : '日常消费');

    rows.push({ month, day, label: label.slice(0, 24), isIncome, amount });
  }

  if (rows.length === 0) {
    return {
      sourceDetected,
      totalRowsParsed: 0,
      monthsCovered: 0,
      avgMonthlyInflow: '0',
      avgMonthlyOutflow: '0',
      suggestedItems: [],
    };
  }

  const monthSet = new Set(rows.map((r) => r.month));
  const monthsCovered = Math.max(1, monthSet.size);

  const totalIn = rows.filter((r) => r.isIncome).reduce((s, r) => s + r.amount, 0);
  const totalOut = rows.filter((r) => !r.isIncome).reduce((s, r) => s + r.amount, 0);
  const avgIn = totalIn / monthsCovered;
  const avgOut = totalOut / monthsCovered;

  const suggestedItems: ParsedCommandItem[] = [];
  let seq = 0;

  // Cluster by (isIncome, normalized merchant label) to detect recurring fixed items across months
  const groups = new Map<string, TxRow[]>();
  for (const r of rows) {
    const key = `${r.isIncome ? 'IN' : 'OUT'}::${r.label}`;
    const arr = groups.get(key) ?? [];
    arr.push(r);
    groups.set(key, arr);
  }

  const capturedOutflowTotal = { sum: 0 };

  for (const [, list] of groups.entries()) {
    const distinctMonths = new Set(list.map((r) => r.month)).size;
    const avgAmt = list.reduce((s, r) => s + r.amount, 0) / list.length;
    const medianDay = list.sort((a, b) => a.day - b.day)[Math.floor(list.length / 2)].day;
    const sample = list[0];

    // Recurring income (appears in >= 2 months OR large single salary-like inflow >= 3000)
    if (sample.isIncome && (distinctMonths >= 2 || (monthsCovered === 1 && avgAmt >= 3000))) {
      seq += 1;
      const rounded = Math.round(avgAmt * 100) / 100;
      suggestedItems.push({
        id: `csv-${seq}`,
        action: 'create_entry',
        kind: 'income',
        label: sample.label,
        summary: `账单识别月均收入 +¥${rounded.toLocaleString('zh-CN')}（出现 ${distinctMonths} 个月）`,
        entryInput: {
          kind: 'income',
          name: sample.label,
          source: '账单CSV导入',
          isActive: true,
          confirmedStatus: 'assumed',
          probability: 100,
          altAmount: null,
          effectiveDate: null,
          endDate: null,
          notes: `从本地账单自动聚类的 ${distinctMonths} 个月均值`,
          payload: {
            subKind: 'salary',
            amount: String(rounded),
            frequency: 'monthly',
            dayOfMonth: medianDay,
          } as IncomePayload,
        },
        rawText: `${sample.label} ¥${rounded}`,
      });
    } else if (
      !sample.isIncome &&
      ((distinctMonths >= 2 && avgAmt >= 200) ||
        (/房租|租金|物业|物業|房贷|房貸|分期|家賃|管理費|ローン|월세|관리비|할부|\b(?:rent|lease|mortgage|insurance|utilities)\b/i.test(
          sample.label,
        ) &&
          avgAmt >= 300))
    ) {
      // Recurring fixed outflow (rent, mortgage, subscriptions)
      seq += 1;
      const rounded = Math.round(avgAmt * 100) / 100;
      capturedOutflowTotal.sum += list.reduce((s, r) => s + r.amount, 0);
      const isRent = /房租|租金|家賃|월세|\b(?:rent|lease)\b/i.test(sample.label);
      suggestedItems.push({
        id: `csv-${seq}`,
        action: 'create_entry',
        kind: 'recurring',
        label: sample.label,
        summary: `账单识别固定支出 -¥${rounded.toLocaleString('zh-CN')}/月（出现 ${distinctMonths} 个月）`,
        entryInput: {
          kind: 'recurring',
          name: sample.label,
          source: '账单CSV导入',
          isActive: true,
          confirmedStatus: 'assumed',
          probability: 100,
          altAmount: null,
          effectiveDate: null,
          endDate: null,
          notes: `从本地账单识别的周期性支出`,
          payload: {
            subKind: isRent ? 'rent' : 'other',
            amount: String(rounded),
            frequency: 'monthly',
            dayOfMonth: medianDay,
          } as RecurringPayload,
        },
        rawText: `${sample.label} ¥${rounded}`,
      });
    }
  }

  // Aggregate remaining discretionary daily spend into a clean monthly living expense baseline!
  const remainingOutMonthly = Math.max(0, (totalOut - capturedOutflowTotal.sum) / monthsCovered);
  if (remainingOutMonthly >= 100) {
    seq += 1;
    const rounded = Math.round(remainingOutMonthly);
    suggestedItems.push({
      id: `csv-${seq}`,
      action: 'create_entry',
      kind: 'recurring',
      label: '日常消费基线（账单均值）',
      summary: `其余零散消费月均 -¥${rounded.toLocaleString('zh-CN')}/月`,
      entryInput: {
        kind: 'recurring',
        name: '日常消费基线',
        source: '账单CSV导入',
        isActive: true,
        confirmedStatus: 'assumed',
        probability: 100,
        altAmount: null,
        effectiveDate: null,
        endDate: null,
        notes: `基于 ${monthsCovered} 个月账单自动剔除固定大项后的月均日常花销`,
        payload: {
          subKind: 'living',
          amount: String(rounded),
          lowTierAmount: String(Math.round(rounded * 0.85)),
          highTierAmount: String(Math.round(rounded * 1.2)),
          tierMode: 'low',
          frequency: 'monthly',
          dayOfMonth: ctx.paydayDay,
        } as RecurringPayload,
      },
      rawText: `日常消费均值 ¥${rounded}`,
    });
  }

  return {
    sourceDetected,
    totalRowsParsed: rows.length,
    monthsCovered,
    avgMonthlyInflow: avgIn.toFixed(2),
    avgMonthlyOutflow: avgOut.toFixed(2),
    suggestedItems: suggestedItems.slice(0, 12),
  };
}
