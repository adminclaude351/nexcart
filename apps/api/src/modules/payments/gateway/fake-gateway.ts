import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PaymentGateway, PaymentIntent, VaultedCard } from './payment-gateway';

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

  /** Test nonces look like `nonce_visa_4242_12_2029`. */
  async vaultCard(_customerRef: string, cardNonce: string): Promise<VaultedCard> {
    const [, brand = 'visa', last4 = '4242', month = '12', year = '2030'] = cardNonce.split('_');
    return {
      token: `card_${randomBytes(12).toString('hex')}`,
      brand,
      last4,
      expMonth: Number(month),
      expYear: Number(year),
    };
  }
}
