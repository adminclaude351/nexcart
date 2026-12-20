/**
 * End-to-end happy path against a real PostgreSQL database.
 * Requires migrations + seed:  pnpm migration:run && pnpm seed && pnpm test:e2e
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Checkout flow (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app?.close();
  });

  it('reports health', async () => {
    await http
      .get('/health')
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('ok'));
  });

  it('lets a new customer buy a product', async () => {
    const email = `e2e-${Date.now()}@example.com`;
    const reg = await http
      .post('/api/v1/auth/register')
      .send({ email, password: 'Passw0rd!', fullName: 'E2E Buyer' })
      .expect(201);
    const auth = { Authorization: `Bearer ${reg.body.accessToken}` };

    const list = await http.get('/api/v1/products?category=books&sort=price_asc').expect(200);
    expect(list.body.items.length).toBeGreaterThan(0);
    const product = list.body.items.find((p: { inStock: boolean }) => p.inStock);

    await http
      .post('/api/v1/cart/items')
      .set(auth)
      .send({ productId: product.id, quantity: 2 })
      .expect(201);
    const cart = await http
      .post('/api/v1/cart/coupon')
      .set(auth)
      .send({ code: 'WELCOME10' })
      .expect(201);
    expect(cart.body.discountMinor).toBeGreaterThan(0);

    const checkout = await http
      .post('/api/v1/checkout')
      .set(auth)
      .send({
        shippingAddress: {
          recipientName: 'E2E Buyer',
          line1: '1 Test Street',
          city: 'Pune',
          state: 'MH',
          postalCode: '411001',
          country: 'IN',
          phone: '+919811111111',
        },
      })
      .expect(201);

    await http
      .post('/api/v1/payments/dev/simulate-capture')
      .send({ intentId: checkout.body.intentId, amountMinor: checkout.body.amountMinor })
      .expect(200);

    // Gateway redelivery (NEX-257): a second capture for the same intent must not create another order.
    await http
      .post('/api/v1/payments/dev/simulate-capture')
      .send({ intentId: checkout.body.intentId, amountMinor: checkout.body.amountMinor })
      .expect(200);

    const orders = await http.get('/api/v1/orders').set(auth).expect(200);
    expect(orders.body).toHaveLength(1);
    expect(orders.body[0].status).toBe('paid');
    expect(orders.body[0].totalMinor).toBe(checkout.body.amountMinor);
  });

  it('blocks customers from admin routes', async () => {
    const login = await http
      .post('/api/v1/auth/login')
      .send({ email: 'shopper@nexcart.dev', password: 'NexCart123' })
      .expect(200);
    await http
      .get('/api/v1/admin/orders')
      .set({ Authorization: `Bearer ${login.body.accessToken}` })
      .expect(403);
  });
});
