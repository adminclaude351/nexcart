import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export const PRODUCT_SORTS = ['relevance', 'price_asc', 'price_desc', 'newest', 'rating'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export class ListProductsQueryDto extends PaginationQueryDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxPrice?: number;
  @IsOptional() @IsIn(PRODUCT_SORTS) sort?: ProductSort;
  @IsOptional() @IsUUID() vendorId?: string;
}

export class CreateProductDto {
  @IsString() @MaxLength(200) name: string;
  @IsString() @MaxLength(5000) description: string;
  @IsUUID() categoryId: string;
  @IsInt() @Min(1) priceMinor: number;
  @IsInt() @Min(0) stock: number;
  @IsArray() @ArrayMaxSize(10) @IsUrl({}, { each: true }) images: string[];
}

export class UpdateProductDto {
  @IsOptional() @IsString() @MaxLength(200) name?: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsInt() @Min(1) priceMinor?: number;
  @IsOptional() @IsInt() @Min(0) stock?: number;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsUrl({}, { each: true }) images?: string[];
}
