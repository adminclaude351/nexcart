'use client';

import { formatMoney, type OrderView } from '@nexcart/shared';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<OrderView[]>('/orders')
      .then(setOrders)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!orders) return <p className="muted">Loading…</p>;

  return (
    <div>
      <h1>My orders</h1>
      {orders.length === 0 ? (
        <p className="muted">No orders yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Date</th>
              <th>Items</th>
              <th>Status</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.number}</td>
                <td>{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                <td>{o.itemCount}</td>
                <td>
                  <span className="badge">{o.status.replace('_', ' ')}</span>
                </td>
                <td>{formatMoney(o.totalMinor, o.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
