import { describe, expect, it } from 'vitest';
import type { Product } from '../generated/prisma/client.js';
import { calculateQuote } from './pricing.js';

function product(id: number, priceCents: number): Product {
  return { id, name: `Product ${id}`, description: '', imageUrl: '', priceCents, stock: 10 };
}

describe('calculateQuote', () => {
  it('adds up all lines and adds shipping', () => {
    const quote = calculateQuote(
      [
        { productId: 1, quantity: 3 },
        { productId: 2, quantity: 1 },
      ],
      [product(2, 250), product(1, 1099)],
    );

    expect(quote.lines.map((line) => line.lineTotalCents)).toEqual([3297, 250]);
    expect(quote).toMatchObject({ subtotalCents: 3547, shippingCents: 500, totalCents: 4047 });
  });

  it.each([
    { subtotal: '$49.99', priceCents: 4999, shippingCents: 500, totalCents: 5499 },
    { subtotal: '$50.00', priceCents: 5000, shippingCents: 0, totalCents: 5000 },
  ])('charges $shippingCents cents for shipping at $subtotal', ({ priceCents, ...expected }) => {
    const quote = calculateQuote([{ productId: 1, quantity: 1 }], [product(1, priceCents)]);

    expect(quote).toMatchObject({
      shippingCents: expected.shippingCents,
      totalCents: expected.totalCents,
    });
  });
});
