'use client';

import type { CartView } from '@nexcart/shared';
import { useCallback, useEffect, useState } from 'react';
import { api, setCartToken } from './api';

export type CartResponse = CartView & { guestToken: string | null };

export function useCart() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((c: CartResponse) => {
    if (c.guestToken) setCartToken(c.guestToken);
    setCart(c);
  }, []);

  useEffect(() => {
    api<CartResponse>('/cart')
      .then(apply)
      .catch((e: Error) => setError(e.message));
  }, [apply]);

  const mutate = useCallback(
    async (path: string, init: RequestInit) => {
      setError(null);
      try {
        apply(await api<CartResponse>(path, init));
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [apply],
  );

  return { cart, error, mutate };
}
