import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { OrderStatus, OrderView } from '@nexcart/shared';
import { EntityManager, Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Product } from '../catalog/product.entity';
import { OrderItem } from './order-item.entity';
import { canTransition } from './order-status';
import { Order, ShippingAddressSnapshot } from './order.entity';

export interface OrderDraft {
  userId: string | null;
  customerEmail: string;
  couponCode: string | null;
  discountMinor: number;
  shippingMinor: number;
  currency: 'INR' | 'USD';
  shippingAddress: ShippingAddressSnapshot;
  lines: {
    productId: string;
    vendorId: string;
    name: string;
    unitPriceMinor: number;
    quantity: number;
  }[];
}

export function toOrderView(o: Order): OrderView {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    totalMinor: o.totalMinor,
    currency: o.currency,
    createdAt: o.createdAt.toISOString(),
    customerEmail: o.customerEmail,
    itemCount: o.items?.reduce((n, i) => n + i.quantity, 0) ?? 0,
  };
}

@Injectable()
export class OrdersService {
  constructor(@InjectRepository(Order) private readonly orders: Repository<Order>) {}

  /**
   * Persists a paid order from a checkout snapshot and decrements stock.
   * Must run inside the caller's transaction.
   */
  async createPaidOrder(tx: EntityManager, draft: OrderDraft, paymentId: string): Promise<Order> {
    const [{ nextval }] = await tx.query(`SELECT nextval('order_number_seq') AS nextval`);
    const items = draft.lines.map((l) =>
      tx.create(OrderItem, {
        productId: l.productId,
        vendorId: l.vendorId,
        productName: l.name,
        unitPriceMinor: l.unitPriceMinor,
        quantity: l.quantity,
        lineTotalMinor: l.unitPriceMinor * l.quantity,
      }),
    );
    const subtotalMinor = items.reduce((s, i) => s + i.lineTotalMinor, 0);

    for (const line of draft.lines) {
      const res = await tx
        .createQueryBuilder()
        .update(Product)
        .set({ stock: () => `stock - ${Number(line.quantity)}` })
        .where('id = :id AND stock >= :qty', { id: line.productId, qty: line.quantity })
        .execute();
      if (!res.affected) throw new BadRequestException(`Insufficient stock for ${line.name}`);
    }

    return tx.save(
      Order,
      tx.create(Order, {
        number: `NXC-${nextval}`,
        userId: draft.userId,
        customerEmail: draft.customerEmail,
        status: 'paid',
        subtotalMinor,
        discountMinor: draft.discountMinor,
        shippingMinor: draft.shippingMinor,
        totalMinor: subtotalMinor - draft.discountMinor + draft.shippingMinor,
        currency: draft.currency,
        couponCode: draft.couponCode,
        shippingAddress: draft.shippingAddress,
        paymentId,
        items,
      }),
    );
  }

  async listForUser(userId: string): Promise<OrderView[]> {
    const rows = await this.orders.find({
      where: { userId },
      relations: { items: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return rows.map(toOrderView);
  }

  async getForUser(user: AuthUser, orderId: string): Promise<Order> {
    const order = await this.orders.findOne({ where: { id: orderId }, relations: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    if (user.role !== 'admin' && order.userId !== user.id) throw new ForbiddenException();
    return order;
  }

  async transition(orderId: string, to: OrderStatus): Promise<Order> {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (!canTransition(order.status, to)) {
      throw new BadRequestException(`Cannot move order from ${order.status} to ${to}`);
    }
    order.status = to;
    return this.orders.save(order);
  }
}
