import { describe, expect, it } from 'vitest';
import { cartReducer, itemAdded, itemsRemoved, quantityChanged } from './cartSlice';

const cart = (quantity: number) => ({ items: [{ productId: 1, quantity }] });

describe('cart', () => {
  it('adds a new product and then increases its quantity', () => {
    const once = cartReducer({ items: [] }, itemAdded(1));
    const twice = cartReducer(once, itemAdded(1));

    expect(once).toEqual(cart(1));
    expect(twice).toEqual(cart(2));
  });

  it('does not add more than 99 of one product', () => {
    expect(cartReducer(cart(99), itemAdded(1))).toEqual(cart(99));
  });

  it('changes the quantity', () => {
    expect(cartReducer(cart(1), quantityChanged({ productId: 1, quantity: 7 }))).toEqual(cart(7));
  });

  it.each([0, -1, 1.5, 100, NaN])('ignores the invalid quantity %s', (quantity) => {
    expect(cartReducer(cart(2), quantityChanged({ productId: 1, quantity }))).toEqual(cart(2));
  });

  it('removes only the given products', () => {
    const state = {
      items: [
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1 },
      ],
    };

    expect(cartReducer(state, itemsRemoved([2]))).toEqual(cart(1));
  });
});
