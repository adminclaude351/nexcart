import 'reflect-metadata';
import { DataSource } from 'typeorm';

/** Used by the TypeORM CLI (pnpm migration:run). The Nest app builds its own connection. */
export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL ?? 'postgres://nexcart:nexcart@localhost:5432/nexcart',
  entities: [__dirname + '/../modules/**/*.entity.{ts,js}'],
  migrations: [__dirname + '/migrations/*.{ts,js}'],
});
