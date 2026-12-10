import type { AuthTokens } from '@nexcart/shared';
import * as SecureStore from 'expo-secure-store';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:4000/api/v1';
const TOKENS_KEY = 'nexcart.tokens';
const CART_KEY = 'nexcart.cartToken';

export async function getTokens(): Promise<AuthTokens | null> {
  const raw = await SecureStore.getItemAsync(TOKENS_KEY);
  return raw ? (JSON.parse(raw) as AuthTokens) : null;
}

export async function setTokens(tokens: AuthTokens | null): Promise<void> {
  if (tokens) await SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));
  else await SecureStore.deleteItemAsync(TOKENS_KEY);
}

export async function setCartToken(token: string | null): Promise<void> {
  if (token) await SecureStore.setItemAsync(CART_KEY, token);
  else await SecureStore.deleteItemAsync(CART_KEY);
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const tokens = await getTokens();
  const cartToken = await SecureStore.getItemAsync(CART_KEY);
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (tokens) headers.authorization = `Bearer ${tokens.accessToken}`;
  if (cartToken) headers['x-cart-token'] = cartToken;

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as object) },
  });

  if (res.status === 401 && tokens && retry) {
    const r = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (r.ok) {
      await setTokens(await r.json());
      return api<T>(path, init, false);
    }
    await setTokens(null);
  }

  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      Array.isArray(body.message) ? body.message.join(', ') : (body.message ?? 'Request failed'),
    );
  }
  return body as T;
}
