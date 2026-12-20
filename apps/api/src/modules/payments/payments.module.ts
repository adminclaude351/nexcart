import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartModule } from '../cart/cart.module';
import { OrdersModule } from '../orders/orders.module';
import { FakePaymentGateway } from './gateway/fake-gateway';
import { PaymentGateway } from './gateway/payment-gateway';
import { Payment } from './payment.entity';
import { ProcessedWebhookEvent } from './processed-webhook-event.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, ProcessedWebhookEvent]), CartModule, OrdersModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, { provide: PaymentGateway, useClass: FakePaymentGateway }],
  exports: [PaymentsService],
})
export class PaymentsModule {}
