import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/order.entity';
import { AdminOrdersService } from './admin-orders.service';
import { AdminController } from './admin.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Order])],
  controllers: [AdminController],
  providers: [AdminOrdersService],
})
export class AdminModule {}
