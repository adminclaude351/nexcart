import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FakePaymentGateway } from './gateway/fake-gateway';
import { SavedCardsService } from './saved-cards.service';

describe('SavedCardsService (NEX-108)', () => {
  const tx = {
    update: jest.fn(),
    create: jest.fn((_e: unknown, x: object) => x),
    save: jest.fn(async (_e: unknown, x: object) => ({ id: 'card-1', ...x })),
  };
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
    manager: { transaction: jest.fn(async (fn: (m: typeof tx) => unknown) => fn(tx)) },
  };
  const service = new SavedCardsService(repo as never, new FakePaymentGateway());

  beforeEach(() => jest.clearAllMocks());

  it('vaults a card and makes the first card the default', async () => {
    repo.count.mockResolvedValue(0);
    const card = await service.add('user-1', 'nonce_visa_4242_12_2030');

    expect(card).toMatchObject({
      brand: 'visa',
      last4: '4242',
      expMonth: 12,
      expYear: 2030,
      isDefault: true,
    });
    expect(card).not.toHaveProperty('gatewayToken');
    expect(tx.update).toHaveBeenCalledWith(
      expect.anything(),
      { userId: 'user-1' },
      { isDefault: false },
    );
  });

  it('limits the number of saved cards', async () => {
    repo.count.mockResolvedValue(5);
    await expect(service.add('user-1', 'nonce_visa_4242_12_2030')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('only sets a default on cards the user owns', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.setDefault('user-1', 'someone-elses-card')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 'someone-elses-card', userId: 'user-1' },
    });
  });

  it('removes a card', async () => {
    repo.delete.mockResolvedValue({ affected: 1 });
    await expect(service.remove('card-1')).resolves.toBeUndefined();
  });

  it('refuses expired cards for one-click payments', async () => {
    repo.createQueryBuilder.mockReturnValue({
      addSelect: () => ({
        where: () => ({
          getOne: async () => ({ gatewayToken: 'card_x', expMonth: 1, expYear: 2020 }),
        }),
      }),
    });
    await expect(service.tokenFor('user-1', 'card-1')).rejects.toBeInstanceOf(BadRequestException);
  });
});
