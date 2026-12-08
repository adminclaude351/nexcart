'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { currentRole, getTokens, setTokens } from '@/lib/api';

export function Header() {
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setSignedIn(!!getTokens());
      setRole(currentRole());
    };
    sync();
    window.addEventListener('nexcart:auth', sync);
    return () => window.removeEventListener('nexcart:auth', sync);
  }, []);

  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="logo">
          NexCart
        </Link>
        <Link href="/products">Shop</Link>
        <nav className="nav">
          {role === 'admin' && <Link href="/admin/orders">Admin</Link>}
          {signedIn && <Link href="/account/orders">My orders</Link>}
          <Link href="/cart">Cart</Link>
          {signedIn ? (
            <button className="btn secondary" onClick={() => setTokens(null)}>
              Sign out
            </button>
          ) : (
            <Link href="/login" className="btn">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
