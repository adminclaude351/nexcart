import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Cart } from '../cart/cart.entity';
import { CartOwner, CartService } from '../cart/cart.service';
import { OrderDraft, OrdersService } from '../orders/orders.service';
import { CheckoutDto } from './checkout.dto';
import { GatewayEvent, PaymentGateway } from './gateway/payment-gateway';
import { verifySignature } from './gateway/signature';
import { Payment } from './payment.entity';
import { SavedCardsService } from './saved-cards.service';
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
    private readonly savedCards: SavedCardsService,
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

    let savedCardToken: string | undefined;
    if (dto.savedCardId) {
      if (!user) throw new BadRequestException('Sign in to pay with a saved card');
      savedCardToken = await this.savedCards.tokenFor(user.id, dto.savedCardId);
    }

    const intent = await this.gateway.createIntent(amountMinor, draft.currency, {
      cartId: cart.id,
      ...(savedCardToken ? { paymentMethod: savedCardToken, confirm: 'true' } : {}),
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
      oneClick: !!savedCardToken,
    };
  }

  /**
   * Gateway webhook. The gateway retries on any non-2xx and may deliver the same event
   * more than once.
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

    switch (event.type) {
      case 'payment.captured':
        await this.onCaptured(event);
        break;
      case 'payment.failed':
        await this.payments.update({ intentId: event.data.intentId }, { status: 'failed' });
        break;
      default:
        this.logger.log(`Ignoring webhook event ${event.type}`);
    }
    return { received: true };
  }

  private async onCaptured(event: GatewayEvent): Promise<void> {
    const payment = await this.payments.findOne({ where: { intentId: event.data.intentId } });
    if (!payment) throw new NotFoundException(`Unknown payment intent ${event.data.intentId}`);
    if (event.data.amountMinor !== payment.amountMinor) {
      throw new BadRequestException('Captured amount does not match payment');
    }

    await this.dataSource.transaction(async (tx) => {
      const order = await this.orders.createPaidOrder(tx, payment.checkoutSnapshot, payment.id);
      await tx.update(Payment, { id: payment.id }, { status: 'captured' });
      await tx.update(Cart, { id: payment.cartId }, { status: 'converted' });
      this.logger.log(`Order ${order.number} created for payment ${payment.id}`);
    });
  }
}
