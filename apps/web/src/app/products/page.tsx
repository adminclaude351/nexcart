import Link from 'next/link';
import type { Page, ProductSummary } from '@nexcart/shared';
import { ProductCard } from '@/components/ProductCard';
import { serverGet } from '@/lib/api';
import { toQuery } from '@/lib/query';

export const dynamic = 'force-dynamic';

interface Category {
  id: string;
  name: string;
  slug: string;
}

type SearchParams = Promise<Record<string, string | undefined>>;

const SORTS = [
  ['newest', 'Newest'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Top rated'],
] as const;

export default async function ProductListPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Number(sp.page ?? 1);
  const filters = {
    q: sp.q,
    category: sp.category,
    sort: sp.sort,
    minPrice: sp.minPrice,
    maxPrice: sp.maxPrice,
  };
  const [result, categories] = await Promise.all([
    serverGet<Page<ProductSummary>>(`/products${toQuery({ ...filters, page, limit: 12 })}`),
    serverGet<Category[]>('/categories'),
  ]);

  return (
    <div className="layout-2">
      {/* Filters live in the URL so browser back/forward keeps them (NEX-256). */}
      <form className="card" method="get">
        <label htmlFor="q">Search</label>
        <input
          id="q"
          name="q"
          className="input"
          defaultValue={sp.q}
          placeholder="Search products"
        />
        <label htmlFor="category">Category</label>
        <select id="category" name="category" defaultValue={sp.category ?? ''}>
          <option value="">All</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <label htmlFor="minPrice">Min price (paise)</label>
        <input
          id="minPrice"
          name="minPrice"
          className="input"
          inputMode="numeric"
          defaultValue={sp.minPrice}
        />
        <label htmlFor="maxPrice">Max price (paise)</label>
        <input
          id="maxPrice"
          name="maxPrice"
          className="input"
          inputMode="numeric"
          defaultValue={sp.maxPrice}
        />
        <label htmlFor="sort">Sort</label>
        <select id="sort" name="sort" defaultValue={sp.sort ?? 'newest'}>
          {SORTS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button className="btn" style={{ marginTop: 16, width: '100%' }}>
          Apply
        </button>
      </form>

      <section>
        <div className="row">
          <h1>Products</h1>
          <span className="muted">{result.total} results</span>
        </div>
        <div className="grid">
          {result.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <div className="pagination">
          {page > 1 && (
            <Link
              className="btn secondary"
              href={`/products${toQuery({ ...filters, page: page - 1 })}`}
            >
              ‹ Prev
            </Link>
          )}
          <span className="muted">
            Page {result.page} of {result.totalPages}
          </span>
          {page < result.totalPages && (
            <Link
              className="btn secondary"
              href={`/products${toQuery({ ...filters, page: page + 1 })}`}
            >
              Next ›
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
