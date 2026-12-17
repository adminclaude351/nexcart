import { Type } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class ShippingAddressDto {
  @IsString() @MaxLength(120) recipientName: string;
  @IsString() @MaxLength(200) line1: string;
  @IsOptional() @IsString() @MaxLength(200) line2?: string;
  @IsString() @MaxLength(80) city: string;
  @IsString() @MaxLength(80) state: string;
  @IsString() @Length(4, 10) postalCode: string;
  @IsString() @Length(2, 2) country: string;
  @IsString() @MaxLength(20) phone: string;
}

export class CheckoutDto {
  /** Required for guest checkout; ignored for signed-in users. */
  @IsOptional() @IsEmail() email?: string;

  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto;

  /** One-click checkout with a saved card (NEX-108). Signed-in users only. */
  @IsOptional()
  @IsUUID()
  savedCardId?: string;
}
