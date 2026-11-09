import { IsBoolean, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;
}

export class AddressDto {
  @IsString() @MaxLength(40) label: string;
  @IsString() @MaxLength(120) recipientName: string;
  @IsString() @MaxLength(200) line1: string;
  @IsOptional() @IsString() @MaxLength(200) line2?: string;
  @IsString() @MaxLength(80) city: string;
  @IsString() @MaxLength(80) state: string;
  @IsString() @Length(4, 10) postalCode: string;
  @IsOptional() @IsString() @Length(2, 2) country?: string;
  @IsString() @MaxLength(20) phone: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}
