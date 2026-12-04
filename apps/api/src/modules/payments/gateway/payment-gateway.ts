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

export abstract class PaymentGateway {
  abstract createIntent(
    amountMinor: number,
    currency: string,
    metadata: Record<string, string>,
  ): Promise<PaymentIntent>;
}

export const PAYMENT_SIGNATURE_HEADER = 'x-nexcart-signature';
