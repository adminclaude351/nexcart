import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Cart } from '../cart/cart.entity';
import { CartOwner, CartService } from '../cart/cart.service';
import { OrderDraft, OrdersService } from '../orders/orders.service';
import { CheckoutDto } from './checkout.dto';
import { GatewayEvent, PaymentGateway } from './gateway/payment-gateway';
import { verifySignature } from './gateway/signature';
import { Payment } from './payment.entity';
import { ProcessedWebhookEvent } from './processed-webhook-event.entity';
import { shippingFor } from './shipping';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    private readonly dataSource: DataSource,
    private readonly cart: CartService,
    private readonly orders: OrdersService,
    private readonly gateway: PaymentGateway,
    private readonly config: ConfigService,
  ) {}

  async checkout(user: AuthUser | undefined, owner: CartOwner, dto: CheckoutDto) {
    const cart = await this.cart.findActiveForCheckout(owner);
    const view = this.cart.toView(cart);

    const email = user ? user.email : dto.email;
    if (!email) throw new BadRequestException('Email is required for guest checkout');

    const lines = view.lines.map((l) => ({
      productId: l.productId,
      vendorId: l.vendorId,
      name: l.name,
      unitPriceMinor: l.unitPriceMinor,
      quantity: l.quantity,
    }));
    const draft: OrderDraft = {
      userId: user?.id ?? null,
      customerEmail: email,
      couponCode: view.couponCode,
      discountMinor: view.discountMinor,
      shippingMinor: shippingFor(lines),
      currency: 'INR',
      shippingAddress: { ...dto.shippingAddress, line2: dto.shippingAddress.line2 ?? null },
      lines,
    };
    const amountMinor = view.totalMinor + draft.shippingMinor;

    const intent = await this.gateway.createIntent(amountMinor, draft.currency, {
      cartId: cart.id,
    });
    const payment = await this.payments.save(
      this.payments.create({
        userId: user?.id ?? null,
        cartId: cart.id,
        intentId: intent.id,
        amountMinor,
        currency: draft.currency,
        status: 'created',
        checkoutSnapshot: draft,
      }),
    );
    return {
      paymentId: payment.id,
      intentId: intent.id,
      clientSecret: intent.clientSecret,
      amountMinor,
    };
  }

  /**
   * Gateway webhook. The gateway retries on any non-2xx and may deliver the same event more than
   * once, sometimes concurrently. Each event id is recorded in the same transaction as its side
   * effects, so a redelivery is acknowledged without being processed again (NEX-257).
   */
  async handleWebhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ): Promise<{ received: true }> {
    const secret = this.config.get<string>('payments.webhookSecret') ?? '';
    if (!rawBody || !verifySignature(rawBody, signature, secret)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    const event = JSON.parse(rawBody.toString('utf8')) as GatewayEvent;

    await this.dataSource.transaction(async (tx) => {
      const inserted = await tx
        .createQueryBuilder()
        .insert()
        .into(ProcessedWebhookEvent)
        .values({ eventId: event.id, type: event.type })
        .orIgnore()
        .returning('event_id')
        .execute();
      if (!inserted.raw.length) {
        this.logger.log(`Duplicate webhook ${event.id} (${event.type}) ignored`);
        return;
      }

      switch (event.type) {
        case 'payment.captured':
          await this.onCaptured(tx, event);
          break;
        case 'payment.failed':
          await tx.update(
            Payment,
            { intentId: event.data.intentId, status: 'created' },
            { status: 'failed' },
          );
          break;
        default:
          this.logger.log(`Ignoring webhook event ${event.type}`);
      }
    });
    return { received: true };
  }

  private async onCaptured(tx: EntityManager, event: GatewayEvent): Promise<void> {
    // Row lock: a second event for the same intent (different event id) waits here, then sees 'captured'.
    const payment = await tx.findOne(Payment, {
      where: { intentId: event.data.intentId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!payment) throw new NotFoundException(`Unknown payment intent ${event.data.intentId}`);
    if (payment.status === 'captured') {
      this.logger.log(`Payment ${payment.id} already captured, skipping order creation`);
      return;
    }
    if (event.data.amountMinor !== payment.amountMinor) {
      throw new BadRequestException('Captured amount does not match payment');
    }

    const order = await this.orders.createPaidOrder(tx, payment.checkoutSnapshot, payment.id);
    await tx.update(Payment, { id: payment.id }, { status: 'captured' });
    await tx.update(Cart, { id: payment.cartId }, { status: 'converted' });
    this.logger.log(`Order ${order.number} created for payment ${payment.id}`);
  }
}
