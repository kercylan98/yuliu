import { Decimal } from 'decimal.js';

// Configure high precision with standard financial half-up rounding
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export { Decimal };

export type DecimalInput = Decimal.Value | null | undefined;

export function D(value: DecimalInput): Decimal {
  if (value === null || value === undefined || value === '') {
    return new Decimal(0);
  }
  return new Decimal(value);
}

export function isNonEmptyDecimal(value: DecimalInput): boolean {
  if (value === null || value === undefined || value === '') return false;
  try {
    new Decimal(value);
    return true;
  } catch {
    return false;
  }
}

/** Store canonical exact decimal string (up to 6 dp trimmed or full precision for arithmetic) */
export function toExactStr(value: Decimal): string {
  // Keep 6 decimal places precision to avoid repeating decimals growing unboundedly while staying exact to 1e-6
  return value.toDecimalPlaces(6, Decimal.ROUND_HALF_UP).toFixed();
}

/** Format display string to 2 decimal places */
export function toMoney2(value: DecimalInput): string {
  return D(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
}

/** Convert to number ONLY for chart plotting (never for financial accumulation) */
export function toChartNumber(value: DecimalInput): number {
  return Number(D(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2));
}

export function sumDecimals(values: DecimalInput[]): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.plus(D(v)), new Decimal(0));
}

// ================= Safe Decimal Arithmetic Expression Parser =================

function normalizeMathString(raw: string): string {
  return raw
    .replace(/[＋]/g, '+')
    .replace(/[－—–]/g, '-')
    .replace(/[×✕✖＊]/g, '*')
    .replace(/[÷／]/g, '/')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[，,]/g, '')
    .replace(/[¥$€₩]/g, '')
    // Allow lowercase/uppercase "x" as multiply when sandwiched between digits/parens (e.g. "3x50", "50 x 2")
    .replace(/(\d|\))\s*[xX]\s*(\d|\()/g, '$1*$2')
    .trim();
}

/** Returns true when the string contains an arithmetic operator beyond a single signed number */
export function containsMathOperator(raw: string): boolean {
  const norm = normalizeMathString(raw);
  if (!norm) return false;
  // Strip a single leading unary +/- to avoid flagging "-500" as a binary math expression
  const body = norm.replace(/^[+-]/, '');
  return /[+\-*/()]/.test(body);
}

export interface EvaluatedMoneyExpression {
  value: Decimal;
  /** Clean decimal string rounded to at most 2 decimals (e.g. "1400", "12.5", "1083.25") */
  formatted: string;
  /** True if the input actually used arithmetic operators (+ - * / parens) */
  hadExpression: boolean;
}

/**
 * Pure recursive-descent arithmetic evaluator backed by Decimal.js (zero eval/Function).
 * Supports +, -, *, /, unary +/-, parentheses, and full-width Chinese/Japanese operators.
 * Returns null on invalid, incomplete, or divide-by-zero expressions.
 */
