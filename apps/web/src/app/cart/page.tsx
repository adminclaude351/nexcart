'use client';

import Link from 'next/link';
import { formatMoney } from '@nexcart/shared';
import { useState } from 'react';
import { useCart } from '@/lib/useCart';

export default function CartPage() {
  const { cart, error, mutate } = useCart();
  const [code, setCode] = useState('');
  const [applying, setApplying] = useState(false);

  if (!cart) return <p className="muted">{error ?? 'Loading cart…'}</p>;
  if (!cart.lines.length) {
    return (
      <div className="card">
        <h1>Your cart is empty</h1>
        <Link className="btn" href="/products">
          Browse products
        </Link>
      </div>
    );
  }

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (applying) return;
    setApplying(true);
    try {
      await mutate('/cart/coupon', { method: 'POST', body: JSON.stringify({ code }) });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="layout-checkout">
      <section className="card">
        <h1>Cart</h1>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {cart.lines.map((l) => (
              <tr key={l.id}>
                <td>{l.name}</td>
                <td>{formatMoney(l.unitPriceMinor)}</td>
                <td>
                  <select
                    aria-label={`Quantity for ${l.name}`}
                    value={l.quantity}
                    onChange={(e) =>
                      mutate(`/cart/items/${l.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ quantity: Number(e.target.value) }),
                      })
                    }
                  >
                    {Array.from({ length: 11 }, (_, n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'Remove' : n}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{formatMoney(l.unitPriceMinor * l.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <aside className="card stack">
        <form onSubmit={applyCoupon} className="row">
          <input
            className="input"
            placeholder="Coupon code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            aria-label="Coupon code"
          />
          <button className="btn secondary" disabled={!code || applying}>
            {applying ? 'Applying…' : 'Apply'}
          </button>
        </form>
        {cart.couponCode && (
          <div className="row">
            <span className="badge">{cart.couponCode}</span>
            <button
              className="btn secondary"
              onClick={() => mutate('/cart/coupon', { method: 'DELETE' })}
            >
              Remove
            </button>
          </div>
        )}
        {error && <div className="error">{error}</div>}
        <div className="row">
          <span>Subtotal</span>
          <span>{formatMoney(cart.subtotalMinor)}</span>
        </div>
        {cart.discountMinor > 0 && (
          <div className="row success">
            <span>Discount</span>
            <span>−{formatMoney(cart.discountMinor)}</span>
          </div>
        )}
        <div className="row price">
          <span>Total</span>
          <span>{formatMoney(cart.totalMinor)}</span>
        </div>
        <p className="muted">Shipping is calculated at checkout.</p>
        <Link className="btn" href="/checkout">
          Checkout
        </Link>
      </aside>
    </div>
  );
}
