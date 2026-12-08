'use client';

import { formatMoney } from '@nexcart/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, getTokens, setCartToken } from '@/lib/api';
import { useCart } from '@/lib/useCart';

const FIELDS = [
  ['recipientName', 'Full name'],
  ['line1', 'Address line 1'],
  ['line2', 'Address line 2 (optional)'],
  ['city', 'City'],
  ['state', 'State'],
  ['postalCode', 'PIN code'],
  ['phone', 'Phone'],
] as const;

type Address = Record<(typeof FIELDS)[number][0], string>;

export default function CheckoutPage() {
  const router = useRouter();
  const { cart } = useCart();
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState<Address>({
    recipientName: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isGuest = typeof window !== 'undefined' && !getTokens();

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { line2, ...rest } = address;
      const res = await api<{ intentId: string; amountMinor: number }>('/checkout', {
        method: 'POST',
        body: JSON.stringify({
          email: isGuest ? email : undefined,
          shippingAddress: { ...rest, ...(line2 ? { line2 } : {}), country: 'IN' },
        }),
      });
      // TODO(NEX-116): mount the Razorpay checkout widget with res.clientSecret. Dev uses the simulator.
      await api('/payments/dev/simulate-capture', {
        method: 'POST',
        body: JSON.stringify({ intentId: res.intentId, amountMinor: res.amountMinor }),
      });
      setCartToken(null);
      router.push(`/checkout/success?amount=${res.amountMinor}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="layout-checkout" onSubmit={placeOrder}>
      <section className="card">
        <h1>Shipping details</h1>
        {isGuest && (
          <>
            <label htmlFor="email">Email for order updates</label>
            <input
              id="email"
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </>
        )}
        {FIELDS.map(([key, label]) => (
          <div key={key}>
            <label htmlFor={key}>{label}</label>
            <input
              id={key}
              className="input"
              required={key !== 'line2'}
              value={address[key]}
              onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
            />
          </div>
        ))}
      </section>
      <aside className="card stack">
        <h2>Order summary</h2>
        {cart && (
          <>
            {cart.lines.map((l) => (
              <div className="row" key={l.id}>
                <span>
                  {l.name} × {l.quantity}
                </span>
                <span>{formatMoney(l.unitPriceMinor * l.quantity)}</span>
              </div>
            ))}
            <div className="row price">
              <span>Total (before shipping)</span>
              <span>{formatMoney(cart.totalMinor)}</span>
            </div>
          </>
        )}
        {error && <div className="error">{error}</div>}
        <button className="btn" disabled={busy || !cart?.lines.length}>
          {busy ? 'Placing order…' : 'Pay & place order'}
        </button>
      </aside>
    </form>
  );
}
