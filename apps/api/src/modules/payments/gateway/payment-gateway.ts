export interface PaymentIntent {
  id: string;
  clientSecret: string;
  amountMinor: number;
  currency: string;
}

export interface GatewayEvent {
  id: string;
  type: 'payment.captured' | 'payment.failed' | 'refund.processed';
  createdAt: string;
  data: { intentId: string; amountMinor: number };
}

export interface VaultedCard {
  token: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export abstract class PaymentGateway {
  /** Exchange a one-time card nonce from the client SDK for a reusable vault token. */
  abstract vaultCard(customerRef: string, cardNonce: string): Promise<VaultedCard>;

  abstract createIntent(
    amountMinor: number,
    currency: string,
    metadata: Record<string, string>,
  ): Promise<PaymentIntent>;
}

export const PAYMENT_SIGNATURE_HEADER = 'x-nexcart-signature';
