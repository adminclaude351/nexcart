'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, setCartToken } from '@/lib/api';

export function AddToCart({ productId, stock }: { productId: string; stock: number }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      const cart = await api<{ guestToken: string | null }>('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: qty }),
      });
      if (cart.guestToken) setCartToken(cart.guestToken);
      router.push('/cart');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (stock === 0) return <p className="error">Out of stock</p>;

  return (
    <div className="row" style={{ justifyContent: 'flex-start' }}>
      <select
        value={qty}
        onChange={(e) => setQty(Number(e.target.value))}
        style={{ width: 90 }}
        aria-label="Quantity"
      >
        {Array.from({ length: Math.min(stock, 10) }, (_, i) => i + 1).map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <button className="btn" onClick={add} disabled={busy}>
        {busy ? 'Adding…' : 'Add to cart'}
      </button>
      {error && <span className="error">{error}</span>}
    </div>
  );
}
