import type { AuthTokens } from '@nexcart/shared';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
const SERVER_API_URL = process.env.API_URL_INTERNAL ?? API_URL;

const TOKENS_KEY = 'nexcart.tokens';
const CART_TOKEN_KEY = 'nexcart.cartToken';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function getTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(TOKENS_KEY);
  return raw ? (JSON.parse(raw) as AuthTokens) : null;
}

export function setTokens(tokens: AuthTokens | null) {
  if (tokens) window.localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  else window.localStorage.removeItem(TOKENS_KEY);
  window.dispatchEvent(new Event('nexcart:auth'));
}

export function getCartToken(): string | null {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(CART_TOKEN_KEY);
}

export function setCartToken(token: string | null) {
  if (token) window.localStorage.setItem(CART_TOKEN_KEY, token);
  else window.localStorage.removeItem(CART_TOKEN_KEY);
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new ApiError(res.status, msg ?? res.statusText);
  }
  return body as T;
}

/** Browser-side request with auth, guest cart token and one transparent refresh retry. */
export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json');
  const tokens = getTokens();
  if (tokens) headers.set('authorization', `Bearer ${tokens.accessToken}`);
  const cartToken = getCartToken();
  if (cartToken) headers.set('x-cart-token', cartToken);

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 && tokens && retry) {
    const refreshed = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (refreshed.ok) {
      setTokens(await refreshed.json());
      return api<T>(path, init, false);
    }
    setTokens(null);
  }
  return parse<T>(res);
}

/** Server component fetch (no auth). */
export async function serverGet<T>(path: string): Promise<T> {
  const res = await fetch(`${SERVER_API_URL}${path}`, { cache: 'no-store' });
  return parse<T>(res);
}

/** Decodes the role from the access token for UI decisions only; the API enforces access. */
export function currentRole(): string | null {
  const t = getTokens();
  if (!t) return null;
  try {
    return JSON.parse(atob(t.accessToken.split('.')[1])).role ?? null;
  } catch {
    return null;
  }
}