export function evaluateMoneyExpression(
  raw: string,
  options?: { allowNegative?: boolean; maxDecimals?: number },
): EvaluatedMoneyExpression | null {
  const norm = normalizeMathString(raw);
  if (!norm) return null;
  if (!/^[0-9.+\-*/()\s]+$/.test(norm)) return null;
  // Prevent runaway inputs
  if (norm.length > 120) return null;

  type Tok =
    | { kind: 'num'; val: Decimal }
    | { kind: 'op'; ch: '+' | '-' | '*' | '/' | '(' | ')' };

  const tokens: Tok[] = [];
  let i = 0;
  while (i < norm.length) {
    const ch = norm[i];
    if (ch === ' ' || ch === '\t') {
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let start = i;
      let dots = 0;
      while (i < norm.length && ((norm[i] >= '0' && norm[i] <= '9') || norm[i] === '.')) {
        if (norm[i] === '.') dots++;
        i++;
      }
      const slice = norm.slice(start, i);
      if (dots > 1 || slice === '.') return null;
      try {
        tokens.push({ kind: 'num', val: new Decimal(slice) });
      } catch {
        return null;
      }
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '(' || ch === ')') {
      tokens.push({ kind: 'op', ch });
      i++;
      continue;
    }
    return null;
  }

  if (tokens.length === 0) return null;

  let pos = 0;
  const peek = (): Tok | undefined => tokens[pos];
  const consume = (): Tok => tokens[pos++];

  const parseExpr = (): Decimal | null => {
    let left = parseTerm();
    if (!left) return null;
    while (true) {
      const t = peek();
      if (t?.kind === 'op' && (t.ch === '+' || t.ch === '-')) {
        consume();
        const right = parseTerm();
        if (!right) return null;
        left = t.ch === '+' ? left.plus(right) : left.minus(right);
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): Decimal | null => {
    let left = parseFactor();
    if (!left) return null;
    while (true) {
      const t = peek();
      if (t?.kind === 'op' && (t.ch === '*' || t.ch === '/')) {
        consume();
        const right = parseFactor();
        if (!right) return null;
        if (t.ch === '/') {
          if (right.isZero()) return null;
          left = left.div(right);
        } else {
          left = left.mul(right);
        }
      } else {
        break;
      }
    }
    return left;
  };

  const parseFactor = (): Decimal | null => {
    const t = peek();
    if (!t) return null;
    if (t.kind === 'op' && (t.ch === '+' || t.ch === '-')) {
      consume();
      const inner = parseFactor();
      if (!inner) return null;
      return t.ch === '-' ? inner.neg() : inner;
    }
    if (t.kind === 'op' && t.ch === '(') {
      consume();
      const inner = parseExpr();
      if (!inner) return null;
      const close = peek();
      if (!close || close.kind !== 'op' || close.ch !== ')') return null;
      consume();
      return inner;
    }
    if (t.kind === 'num') {
      consume();
      return t.val;
    }
    return null;
  };

  const result = parseExpr();
  if (!result || pos !== tokens.length) return null;
  if (!result.isFinite()) return null;
  if (!options?.allowNegative && result.lt(0)) return null;

  const dp = options?.maxDecimals ?? 2;
  const rounded = result.toDecimalPlaces(dp, Decimal.ROUND_HALF_UP);
  // Strip redundant trailing zeros after decimal point (1400.00 -> "1400", 12.50 -> "12.5", 1083.25 -> "1083.25")
  const rawFixed = rounded.toFixed(dp);
  const formatted = dp > 0 ? rawFixed.replace(/\.?0+$/, '') || '0' : rawFixed;

  return {
    value: rounded,
    formatted,
    hadExpression: containsMathOperator(norm),
  };
}

/**
 * Extracts an inline numeric or arithmetic expression from quick-log text such as
 * "午饭 18+12", "聚餐 360/4 刷卡", "买菜 23.5+14.8+9", or "AA (120+80)/2".
 */
export function extractInlineMoneyMath(raw: string): {
  expr: string;
  evaluated: EvaluatedMoneyExpression;
  remainingText: string;
} | null {
  const preCleaned = raw.replace(/[¥$€₩,，]/g, '').trim();
  if (!preCleaned) return null;

  // Match contiguous arithmetic tokens starting with a digit or '(' and ending with a digit or ')'
  const exprRe =
    /(?:\(?\s*\d+(?:\.\d+)?(?:\s*[+\-*/＋－×✕✖＊÷／xX()（）]\s*\d*(?:\.\d+)?)*\s*\)?)/g;
  const matches = Array.from(preCleaned.matchAll(exprRe))
    .map((m) => ({
      text: m[0].trim(),
      index: m.index ?? 0,
      length: m[0].length,
    }))
    .filter((m) => /\d/.test(m.text));

  // Try longest / expression-containing candidates first
  const sorted = [...matches].sort((a, b) => {
    const aHasOp = containsMathOperator(a.text) ? 1 : 0;
    const bHasOp = containsMathOperator(b.text) ? 1 : 0;
    if (aHasOp !== bHasOp) return bHasOp - aHasOp;
    return b.text.length - a.text.length;
  });

  for (const cand of sorted) {
    // Trim any stray leading/trailing operators if matched greedily
    const trimmedExpr = cand.text.replace(/^[\s+\-*/＋－×÷xX]+|[\s+\-*/＋－×÷xX]+$/g, '');
    if (!trimmedExpr) continue;
    const evaluated = evaluateMoneyExpression(trimmedExpr, { allowNegative: false, maxDecimals: 2 });
    if (evaluated && evaluated.value.gt(0)) {
      const before = preCleaned.slice(0, cand.index);
      const after = preCleaned.slice(cand.index + cand.length);
      const remainingText = `${before} ${after}`.replace(/\s+/g, ' ').trim();
      return { expr: trimmedExpr, evaluated, remainingText };
    }
  }
  return null;
}
