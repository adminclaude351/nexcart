/** Flat-rate shipping per vendor in a cart (NEX-87). Free above ₹999 per vendor. */
export const SHIPPING_PER_VENDOR_MINOR = 4900;
export const FREE_SHIPPING_THRESHOLD_MINOR = 99900;

export function shippingFor(
  lines: { vendorId: string; unitPriceMinor: number; quantity: number }[],
): number {
  const perVendor = new Map<string, number>();
  for (const l of lines) {
    perVendor.set(l.vendorId, (perVendor.get(l.vendorId) ?? 0) + l.unitPriceMinor * l.quantity);
  }
  let total = 0;
  for (const subtotal of perVendor.values()) {
    if (subtotal < FREE_SHIPPING_THRESHOLD_MINOR) total += SHIPPING_PER_VENDOR_MINOR;
  }
  return total;
}
