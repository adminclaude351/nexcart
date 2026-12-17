import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { signPayload } from './gateway/signature';
import { PaymentsService } from './payments.service';

const SECRET = 'whsec_test';

function signed(event: object) {
  const raw = Buffer.from(JSON.stringify(event));
  return { raw, sig: signPayload(raw, SECRET) };
}

describe('PaymentsService webhook', () => {
  const payment = {
    id: 'pay-1',
    cartId: 'cart-1',
    intentId: 'pi_1',
    amountMinor: 104900,
    status: 'created',
    checkoutSnapshot: { lines: [] },
  };
  const payments = { findOne: jest.fn(async () => payment), update: jest.fn() };
  const tx = { update: jest.fn() };
  const dataSource = { transaction: jest.fn(async (fn: (m: unknown) => unknown) => fn(tx)) };
  const orders = { createPaidOrder: jest.fn(async () => ({ number: 'NXC-100001' })) };
  const service = new PaymentsService(
    payments as never,
    dataSource as never,
    {} as never,
    orders as never,
    {} as never,
    new ConfigService({ payments: { webhookSecret: SECRET } }),
    {} as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('rejects a bad signature', async () => {
    const { raw } = signed({ type: 'payment.captured' });
    await expect(service.handleWebhook(raw, 'deadbeef')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('creates an order when a payment is captured', async () => {
    const { raw, sig } = signed({
      id: 'evt_1',
      type: 'payment.captured',
      createdAt: new Date().toISOString(),
      data: { intentId: 'pi_1', amountMinor: 104900 },
    });

    await expect(service.handleWebhook(raw, sig)).resolves.toEqual({ received: true });
    expect(orders.createPaidOrder).toHaveBeenCalledTimes(1);
    expect(tx.update).toHaveBeenCalledWith(
      expect.anything(),
      { id: 'pay-1' },
      { status: 'captured' },
    );
  });

  it('marks failed payments', async () => {
    const { raw, sig } = signed({
      id: 'evt_2',
      type: 'payment.failed',
      createdAt: new Date().toISOString(),
      data: { intentId: 'pi_1', amountMinor: 104900 },
    });
    await service.handleWebhook(raw, sig);
    expect(payments.update).toHaveBeenCalledWith({ intentId: 'pi_1' }, { status: 'failed' });
    expect(orders.createPaidOrder).not.toHaveBeenCalled();
  });
});
