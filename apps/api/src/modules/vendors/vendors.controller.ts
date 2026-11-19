import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { KycStatus } from './vendor.entity';
import { VendorsService } from './vendors.service';

class OnboardVendorDto {
  @IsString() @MaxLength(120) displayName: string;
  @IsOptional() @IsString() @Length(15, 15) gstin?: string;
}

class KycDecisionDto {
  @IsIn(['approved', 'rejected']) status: KycStatus;
}

@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendors: VendorsService) {}

  @Post('onboard')
  onboard(@CurrentUser() user: AuthUser, @Body() dto: OnboardVendorDto) {
    return this.vendors.onboard(user.id, dto.displayName, dto.gstin);
  }

  @Roles('vendor')
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.vendors.forOwner(user.id);
  }

  @Roles('admin')
  @Patch(':id/kyc')
  decideKyc(@Param('id', ParseUUIDPipe) id: string, @Body() dto: KycDecisionDto) {
    return this.vendors.setKycStatus(id, dto.status);
  }
}
