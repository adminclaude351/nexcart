import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  normalizePageRequest,
  toPage,
  type OrderStatus,
  type OrderView,
  type Page,
} from '@nexcart/shared';
import { Repository } from 'typeorm';
import { Order } from '../orders/order.entity';
import { toOrderView } from '../orders/orders.service';

export interface AdminOrderFilter {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  q?: string;
}

@Injectable()
export class AdminOrdersService {
  constructor(@InjectRepository(Order) private readonly orders: Repository<Order>) {}

  async list(filter: AdminOrderFilter): Promise<Page<OrderView>> {
    const req = normalizePageRequest(filter.page, filter.limit);
    const qb = this.orders
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.items', 'i')
      .orderBy('o.createdAt', 'DESC')
      .addOrderBy('o.id', 'DESC');

    if (filter.status) qb.andWhere('o.status = :status', { status: filter.status });
    if (filter.q) {
      qb.andWhere('(o.number ILIKE :q OR o.customerEmail ILIKE :q)', { q: `%${filter.q}%` });
    }

    const [rows, total] = await qb
      .skip(req.page * req.limit)
      .take(req.limit)
      .getManyAndCount();

    return toPage(rows.map(toOrderView), total, req);
  }

  async summary(): Promise<{ status: OrderStatus; count: number }[]> {
    const rows = await this.orders
      .createQueryBuilder('o')
      .select('o.status', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('o.status')
      .getRawMany<{ status: OrderStatus; count: number }>();
    return rows;
  }
}
