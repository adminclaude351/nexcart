import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from './address.entity';
import { AddressDto, UpdateProfileDto } from './dto';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Address) private readonly addresses: Repository<Address>,
  ) {}

  async getProfile(userId: string): Promise<User> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<User> {
    await this.users.update({ id: userId }, dto);
    return this.getProfile(userId);
  }

  listAddresses(userId: string): Promise<Address[]> {
    return this.addresses.find({ where: { userId }, order: { isDefault: 'DESC', label: 'ASC' } });
  }

  async addAddress(userId: string, dto: AddressDto): Promise<Address> {
    return this.addresses.manager.transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.update(Address, { userId }, { isDefault: false });
      }
      return tx.save(Address, tx.create(Address, { ...dto, userId, line2: dto.line2 ?? null }));
    });
  }

  async removeAddress(userId: string, addressId: string): Promise<void> {
    const result = await this.addresses.delete({ id: addressId, userId });
    if (!result.affected) throw new NotFoundException('Address not found');
  }
}
