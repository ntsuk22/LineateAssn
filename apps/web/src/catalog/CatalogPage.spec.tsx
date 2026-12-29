import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { loadCart } from '../cart/cartStorage';
import { lamp, mockApi, mug, renderApp } from '../test-utils';

describe('catalog page', () => {
  it('adds a product to the cart, up to its stock', async () => {
    mockApi([mug]);
    renderApp('/');
    const addButton = await screen.findByRole<HTMLButtonElement>('button', {
      name: 'Add Mug to cart',
    });
    expect(screen.getByText('$10.00')).toBeTruthy();

    await userEvent.tripleClick(addButton);

    expect(screen.getByRole('link', { name: 'Cart (3)' })).toBeTruthy();
    expect(addButton.disabled).toBe(true);
    expect(loadCart()).toEqual({ items: [{ productId: 1, quantity: 3 }] });
  });

  it('does not allow adding a product that is out of stock', async () => {
    mockApi([lamp]);
    renderApp('/');

    expect(await screen.findByText('Out of stock')).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button').disabled).toBe(true);
  });

  it('shows an error and loads the products after "Try again"', async () => {
    mockApi([mug]).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Mug')).toBeTruthy();
  });
});
