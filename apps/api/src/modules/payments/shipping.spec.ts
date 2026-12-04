import { shippingFor, SHIPPING_PER_VENDOR_MINOR } from './shipping';

describe('shippingFor', () => {
  it('charges flat shipping per vendor below the threshold', () => {
    expect(
      shippingFor([
        { vendorId: 'a', unitPriceMinor: 10000, quantity: 1 },
        { vendorId: 'b', unitPriceMinor: 10000, quantity: 1 },
      ]),
    ).toBe(2 * SHIPPING_PER_VENDOR_MINOR);
  });

  it('is free for a vendor subtotal at or above ₹999', () => {
    expect(shippingFor([{ vendorId: 'a', unitPriceMinor: 99900, quantity: 1 }])).toBe(0);
  });
});
