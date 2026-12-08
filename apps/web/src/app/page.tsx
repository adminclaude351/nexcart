import Link from 'next/link';
import type { Page, ProductSummary } from '@nexcart/shared';
import { ProductCard } from '@/components/ProductCard';
import { serverGet } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const featured = await serverGet<Page<ProductSummary>>('/products?sort=rating&limit=8').catch(
    () => null,
  );

  return (
    <div className="stack">
      <section
        className="card"
        style={{ padding: 32, background: 'linear-gradient(120deg,#eef2ff,#fff)' }}
      >
        <h1 style={{ fontSize: '2rem' }}>Independent sellers. One cart.</h1>
        <p className="muted">
          Shop electronics, fashion, home and books from verified NexCart vendors.
        </p>
        <Link className="btn" href="/products">
          Start shopping
        </Link>
      </section>
      <h2>Top rated</h2>
      {featured ? (
        <div className="grid">
          {featured.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <p className="error">Could not reach the API. Is it running on port 4000?</p>
      )}
    </div>
  );
}
