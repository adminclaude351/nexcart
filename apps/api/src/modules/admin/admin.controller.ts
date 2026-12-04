import { Controller, Get, Query } from '@nestjs/common';
import type { OrderStatus } from '@nexcart/shared';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { ORDER_TRANSITIONS } from '../orders/order-status';
import { AdminOrdersService } from './admin-orders.service';

class AdminOrdersQueryDto extends PaginationQueryDto {
  @IsOptional() @IsIn(Object.keys(ORDER_TRANSITIONS)) status?: OrderStatus;
  @IsOptional() @IsString() @MaxLength(100) q?: string;
}

@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly orders: AdminOrdersService) {}

  @Get('orders')
  listOrders(@Query() query: AdminOrdersQueryDto) {
    return this.orders.list(query);
  }

  @Get('orders/summary')
  summary() {
    return this.orders.summary();
  }
}
