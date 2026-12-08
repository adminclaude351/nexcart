import Link from 'next/link';
import { formatMoney, type ProductSummary } from '@nexcart/shared';

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link href={`/products/${product.slug}`} className="card product-card">
      <img src={product.imageUrl ?? '/placeholder.svg'} alt={product.name} loading="lazy" />
      <h3>{product.name}</h3>
      <div className="muted">{product.vendorName}</div>
      <div className="row" style={{ marginTop: 6 }}>
        <span className="price">{formatMoney(product.priceMinor, product.currency)}</span>
        {product.rating !== null && <span className="muted">★ {product.rating.toFixed(1)}</span>}
      </div>
      {!product.inStock && <div className="error">Out of stock</div>}
    </Link>
  );
}
