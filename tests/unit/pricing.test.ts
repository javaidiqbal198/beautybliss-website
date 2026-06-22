import { describe, it, expect } from 'vitest';
import { cartService } from '../../src/modules/cart/cart.service';
import { SHIPPING, TAX_RATE } from '../../src/config/constants';

/** Pure pricing-engine tests (no discount code → no DB access). */
describe('cartService.computeTotals — pricing engine', () => {
  const item = (price: number, quantity: number) => ({ quantity, product: { price } });

  it('returns zeroes for an empty cart', async () => {
    const t = await cartService.computeTotals([]);
    expect(t.subtotal).toBe(0);
    expect(t.shippingAmount).toBe(0);
    expect(t.total).toBe(0);
  });

  it('charges standard shipping below the free threshold', async () => {
    const t = await cartService.computeTotals([item(2000, 1)]); // £20
    expect(t.subtotal).toBe(2000);
    expect(t.shippingAmount).toBe(SHIPPING.STANDARD_RATE);
    expect(t.taxAmount).toBe(Math.round(2000 * TAX_RATE));
    expect(t.total).toBe(2000 + SHIPPING.STANDARD_RATE + Math.round(2000 * TAX_RATE));
  });

  it('gives free shipping at or above the threshold', async () => {
    const t = await cartService.computeTotals([item(SHIPPING.FREE_THRESHOLD, 1)]);
    expect(t.shippingAmount).toBe(0);
  });

  it('multiplies by quantity', async () => {
    const t = await cartService.computeTotals([item(1000, 3)]);
    expect(t.subtotal).toBe(3000);
  });

  it('applies 20% VAT on the discounted subtotal', async () => {
    const t = await cartService.computeTotals([item(10000, 1)]); // £100
    expect(t.taxAmount).toBe(2000);
  });

  it('counts items correctly', () => {
    expect(cartService.itemCount([{ quantity: 2 }, { quantity: 3 }])).toBe(5);
  });
});
