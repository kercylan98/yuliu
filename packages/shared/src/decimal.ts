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
