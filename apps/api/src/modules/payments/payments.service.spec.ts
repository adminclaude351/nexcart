import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { signPayload } from './gateway/signature';
import { Payment } from './payment.entity';
import { PaymentsService } from './payments.service';

const SECRET = 'whsec_test';

function signed(event: object) {
  const raw = Buffer.from(JSON.stringify(event));
  return { raw, sig: signPayload(raw, SECRET) };
}

function captured(eventId: string) {
  return signed({
    id: eventId,
    type: 'payment.captured',
    createdAt: new Date().toISOString(),
    data: { intentId: 'pi_1', amountMinor: 104900 },
  });
}

describe('PaymentsService webhook', () => {
  let payment: {
    id: string;
    cartId: string;
    intentId: string;
    amountMinor: number;
    status: string;
    checkoutSnapshot: object;
  };
  const seenEvents = new Set<string>();

  const tx = {
    update: jest.fn(async (entity: unknown, _where: unknown, patch: { status?: string }) => {
      if (entity === Payment && patch.status) payment.status = patch.status;
    }),
    findOne: jest.fn(async () => payment),
    createQueryBuilder: jest.fn(() => {
      let eventId = '';
      const qb = {
        insert: () => qb,
        into: () => qb,
        values: (v: { eventId: string }) => ((eventId = v.eventId), qb),
        orIgnore: () => qb,
        returning: () => qb,
        execute: async () => {
          if (seenEvents.has(eventId)) return { raw: [] };
          seenEvents.add(eventId);
          return { raw: [{ event_id: eventId }] };
        },
      };
      return qb;
    }),
  };
  const dataSource = { transaction: jest.fn(async (fn: (m: unknown) => unknown) => fn(tx)) };
  const orders = { createPaidOrder: jest.fn(async () => ({ number: 'NXC-100001' })) };
  const service = new PaymentsService(
    {} as never,
    dataSource as never,
    {} as never,
    orders as never,
    {} as never,
    new ConfigService({ payments: { webhookSecret: SECRET } }),
  );

  beforeEach(() => {
    jest.clearAllMocks();
    seenEvents.clear();
    payment = {
      id: 'pay-1',
      cartId: 'cart-1',
      intentId: 'pi_1',
      amountMinor: 104900,
      status: 'created',
      checkoutSnapshot: { lines: [] },
    };
  });

  it('rejects a bad signature', async () => {
    const { raw } = signed({ type: 'payment.captured' });
    await expect(service.handleWebhook(raw, 'deadbeef')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('creates an order when a payment is captured', async () => {
    const { raw, sig } = captured('evt_1');

    await expect(service.handleWebhook(raw, sig)).resolves.toEqual({ received: true });
    expect(orders.createPaidOrder).toHaveBeenCalledTimes(1);
    expect(tx.findOne).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ lock: { mode: 'pessimistic_write' } }),
    );
    expect(payment.status).toBe('captured');
  });

  it('ignores a redelivery of the same event (NEX-257)', async () => {
    const { raw, sig } = captured('evt_1');

    await service.handleWebhook(raw, sig);
    await expect(service.handleWebhook(raw, sig)).resolves.toEqual({ received: true });

    expect(orders.createPaidOrder).toHaveBeenCalledTimes(1);
  });

  it('does not create a second order for a different event on an already captured payment', async () => {
    await service.handleWebhook(captured('evt_1').raw, captured('evt_1').sig);
    const second = captured('evt_2');
    await service.handleWebhook(second.raw, second.sig);

    expect(orders.createPaidOrder).toHaveBeenCalledTimes(1);
  });

  it('marks failed payments', async () => {
    const { raw, sig } = signed({
      id: 'evt_3',
      type: 'payment.failed',
      createdAt: new Date().toISOString(),
      data: { intentId: 'pi_1', amountMinor: 104900 },
    });
    await service.handleWebhook(raw, sig);
    expect(tx.update).toHaveBeenCalledWith(
      expect.anything(),
      { intentId: 'pi_1', status: 'created' },
      { status: 'failed' },
    );
    expect(orders.createPaidOrder).not.toHaveBeenCalled();
  });
});
