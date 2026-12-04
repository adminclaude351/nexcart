import { IsInt, IsString, IsUUID, Matches, Max, Min } from 'class-validator';

export class AddItemDto {
  @IsUUID() productId: string;
  @IsInt() @Min(1) @Max(20) quantity: number;
}

export class UpdateItemDto {
  @IsInt() @Min(0) @Max(20) quantity: number;
}

export class ApplyCouponDto {
  @IsString()
  @Matches(/^[A-Z0-9_-]{3,32}$/i)
  code: string;
}
