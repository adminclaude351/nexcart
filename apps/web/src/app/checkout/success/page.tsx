import Link from 'next/link';
import { formatMoney } from '@nexcart/shared';

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ amount?: string }>;
}) {
  const { amount } = await searchParams;
  return (
    <div className="card stack">
      <h1>Thank you! 🎉</h1>
      <p>
        Your payment{amount ? ` of ${formatMoney(Number(amount))}` : ''} was received and your order
        is confirmed.
      </p>
      <Link className="btn" href="/account/orders">
        View my orders
      </Link>
    </div>
  );
}
