import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { percentOf } from '@nexcart/shared';
import { Repository } from 'typeorm';
import { OrderItem } from '../orders/order-item.entity';
import { Vendor } from '../vendors/vendor.entity';
import { VendorPayout } from './vendor-payout.entity';

export interface PayoutPeriod {
  /** Inclusive start date, YYYY-MM-DD */
  from: string;
  /** Exclusive end date, YYYY-MM-DD. Consecutive periods share a boundary: [Dec 1, Dec 15), [Dec 15, Jan 1). */
  to: string;
}

interface VendorSales {
  orderCount: number;
  grossMinor: number;
}

/**
 * Vendor settlement (NEX-133 / NEX-134). Delivered orders in a period are paid out to each vendor
 * minus the platform commission.
 */
@Injectable()
export class PayoutsService {
  private readonly logger = new Logger(PayoutsService.name);

  constructor(
    @InjectRepository(VendorPayout) private readonly payouts: Repository<VendorPayout>,
    @InjectRepository(Vendor) private readonly vendors: Repository<Vendor>,
    @InjectRepository(OrderItem) private readonly orderItems: Repository<OrderItem>,
    private readonly config: ConfigService,
  ) {}

  async run(period: PayoutPeriod): Promise<VendorPayout[]> {
    if (period.from >= period.to) throw new BadRequestException('from must be before to');

    const vendors = await this.vendors.find({ where: { kycStatus: 'approved' } });
    const created: VendorPayout[] = [];
    for (const vendor of vendors) {
      const sales = await this.salesFor(vendor.id, period);
      if (sales.grossMinor === 0) continue;
      created.push(await this.payouts.save(this.buildPayout(vendor, period, sales)));
    }
    this.logger.log(`Payout run ${period.from}..${period.to}: ${created.length} payouts`);
    return created;
  }

  buildPayout(vendor: Vendor, period: PayoutPeriod, sales: VendorSales): VendorPayout {
    const commissionBps =
      vendor.commissionBps || this.config.get<number>('marketplace.commissionBps', 1000);
    const commissionMinor = percentOf(sales.grossMinor, commissionBps);
    return this.payouts.create({
      vendorId: vendor.id,
      periodStart: period.from,
      periodEnd: period.to,
      orderCount: sales.orderCount,
      grossMinor: sales.grossMinor,
      commissionBps,
      commissionMinor,
      netMinor: sales.grossMinor - commissionMinor,
      status: 'pending',
      paidAt: null,
    });
  }

  async salesFor(vendorId: string, period: PayoutPeriod): Promise<VendorSales> {
    const row = await this.orderItems
      .createQueryBuilder('i')
      .innerJoin('i.order', 'o')
      .select('COUNT(DISTINCT o.id)::int', 'orderCount')
      .addSelect('COALESCE(SUM(i.lineTotalMinor), 0)::int', 'grossMinor')
      .where('i.vendorId = :vendorId', { vendorId })
      .andWhere(`o.status = 'delivered'`)
      .andWhere('CAST(o.createdAt AS date) BETWEEN :from AND :to', {
        from: period.from,
        to: period.to,
      })
      .getRawOne<VendorSales>();
    return row ?? { orderCount: 0, grossMinor: 0 };
  }

  list(vendorId?: string): Promise<VendorPayout[]> {
    return this.payouts.find({
      where: vendorId ? { vendorId } : {},
      order: { periodStart: 'DESC', createdAt: 'DESC' },
      take: 100,
    });
  }

  async markPaid(payoutId: string): Promise<VendorPayout> {
    const payout = await this.payouts.findOne({ where: { id: payoutId } });
    if (!payout) throw new NotFoundException('Payout not found');
    if (payout.status === 'paid') throw new BadRequestException('Payout already paid');
    payout.status = 'paid';
    payout.paidAt = new Date();
    return this.payouts.save(payout);
  }
}
