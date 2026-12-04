import { canTransition } from './order-status';

describe('order lifecycle', () => {
  it.each([
    ['pending_payment', 'paid', true],
    ['paid', 'packed', true],
    ['packed', 'shipped', true],
    ['shipped', 'delivered', true],
    ['delivered', 'paid', false],
    ['cancelled', 'paid', false],
    ['shipped', 'cancelled', false],
  ] as const)('%s -> %s = %s', (from, to, ok) => {
    expect(canTransition(from, to)).toBe(ok);
  });
});
