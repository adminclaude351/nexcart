import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderItem } from '../orders/order-item.entity';
import { Vendor } from '../vendors/vendor.entity';
import { VendorsModule } from '../vendors/vendors.module';
import { PayoutsController } from './payouts.controller';
import { PayoutsService } from './payouts.service';
import { VendorPayout } from './vendor-payout.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VendorPayout, Vendor, OrderItem]), VendorsModule],
  controllers: [PayoutsController],
  providers: [PayoutsService],
})
export class PayoutsModule {}
