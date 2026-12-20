import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentGateway } from './gateway/payment-gateway';
import { SavedCard } from './saved-card.entity';

const MAX_CARDS_PER_USER = 5;

@Injectable()
export class SavedCardsService {
  private readonly logger = new Logger(SavedCardsService.name);

  constructor(
    @InjectRepository(SavedCard) private readonly cards: Repository<SavedCard>,
    private readonly gateway: PaymentGateway,
  ) {}

  list(userId: string): Promise<SavedCard[]> {
    return this.cards.find({ where: { userId }, order: { isDefault: 'DESC', createdAt: 'DESC' } });
  }

  async add(userId: string, cardNonce: string, makeDefault = false): Promise<SavedCard> {
    const count = await this.cards.count({ where: { userId } });
    if (count >= MAX_CARDS_PER_USER) {
      throw new BadRequestException(`You can save up to ${MAX_CARDS_PER_USER} cards`);
    }

    const vaulted = await this.gateway.vaultCard(userId, cardNonce);
    this.logger.log(`Vaulted card for user ${userId}: ${JSON.stringify(vaulted)}`);

    const isDefault = makeDefault || count === 0;
    return this.cards.manager.transaction(async (tx) => {
      if (isDefault) await tx.update(SavedCard, { userId }, { isDefault: false });
      const saved = await tx.save(
        SavedCard,
        tx.create(SavedCard, {
          userId,
          gatewayToken: vaulted.token,
          brand: vaulted.brand,
          last4: vaulted.last4,
          expMonth: vaulted.expMonth,
          expYear: vaulted.expYear,
          isDefault,
        }),
      );
      // gateway_token is select:false on reads; strip it from the insert result too.
      delete (saved as Partial<SavedCard>).gatewayToken;
      return saved;
    });
  }

  async setDefault(userId: string, cardId: string): Promise<SavedCard> {
    const card = await this.cards.findOne({ where: { id: cardId, userId } });
    if (!card) throw new NotFoundException('Card not found');
    await this.cards.manager.transaction(async (tx) => {
      await tx.update(SavedCard, { userId }, { isDefault: false });
      await tx.update(SavedCard, { id: cardId }, { isDefault: true });
    });
    return { ...card, isDefault: true };
  }

  async remove(cardId: string): Promise<void> {
    const result = await this.cards.delete({ id: cardId });
    if (!result.affected) throw new NotFoundException('Card not found');
  }

  /** Vault token for a one-click payment; only for the card's owner. */
  async tokenFor(userId: string, cardId: string): Promise<string> {
    const card = await this.cards
      .createQueryBuilder('c')
      .addSelect('c.gatewayToken')
      .where('c.id = :cardId AND c.userId = :userId', { cardId, userId })
      .getOne();
    if (!card) throw new NotFoundException('Card not found');
    if (new Date(card.expYear, card.expMonth, 1) <= new Date()) {
      throw new BadRequestException('This card has expired');
    }
    return card.gatewayToken;
  }
}
