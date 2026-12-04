import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CartOwner, CartService } from './cart.service';
import { AddItemDto, ApplyCouponDto, UpdateItemDto } from './dto/cart.dto';

/** Cart works for guests (x-cart-token header) and signed-in users (bearer token). */
@Public()
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  private owner(req: Request, guestToken?: string): CartOwner {
    const user = (req as Request & { user?: AuthUser }).user;
    return user ? { userId: user.id } : { guestToken };
  }

  @Get()
  get(@Req() req: Request, @Headers('x-cart-token') token?: string) {
    return this.cart.view(this.owner(req, token));
  }

  @Post('items')
  add(@Req() req: Request, @Body() dto: AddItemDto, @Headers('x-cart-token') token?: string) {
    return this.cart.addItem(this.owner(req, token), dto.productId, dto.quantity);
  }

  @Patch('items/:id')
  update(
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateItemDto,
    @Headers('x-cart-token') token?: string,
  ) {
    return this.cart.updateItem(this.owner(req, token), id, dto.quantity);
  }

  @Post('coupon')
  applyCoupon(
    @Req() req: Request,
    @Body() dto: ApplyCouponDto,
    @Headers('x-cart-token') token?: string,
  ) {
    return this.cart.applyCoupon(this.owner(req, token), dto.code);
  }

  @Delete('coupon')
  removeCoupon(@Req() req: Request, @Headers('x-cart-token') token?: string) {
    return this.cart.removeCoupon(this.owner(req, token));
  }
}
