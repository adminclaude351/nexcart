import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Vendor } from '../vendors/vendor.entity';
import { PayoutsService } from './payouts.service';

describe('PayoutsService (NEX-133)', () => {
  const payouts = {
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ id: 'payout-1', ...x })),
    findOne: jest.fn(),
  };
  const vendors = { find: jest.fn() };
  const orderItems = { createQueryBuilder: jest.fn() };
  const service = new PayoutsService(
    payouts as never,
    vendors as never,
    orderItems as never,
    new ConfigService({ marketplace: { commissionBps: 1000 } }),
  );
  const period = { from: '2026-12-01', to: '2026-12-15' };
  const vendor = (over: Partial<Vendor> = {}) =>
    ({ id: 'v-1', commissionBps: null, kycStatus: 'approved', ...over }) as Vendor;

  beforeEach(() => jest.clearAllMocks());

  it('applies the platform default commission', () => {
    const p = service.buildPayout(vendor(), period, { orderCount: 3, grossMinor: 250000 });
    expect(p.commissionBps).toBe(1000);
    expect(p.commissionMinor).toBe(25000);
    expect(p.netMinor).toBe(225000);
  });

  it('uses a vendor-specific commission when set', () => {
    const p = service.buildPayout(vendor({ commissionBps: 800 }), period, {
      orderCount: 1,
      grossMinor: 100000,
    });
    expect(p.commissionMinor).toBe(8000);
    expect(p.netMinor).toBe(92000);
  });

  it('rounds commission to the nearest paisa', () => {
    const p = service.buildPayout(vendor({ commissionBps: 750 }), period, {
      orderCount: 1,
      grossMinor: 99999,
    });
    expect(p.commissionMinor).toBe(7500);
    expect(p.grossMinor - p.commissionMinor).toBe(p.netMinor);
  });

  it('creates payouts only for vendors with sales', async () => {
    vendors.find.mockResolvedValue([vendor({ id: 'v-1' }), vendor({ id: 'v-2' })]);
    jest
      .spyOn(service, 'salesFor')
      .mockResolvedValueOnce({ orderCount: 2, grossMinor: 50000 })
      .mockResolvedValueOnce({ orderCount: 0, grossMinor: 0 });

    const result = await service.run(period);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ vendorId: 'v-1', netMinor: 45000, status: 'pending' });
  });

  it('rejects an empty period', async () => {
    await expect(service.run({ from: '2026-12-15', to: '2026-12-15' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('refuses to pay a payout twice', async () => {
    payouts.findOne.mockResolvedValue({ id: 'payout-1', status: 'paid' });
    await expect(service.markPaid('payout-1')).rejects.toBeInstanceOf(BadRequestException);
  });
});
