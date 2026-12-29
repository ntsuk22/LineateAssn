import { describe, expect, it } from 'vitest';
import { loadCart, saveCart } from './cartStorage';

describe('cart storage', () => {
  it('loads the saved cart', () => {
    const cart = { items: [{ productId: 1, quantity: 2 }] };
    saveCart(cart);

    expect(loadCart()).toEqual(cart);
  });

  it.each([
    'not json',
    '{}',
    'null',
    '[null]',
    '[{"productId":1,"quantity":-5}]',
    '[{"productId":-1,"quantity":1}]',
    '[{"productId":1,"quantity":1},{"productId":1,"quantity":2}]',
  ])('starts with an empty cart when the saved data is %s', (saved) => {
    localStorage.setItem('mini-shop-cart', saved);

    expect(loadCart()).toEqual({ items: [] });
  });
});
