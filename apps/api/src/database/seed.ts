/* eslint-disable no-console */
import * as bcrypt from 'bcryptjs';
import dataSource from './data-source';
import { Category } from '../modules/catalog/category.entity';
import { Product } from '../modules/catalog/product.entity';
import { Coupon } from '../modules/cart/coupon.entity';
import { Order } from '../modules/orders/order.entity';
import { OrderItem } from '../modules/orders/order-item.entity';
import { User } from '../modules/users/user.entity';
import { Vendor } from '../modules/vendors/vendor.entity';

/**
 * Local demo data. Idempotent: wipes catalog/orders and reloads.
 *   pnpm --filter @nexcart/api seed
 * Logins (password for all: NexCart123):
 *   admin@nexcart.dev (admin), shopper@nexcart.dev (customer), vendor1@nexcart.dev / vendor2@nexcart.dev (vendors)
 */
const CATEGORIES = [
  ['Electronics', 'electronics'],
  ['Fashion', 'fashion'],
  ['Home & Kitchen', 'home-kitchen'],
  ['Books', 'books'],
] as const;

const PRODUCTS: [string, string, number, number][] = [
  ['Wireless Earbuds Pro', 'electronics', 349900, 40],
  ['Smart Fitness Band', 'electronics', 249900, 25],
  ['USB-C Fast Charger 65W', 'electronics', 129900, 80],
  ['Bluetooth Speaker Mini', 'electronics', 199900, 0],
  ['Mechanical Keyboard TKL', 'electronics', 549900, 12],
  ['Noise Cancelling Headphones', 'electronics', 1299900, 8],
  ['Cotton Kurta - Indigo', 'fashion', 89900, 60],
  ['Running Shoes Aero', 'fashion', 399900, 30],
  ['Denim Jacket Classic', 'fashion', 279900, 18],
  ['Leather Wallet Slim', 'fashion', 99900, 55],
  ['Silk Saree - Maroon', 'fashion', 749900, 6],
  ['Canvas Backpack 25L', 'fashion', 159900, 22],
  ['Cast Iron Skillet 10"', 'home-kitchen', 189900, 35],
  ['Ceramic Dinner Set (18 pc)', 'home-kitchen', 459900, 10],
  ['Cold Brew Coffee Maker', 'home-kitchen', 229900, 14],
  ['Bamboo Cutting Board', 'home-kitchen', 59900, 70],
  ['Air Fryer 4L', 'home-kitchen', 699900, 9],
  ['Steel Water Bottle 1L', 'home-kitchen', 49900, 120],
  ['The Pragmatic Programmer', 'books', 69900, 40],
  ['Designing Data-Intensive Applications', 'books', 119900, 20],
  ['Atomic Habits', 'books', 49900, 90],
  ['Clean Architecture', 'books', 79900, 15],
  ['Indian Cookery Classics', 'books', 89900, 12],
  ['Startup Playbook', 'books', 59900, 30],
];

async function main() {
  await dataSource.initialize();
  const m = dataSource.manager;
  await m.query(
    'TRUNCATE order_items, orders, payments, cart_items, carts, coupons, products, categories, vendors, refresh_tokens, password_reset_tokens, addresses, users RESTART IDENTITY CASCADE',
  );

  const passwordHash = await bcrypt.hash('NexCart123', 10);
  const [admin, shopper, v1, v2] = await m.save(User, [
    m.create(User, {
      email: 'admin@nexcart.dev',
      fullName: 'Asha Admin',
      role: 'admin',
      passwordHash,
    }),
    m.create(User, {
      email: 'shopper@nexcart.dev',
      fullName: 'Sam Shopper',
      role: 'customer',
      passwordHash,
    }),
    m.create(User, {
      email: 'vendor1@nexcart.dev',
      fullName: 'Kavya Crafts',
      role: 'vendor',
      passwordHash,
    }),
    m.create(User, {
      email: 'vendor2@nexcart.dev',
      fullName: 'Nikhil Gadgets',
      role: 'vendor',
      passwordHash,
    }),
  ]);
  void admin;

  const vendors = await m.save(Vendor, [
    m.create(Vendor, {
      ownerUserId: v1.id,
      displayName: 'Kavya Crafts & Co',
      slug: 'kavya-crafts',
      kycStatus: 'approved',
    }),
    m.create(Vendor, {
      ownerUserId: v2.id,
      displayName: 'Nikhil Gadgets',
      slug: 'nikhil-gadgets',
      kycStatus: 'approved',
      commissionBps: 800,
    }),
  ]);

  const categories = await m.save(
    Category,
    CATEGORIES.map(([name, slug]) => m.create(Category, { name, slug, parentId: null })),
  );
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const products = await m.save(
    Product,
    PRODUCTS.map(([name, cat, priceMinor, stock], i) =>
      m.create(Product, {
        name,
        slug: name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
        description: `${name} — sold on NexCart. Free returns within 7 days.`,
        categoryId: catBySlug.get(cat)!.id,
        vendorId: cat === 'electronics' ? vendors[1].id : vendors[i % 2].id,
        priceMinor,
        stock,
        images: [1, 2, 3].map((n) => `https://picsum.photos/seed/nexcart-${i}-${n}/800/800`),
        ratingAvg: (3.5 + ((i * 7) % 15) / 10).toFixed(2),
        ratingCount: 5 + ((i * 13) % 200),
      }),
    ),
  );

  await m.save(Coupon, [
    m.create(Coupon, {
      code: 'WELCOME10',
      type: 'percent',
      value: 1000,
      maxDiscountMinor: 20000,
      minSubtotalMinor: 49900,
    }),
    m.create(Coupon, {
      code: 'FLAT200',
      type: 'fixed',
      value: 20000,
      minSubtotalMinor: 149900,
      usageLimit: 500,
    }),
  ]);

  // 47 historical orders so admin pagination has 3 pages at 20/page.
  const statuses = ['paid', 'packed', 'shipped', 'delivered', 'delivered', 'cancelled'] as const;
  for (let n = 0; n < 47; n++) {
    const p = products[(n * 5) % products.length];
    const qty = 1 + (n % 3);
    const [{ nextval }] = await m.query(`SELECT nextval('order_number_seq') AS nextval`);
    const order = m.create(Order, {
      number: `NXC-${nextval}`,
      userId: shopper.id,
      customerEmail: n % 4 === 0 ? `guest${n}@example.com` : shopper.email,
      status: statuses[n % statuses.length],
      subtotalMinor: p.priceMinor * qty,
      discountMinor: 0,
      shippingMinor: 0,
      totalMinor: p.priceMinor * qty,
      currency: 'INR',
      couponCode: null,
      shippingAddress: {
        recipientName: 'Sam Shopper',
        line1: '12 MG Road',
        city: 'Bengaluru',
        state: 'KA',
        postalCode: '560001',
        country: 'IN',
        phone: '+919800000000',
      },
      paymentId: null,
      items: [
        m.create(OrderItem, {
          productId: p.id,
          vendorId: p.vendorId,
          productName: p.name,
          unitPriceMinor: p.priceMinor,
          quantity: qty,
          lineTotalMinor: p.priceMinor * qty,
        }),
      ],
    });
    const saved = await m.save(Order, order);
    // Spread creation dates over the last 47 days, newest = NXC-100047.
    await m.update(
      Order,
      { id: saved.id },
      { createdAt: new Date(Date.now() - (47 - n) * 86_400_000) },
    );
  }

  console.log(`Seeded ${products.length} products, ${vendors.length} vendors, 47 orders.`);
  await dataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
