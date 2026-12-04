import { Body, Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import type { OrderStatus } from '@nexcart/shared';
import { IsIn } from 'class-validator';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ORDER_TRANSITIONS } from './order-status';
import { OrdersService } from './orders.service';

class TransitionDto {
  @IsIn(Object.keys(ORDER_TRANSITIONS))
  status: OrderStatus;
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.orders.listForUser(user.id);
  }

  @Get(':id')
  one(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.getForUser(user, id);
  }

  @Roles('admin')
  @Patch(':id/status')
  transition(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TransitionDto) {
    return this.orders.transition(id, dto.status);
  }
}
