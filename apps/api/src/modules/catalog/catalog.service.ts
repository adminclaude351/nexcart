import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  normalizePageRequest,
  pageOffset,
  toPage,
  type Page,
  type ProductDetail,
  type ProductSummary,
} from '@nexcart/shared';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { slugify } from '../vendors/vendors.service';
import { Vendor } from '../vendors/vendor.entity';
import { Category } from './category.entity';
import { CreateProductDto, ListProductsQueryDto, UpdateProductDto } from './dto/product.dto';
import { Product } from './product.entity';

export function toSummary(p: Product): ProductSummary {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    priceMinor: p.priceMinor,
    currency: p.currency,
    imageUrl: p.images[0] ?? null,
    rating: p.ratingAvg === null ? null : Number(p.ratingAvg),
    vendorName: p.vendor?.displayName ?? '',
    inStock: p.stock > 0,
  };
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Vendor) private readonly vendors: Repository<Vendor>,
  ) {}

  listCategories(): Promise<Category[]> {
    return this.categories.find({ order: { name: 'ASC' } });
  }

  async list(query: ListProductsQueryDto): Promise<Page<ProductSummary>> {
    const req = normalizePageRequest(query.page, query.limit);
    const qb = this.products
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.vendor', 'v')
      .leftJoin('p.category', 'c')
      .where('p.isActive = true');

    if (query.q) qb.andWhere('p.name ILIKE :q', { q: `%${query.q.replace(/[%_]/g, '\\$&')}%` });
    if (query.category) qb.andWhere('c.slug = :category', { category: query.category });
    if (query.vendorId) qb.andWhere('p.vendorId = :vendorId', { vendorId: query.vendorId });
    if (query.minPrice !== undefined) qb.andWhere('p.priceMinor >= :min', { min: query.minPrice });
    if (query.maxPrice !== undefined) qb.andWhere('p.priceMinor <= :max', { max: query.maxPrice });

    switch (query.sort) {
      case 'price_asc':
        qb.orderBy('p.priceMinor', 'ASC');
        break;
      case 'price_desc':
        qb.orderBy('p.priceMinor', 'DESC');
        break;
      case 'rating':
        qb.orderBy('p.ratingAvg', 'DESC', 'NULLS LAST');
        break;
      default:
        qb.orderBy('p.createdAt', 'DESC');
    }
    qb.addOrderBy('p.id', 'ASC');

    const [rows, total] = await qb.skip(pageOffset(req)).take(req.limit).getManyAndCount();
    return toPage(rows.map(toSummary), total, req);
  }

  async getBySlug(slug: string): Promise<ProductDetail> {
    const p = await this.products.findOne({
      where: { slug, isActive: true },
      relations: { vendor: true, category: true },
    });
    if (!p) throw new NotFoundException('Product not found');
    return {
      ...toSummary(p),
      description: p.description,
      images: p.images,
      categorySlug: p.category.slug,
      stock: p.stock,
    };
  }

  async create(ownerUserId: string, dto: CreateProductDto): Promise<Product> {
    const vendor = await this.vendors.findOne({ where: { ownerUserId } });
    if (!vendor) throw new ForbiddenException('Vendor account required');
    if (vendor.kycStatus !== 'approved')
      throw new ForbiddenException('Vendor KYC not approved yet');

    return this.products.save(
      this.products.create({
        ...dto,
        vendorId: vendor.id,
        slug: `${slugify(dto.name)}-${randomBytes(3).toString('hex')}`,
      }),
    );
  }

  async update(ownerUserId: string, productId: string, dto: UpdateProductDto): Promise<Product> {
    const product = await this.products.findOne({
      where: { id: productId },
      relations: { vendor: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.vendor.ownerUserId !== ownerUserId)
      throw new ForbiddenException('Not your product');
    Object.assign(product, dto);
    return this.products.save(product);
  }
}
