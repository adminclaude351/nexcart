import { BadRequestException } from '@nestjs/common';
import { Cart } from './cart.entity';
import { CartService } from './cart.service';

function makeCart(): Cart {
  return {
    id: 'cart-1',
    userId: 'user-1',
    guestToken: null,
    status: 'active',
    couponCode: null,
    discountMinor: 0,
    items: [
      {
        id: 'item-1',
        cartId: 'cart-1',
        productId: 'p-1',
        quantity: 2,
        product: { id: 'p-1', name: 'Earbuds', priceMinor: 50000, stock: 10, vendorId: 'v-1' },
      },
    ],
  } as unknown as Cart;
}

describe('CartService', () => {
  let cart: Cart;
  const carts = {
    findOne: jest.fn(),
    findOneOrFail: jest.fn(),
    update: jest.fn(async (_where: unknown, patch: Partial<Cart>) => Object.assign(cart, patch)),
    save: jest.fn(),
    create: jest.fn(),
  };
  const coupons = { findOne: jest.fn(), increment: jest.fn() };
  const service = new CartService(carts as never, {} as never, {} as never, coupons as never);

  beforeEach(() => {
    jest.clearAllMocks();
    cart = makeCart();
    carts.findOne.mockImplementation(async () => cart);
    carts.findOneOrFail.mockImplementation(async () => cart);
  });

  it('computes subtotal and total', async () => {
    const view = await service.view({ userId: 'user-1' });
    expect(view.subtotalMinor).toBe(100000);
    expect(view.totalMinor).toBe(100000);
  });

  it('applies a percentage coupon', async () => {
    coupons.findOne.mockResolvedValue({
      id: 'c1',
      code: 'WELCOME10',
      type: 'percent',
      value: 1000,
      minSubtotalMinor: 0,
      maxDiscountMinor: null,
      usageLimit: null,
      usedCount: 0,
      expiresAt: null,
      isActive: true,
    });
    const view = await service.applyCoupon({ userId: 'user-1' }, 'welcome10');
    expect(view.couponCode).toBe('WELCOME10');
    expect(view.discountMinor).toBe(10000);
    expect(view.totalMinor).toBe(90000);
  });

  it('does not add the discount twice when the same coupon is applied again (NEX-259)', async () => {
    coupons.findOne.mockResolvedValue({
      id: 'c1',
      code: 'WELCOME10',
      type: 'percent',
      value: 1000,
      minSubtotalMinor: 0,
      maxDiscountMinor: null,
      usageLimit: null,
      usedCount: 0,
      expiresAt: null,
      isActive: true,
    });
    await service.applyCoupon({ userId: 'user-1' }, 'WELCOME10');
    const view = await service.applyCoupon({ userId: 'user-1' }, 'WELCOME10');

    expect(view.discountMinor).toBe(10000);
    expect(coupons.increment).toHaveBeenCalledTimes(1);
  });

  it('rejects a second, different coupon', async () => {
    cart.couponCode = 'WELCOME10';
    await expect(service.applyCoupon({ userId: 'user-1' }, 'FLAT200')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects expired coupons', async () => {
    coupons.findOne.mockResolvedValue({
      id: 'c1',
      code: 'OLD',
      type: 'fixed',
      value: 100,
      minSubtotalMinor: 0,
      maxDiscountMinor: null,
      usageLimit: null,
      usedCount: 0,
      expiresAt: new Date('2020-01-01'),
      isActive: true,
    });
    await expect(service.applyCoupon({ userId: 'user-1' }, 'OLD')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
