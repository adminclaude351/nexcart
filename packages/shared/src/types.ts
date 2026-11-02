export type UserRole = 'customer' | 'vendor' | 'admin';

export type OrderStatus =
  'pending_payment' | 'paid' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  priceMinor: number;
  currency: 'INR' | 'USD';
  imageUrl: string | null;
  rating: number | null;
  vendorName: string;
  inStock: boolean;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  images: string[];
  categorySlug: string;
  stock: number;
}

export interface CartLine {
  id: string;
  productId: string;
  name: string;
  unitPriceMinor: number;
  quantity: number;
  vendorId: string;
}

export interface CartView {
  id: string;
  lines: CartLine[];
  couponCode: string | null;
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
}

export interface OrderView {
  id: string;
  number: string;
  status: OrderStatus;
  totalMinor: number;
  currency: 'INR' | 'USD';
  createdAt: string;
  customerEmail: string;
  itemCount: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
