import { notFound } from 'next/navigation';
import { formatMoney, type ProductDetail } from '@nexcart/shared';
import { ApiError, serverGet } from '@/lib/api';
import { AddToCart } from './AddToCart';
import { Gallery } from './Gallery';

export const dynamic = 'force-dynamic';

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await serverGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`).catch(
    (e) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    },
  );

  return (
    <div className="layout-checkout" style={{ gridTemplateColumns: '1fr 1fr' }}>
      <Gallery images={product.images} alt={product.name} />
      <div className="stack">
        <h1>{product.name}</h1>
        <div className="muted">Sold by {product.vendorName}</div>
        <div className="price" style={{ fontSize: '1.5rem' }}>
          {formatMoney(product.priceMinor, product.currency)}
        </div>
        {product.rating !== null && <div>★ {product.rating.toFixed(1)}</div>}
        <p>{product.description}</p>
        <AddToCart productId={product.id} stock={product.stock} />
      </div>
    </div>
  );
}
