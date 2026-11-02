/**
 * All monetary amounts in NexCart are integer minor units (paise for INR, cents for USD).
 * Never store or add money as floating point numbers. See CONTRIBUTING.md § Money.
 */
export type CurrencyCode = 'INR' | 'USD';

export const DEFAULT_CURRENCY: CurrencyCode = 'INR';

export function formatMoney(
  amountMinor: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): string {
  if (!Number.isInteger(amountMinor)) {
    throw new Error(`formatMoney expects integer minor units, got ${amountMinor}`);
  }
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
  }).format(amountMinor / 100);
}

/** Percentage of an amount, rounded half-up to the nearest minor unit. `basisPoints` = 1/100 of a percent. */
export function percentOf(amountMinor: number, basisPoints: number): number {
  return Math.round((amountMinor * basisPoints) / 10_000);
}

export function sumMinor(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}
