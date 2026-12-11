# NexCart

Multi-vendor e-commerce platform: web storefront, admin & vendor dashboards, mobile apps, payments and analytics.
Work is tracked in Jira project **NEX** (NexCart Scrum Board).

| App                    | Path                                 | Stack                             |
| ---------------------- | ------------------------------------ | --------------------------------- |
| REST API               | [`apps/api`](apps/api)               | NestJS 11, TypeORM, PostgreSQL 16 |
| Web storefront + admin | [`apps/web`](apps/web)               | Next.js 15 (App Router), React 19 |
| Mobile app             | [`apps/mobile`](apps/mobile)         | React Native 0.79, Expo SDK 53    |
| Shared types & utils   | [`packages/shared`](packages/shared) | TypeScript                        |

## Quick start

Requirements: Node 22, pnpm 10, Docker.

```bash
pnpm install
docker compose up -d postgres redis
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

pnpm --filter @nexcart/shared build
pnpm --filter @nexcart/api migration:run
pnpm --filter @nexcart/api seed        # demo catalog, vendors, 47 orders

pnpm dev:api      # http://localhost:4000  (health: /health, API: /api/v1)
pnpm dev:web      # http://localhost:3000
pnpm dev:mobile   # Expo; press "a" for Android emulator
```

Demo logins (password `NexCart123`): `admin@nexcart.dev`, `shopper@nexcart.dev`, `vendor1@nexcart.dev`, `vendor2@nexcart.dev`.
Coupons: `WELCOME10` (10% up to ₹200), `FLAT200` (₹200 off over ₹1,499).

## Testing

```bash
pnpm test                                  # unit tests, all packages
pnpm --filter @nexcart/api test:e2e        # API e2e against PostgreSQL (needs migrate + seed)
pnpm lint && pnpm typecheck
```

## API overview

| Area                | Endpoints                                                                                        | Jira epic    |
| ------------------- | ------------------------------------------------------------------------------------------------ | ------------ |
| Auth                | `POST /auth/register · login · refresh · logout · forgot-password · reset-password`              | NEX-1        |
| Profile             | `GET/PATCH /me`, `GET/POST/DELETE /me/addresses`                                                 | NEX-1        |
| Catalog             | `GET /categories`, `GET /products?q&category&minPrice&maxPrice&sort&page`, `GET /products/:slug` | NEX-2        |
| Cart                | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `POST/DELETE /cart/coupon`             | NEX-3        |
| Checkout & payments | `POST /checkout`, `POST /payments/webhook`                                                       | NEX-3, NEX-4 |
| Orders              | `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status` (admin)                             | NEX-4        |
| Vendors             | `POST /vendors/onboard`, `GET /vendors/me`, `PATCH /vendors/:id/kyc` (admin)                     | NEX-5        |
| Admin               | `GET /admin/orders`, `GET /admin/orders/summary`                                                 | NEX-5        |

All amounts are **integer minor units** (paise). Guest carts use the `x-cart-token` header.

## Payments in development

`POST /checkout` creates a payment intent with the fake gateway. The web checkout then calls
`POST /payments/dev/simulate-capture`, which signs a `payment.captured` event and runs it through the real
webhook handler. This endpoint is disabled when `NODE_ENV=production`.

## Workflow

See [CONTRIBUTING.md](CONTRIBUTING.md): branch per Jira issue, PR title starts with the key, CI must be green, one approval.
