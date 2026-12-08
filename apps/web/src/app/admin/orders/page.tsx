'use client';

import { formatMoney, type OrderStatus, type OrderView, type Page } from '@nexcart/shared';
import { useEffect, useState } from 'react';
import { Pagination } from '@/components/Pagination';
import { api } from '@/lib/api';
import { toQuery } from '@/lib/query';

const STATUSES: OrderStatus[] = [
  'pending_payment',
  'paid',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [q, setQ] = useState('');
  const [data, setData] = useState<Page<OrderView> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api<Page<OrderView>>(`/admin/orders${toQuery({ page, limit: 20, status, q })}`)
        .then(setData)
        .catch((e: Error) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [page, status, q]);

  if (error) return <p className="error">{error}</p>;

  const first = data && data.total ? (data.page - 1) * data.limit + 1 : 0;
  const last = data ? first + data.items.length - 1 : 0;

  return (
    <div>
      <div className="row">
        <h1>Orders</h1>
        {data && (
          <span className="muted">
            Showing {first}–{last} of {data.total}
          </span>
        )}
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <input
          className="input"
          placeholder="Search order # or email"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as OrderStatus | '');
            setPage(1);
          }}
          style={{ maxWidth: 200 }}
          aria-label="Status filter"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Date</th>
            <th>Items</th>
            <th>Status</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((o) => (
            <tr key={o.id}>
              <td>{o.number}</td>
              <td>{o.customerEmail}</td>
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
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
