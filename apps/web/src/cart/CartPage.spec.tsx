import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { lamp, mockApi, mug, renderApp } from '../test-utils';

const notebook = { ...mug, id: 3, name: 'Notebook', priceCents: 500, stock: 50 };

function summary() {
  return within(screen.getByRole('region', { name: 'Order summary' }));
}

describe('cart page', () => {
  it('shows the saved cart with the totals from the server', async () => {
    mockApi([mug, notebook]);
    renderApp('/cart', [
      { productId: 1, quantity: 2 },
      { productId: 3, quantity: 1 },
    ]);

    expect(await screen.findByText('Notebook')).toBeTruthy();
    expect(summary().getByText('$25.00')).toBeTruthy();
    expect(summary().getByText('$1.23')).toBeTruthy();
    expect(summary().getByText('$26.23')).toBeTruthy();
  });

  it('updates the total when the quantity changes', async () => {
    mockApi([notebook]);
    renderApp('/cart', [{ productId: 3, quantity: 1 }]);

    await userEvent.click(await screen.findByRole('button', { name: /Increase/ }));
    expect(await summary().findByText('$11.23')).toBeTruthy();

    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Quantity of Notebook' });
    await userEvent.clear(input);
    await userEvent.type(input, '12');
    expect(await summary().findByText('$61.23')).toBeTruthy();
  });

  it('returns to the last valid quantity when the field is left empty', async () => {
    mockApi([notebook]);
    renderApp('/cart', [{ productId: 3, quantity: 4 }]);
    const input = await screen.findByRole<HTMLInputElement>('textbox');

    await userEvent.clear(input);
    expect(input.value).toBe('');
    await userEvent.tab();

    expect(input.value).toBe('4');
  });

  it('removes a product and shows the empty cart after the last one', async () => {
    mockApi([mug]);
    renderApp('/cart', [{ productId: 1, quantity: 1 }]);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Mug' }));

    expect(screen.getByText('Your cart is empty')).toBeTruthy();
  });

  it('warns when the cart has more than the stock', async () => {
    mockApi([mug, lamp]);
    renderApp('/cart', [
      { productId: 1, quantity: 5 },
      { productId: 2, quantity: 1 },
    ]);

    expect(await screen.findByText('Only 3 available')).toBeTruthy();
    expect(screen.getByText('Out of stock')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Checkout' })).toBeNull();
  });

  it('offers to remove products that no longer exist', async () => {
    mockApi([mug]);
    renderApp('/cart', [
      { productId: 1, quantity: 1 },
      { productId: 99, quantity: 1 },
    ]);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove them from the cart' }));

    expect(await screen.findByText('Mug')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cart (1)' })).toBeTruthy();
  });

  it('keeps the items when the server cannot be reached', async () => {
    mockApi([mug]).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderApp('/cart', [{ productId: 1, quantity: 1 }]);

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Mug')).toBeTruthy();
  });
});
