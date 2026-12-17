import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartModule } from '../cart/cart.module';
import { OrdersModule } from '../orders/orders.module';
import { FakePaymentGateway } from './gateway/fake-gateway';
import { PaymentGateway } from './gateway/payment-gateway';
import { Payment } from './payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { SavedCard } from './saved-card.entity';
import { SavedCardsController } from './saved-cards.controller';
import { SavedCardsService } from './saved-cards.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, SavedCard]), CartModule, OrdersModule],
  controllers: [PaymentsController, SavedCardsController],
  providers: [
    PaymentsService,
    SavedCardsService,
    { provide: PaymentGateway, useClass: FakePaymentGateway },
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
