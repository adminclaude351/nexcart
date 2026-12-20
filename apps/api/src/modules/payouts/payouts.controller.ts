import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { VendorsService } from '../vendors/vendors.service';
import { PayoutsService } from './payouts.service';

class RunPayoutsDto {
  @IsDateString() from: string;
  @IsDateString() to: string;
}

class ListPayoutsQuery {
  @IsOptional() @IsUUID() vendorId?: string;
}

@Controller()
export class PayoutsController {
  constructor(
    private readonly payouts: PayoutsService,
    private readonly vendors: VendorsService,
  ) {}

  @Roles('admin')
  @Post('admin/payouts/run')
  run(@Body() dto: RunPayoutsDto) {
    return this.payouts.run({ from: dto.from.slice(0, 10), to: dto.to.slice(0, 10) });
  }

  @Roles('admin')
  @Get('admin/payouts')
  list(@Query() query: ListPayoutsQuery) {
    return this.payouts.list(query.vendorId);
  }

  @Roles('admin')
  @Patch('admin/payouts/:id/paid')
  markPaid(@Param('id', ParseUUIDPipe) id: string) {
    return this.payouts.markPaid(id);
  }

  @Roles('vendor')
  @Get('vendors/me/payouts')
  async mine(@CurrentUser() user: AuthUser) {
    const vendor = await this.vendors.forOwner(user.id);
    return this.payouts.list(vendor.id);
  }
}
