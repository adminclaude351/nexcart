import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PaymentGateway, PaymentIntent } from './payment-gateway';

/**
 * Local/dev gateway. Production uses the Razorpay adapter configured in infra (NEX-116);
 * both deliver webhooks in the GatewayEvent shape after the edge adapter normalises them.
 */
@Injectable()
export class FakePaymentGateway extends PaymentGateway {
  async createIntent(amountMinor: number, currency: string): Promise<PaymentIntent> {
    const id = `pi_${randomBytes(12).toString('hex')}`;
    return {
      id,
      clientSecret: `${id}_secret_${randomBytes(8).toString('hex')}`,
      amountMinor,
      currency,
    };
  }
}
