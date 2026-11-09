export default () => ({
  port: Number(process.env.PORT ?? 4000),
  database: {
    url: process.env.DATABASE_URL ?? 'postgres://nexcart:nexcart@localhost:5432/nexcart',
    runMigrations: process.env.DB_RUN_MIGRATIONS === 'true',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret',
    accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
    refreshTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS ?? 30),
  },
  payments: {
    webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? 'whsec_dev_only',
  },
  marketplace: {
    commissionBps: Number(process.env.PLATFORM_COMMISSION_BPS ?? 1000),
  },
});
