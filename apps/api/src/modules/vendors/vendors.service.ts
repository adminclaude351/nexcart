import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { KycStatus, Vendor } from './vendor.entity';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

@Injectable()
export class VendorsService {
  constructor(
    @InjectRepository(Vendor) private readonly vendors: Repository<Vendor>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async onboard(userId: string, displayName: string, gstin?: string): Promise<Vendor> {
    if (await this.vendors.findOne({ where: { ownerUserId: userId } })) {
      throw new ConflictException('You already have a vendor account');
    }
    const vendor = await this.vendors.save(
      this.vendors.create({
        ownerUserId: userId,
        displayName,
        slug: `${slugify(displayName)}-${userId.slice(0, 6)}`,
        gstin: gstin ?? null,
        kycStatus: gstin ? 'submitted' : 'pending',
      }),
    );
    await this.users.update({ id: userId }, { role: 'vendor' });
    return vendor;
  }

  async forOwner(userId: string): Promise<Vendor> {
    const vendor = await this.vendors.findOne({ where: { ownerUserId: userId } });
    if (!vendor) throw new NotFoundException('No vendor account for this user');
    return vendor;
  }

  async setKycStatus(vendorId: string, status: KycStatus): Promise<Vendor> {
    const vendor = await this.vendors.findOne({ where: { id: vendorId } });
    if (!vendor) throw new NotFoundException('Vendor not found');
    vendor.kycStatus = status;
    return this.vendors.save(vendor);
  }
}
