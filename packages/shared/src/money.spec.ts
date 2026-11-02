import { formatMoney, percentOf, sumMinor } from './money';

describe('money', () => {
  it('formats INR minor units', () => {
    expect(formatMoney(129900, 'INR')).toBe('₹1,299.00');
  });

  it('rejects fractional minor units', () => {
    expect(() => formatMoney(10.5)).toThrow();
  });

  it('computes basis-point percentages with half-up rounding', () => {
    expect(percentOf(10_000, 1250)).toBe(1250);
    expect(percentOf(999, 1000)).toBe(100);
  });

  it('sums', () => {
    expect(sumMinor([100, 250, 1])).toBe(351);
  });
});
