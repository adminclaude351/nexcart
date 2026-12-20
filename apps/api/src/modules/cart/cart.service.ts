import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { sumMinor, type CartView } from '@nexcart/shared';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { Product } from '../catalog/product.entity';
import { CartItem } from './cart-item.entity';
import { Cart } from './cart.entity';
import { couponDiscount } from './coupon-math';
import { Coupon } from './coupon.entity';

export interface CartOwner {
  userId?: string;
  guestToken?: string;
}

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) private readonly carts: Repository<Cart>,
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Coupon) private readonly coupons: Repository<Coupon>,
  ) {}

  async getOrCreate(owner: CartOwner): Promise<Cart> {
    const where = owner.userId
      ? { userId: owner.userId, status: 'active' as const }
      : owner.guestToken
        ? { guestToken: owner.guestToken, status: 'active' as const }
        : null;

    if (where) {
      const existing = await this.carts.findOne({ where, relations: { items: { product: true } } });
      if (existing) return existing;
    }
    const created = await this.carts.save(
      this.carts.create({
        userId: owner.userId ?? null,
        guestToken: owner.userId ? null : randomBytes(24).toString('base64url'),
        items: [],
      }),
    );
    return created;
  }

  async view(owner: CartOwner): Promise<CartView & { guestToken: string | null }> {
    return this.toView(await this.getOrCreate(owner));
  }

  async addItem(owner: CartOwner, productId: string, quantity: number) {
    const cart = await this.getOrCreate(owner);
    const product = await this.products.findOne({ where: { id: productId, isActive: true } });
    if (!product) throw new NotFoundException('Product not found');

    const line = cart.items.find((i) => i.productId === productId);
    const nextQty = (line?.quantity ?? 0) + quantity;
    if (nextQty > product.stock) throw new BadRequestException('Not enough stock');

    if (line) {
      await this.items.update({ id: line.id }, { quantity: nextQty });
    } else {
      await this.items.save(this.items.create({ cartId: cart.id, productId, quantity }));
    }
    return this.refresh(cart.id);
  }

  async updateItem(owner: CartOwner, itemId: string, quantity: number) {
    const cart = await this.getOrCreate(owner);
    const line = cart.items.find((i) => i.id === itemId);
    if (!line) throw new NotFoundException('Cart item not found');

    if (quantity === 0) {
      await this.items.delete({ id: itemId });
    } else {
      if (quantity > line.product.stock) throw new BadRequestException('Not enough stock');
      await this.items.update({ id: itemId }, { quantity });
    }
    // NEX-252: totals (and any coupon discount) must follow quantity changes.
    await this.recalculateDiscount(cart.id);
    return this.refresh(cart.id);
  }

  async applyCoupon(owner: CartOwner, rawCode: string) {
    const cart = await this.getOrCreate(owner);
    const code = rawCode.trim().toUpperCase();
    // NEX-259: a double-click sent two requests and the discount was added twice.
    if (cart.couponCode === code) return this.toView(cart);
    if (cart.couponCode) {
      throw new BadRequestException('Remove the applied coupon before using another one');
    }

    const coupon = await this.coupons.findOne({ where: { code, isActive: true } });
    if (!coupon) throw new BadRequestException('Coupon not found');
    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Coupon has expired');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('Coupon usage limit reached');
    }

    const subtotal = this.subtotal(cart);
    const discount = couponDiscount(coupon, subtotal);
    if (discount === 0) throw new BadRequestException('Cart does not qualify for this coupon');

    cart.couponCode = code;
    cart.discountMinor += discount;
    await this.carts.update(
      { id: cart.id },
      { couponCode: cart.couponCode, discountMinor: cart.discountMinor },
    );
    await this.coupons.increment({ id: coupon.id }, 'usedCount', 1);
    return this.refresh(cart.id);
  }

  async removeCoupon(owner: CartOwner) {
    const cart = await this.getOrCreate(owner);
    await this.carts.update({ id: cart.id }, { couponCode: null, discountMinor: 0 });
    return this.refresh(cart.id);
  }

  /** Called by checkout once the order has been created. */
  async markConverted(cartId: string): Promise<void> {
    await this.carts.update({ id: cartId }, { status: 'converted' });
  }

  async findActiveForCheckout(owner: CartOwner): Promise<Cart> {
    const cart = await this.getOrCreate(owner);
    if (!cart.items.length) throw new BadRequestException('Cart is empty');
    return cart;
  }

  subtotal(cart: Cart): number {
    return sumMinor(cart.items.map((i) => i.product.priceMinor * i.quantity));
  }

  toView(cart: Cart): CartView & { guestToken: string | null } {
    const subtotalMinor = this.subtotal(cart);
    const discountMinor = Math.min(cart.discountMinor, subtotalMinor);
    return {
      id: cart.id,
      guestToken: cart.guestToken,
      lines: cart.items.map((i) => ({
        id: i.id,
        productId: i.productId,
        name: i.product.name,
        unitPriceMinor: i.product.priceMinor,
        quantity: i.quantity,
        vendorId: i.product.vendorId,
      })),
      couponCode: cart.couponCode,
      subtotalMinor,
      discountMinor,
      totalMinor: subtotalMinor - discountMinor,
    };
  }

  private async recalculateDiscount(cartId: string): Promise<void> {
    const cart = await this.carts.findOneOrFail({
      where: { id: cartId },
      relations: { items: { product: true } },
    });
    if (!cart.couponCode) return;
    const coupon = await this.coupons.findOne({ where: { code: cart.couponCode } });
    const discount = coupon ? couponDiscount(coupon, this.subtotal(cart)) : 0;
    await this.carts.update({ id: cartId }, { discountMinor: discount });
  }

  private async refresh(cartId: string) {
    const cart = await this.carts.findOneOrFail({
      where: { id: cartId },
      relations: { items: { product: true } },
    });
    return this.toView(cart);
  }
}
