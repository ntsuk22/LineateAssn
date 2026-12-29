import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { orderWith, renderApp } from '../test-utils';
import { loadOrderIds, rememberOrder } from './orderHistory';

const paidOrder = orderWith('PAID');

/** Knows one order. Every other ID gets the "not found" answer. */
function mockOneOrder(): void {
  vi.stubGlobal('fetch', (request: Request) =>
    Promise.resolve(
      request.url.endsWith(paidOrder.id)
        ? Response.json(paidOrder)
        : Response.json({ code: 'ORDER_NOT_FOUND' }, { status: 404 }),
    ),
  );
}

describe('my orders page', () => {
  it('lists an order and opens it', async () => {
    mockOneOrder();
    rememberOrder(paidOrder.id);
    renderApp('/orders');

    const link = await screen.findByRole('link', { name: /2 × Mug/ });
    expect(link.textContent).toContain('Paid');
    expect(link.textContent).toContain('$21.23');
    await userEvent.click(link);

    expect(await screen.findByRole('heading', { name: 'Your order' })).toBeTruthy();
  });

  it('still lists the other orders when one no longer exists', async () => {
    mockOneOrder();
    rememberOrder(paidOrder.id);
    rememberOrder('deleted-order');
    renderApp('/orders');

    expect(await screen.findByText('This order no longer exists.')).toBeTruthy();
    expect(await screen.findByRole('link', { name: /2 × Mug/ })).toBeTruthy();
  });

  it('explains an empty list', () => {
    renderApp('/orders');

    expect(screen.getByText('You have no orders yet')).toBeTruthy();
  });
});

describe('order history', () => {
  it('keeps the 20 newest orders without repeating any', () => {
    for (let number = 1; number <= 21; number += 1) {
      rememberOrder(`order-${number}`);
    }
    rememberOrder('order-5');

    const ids = loadOrderIds();
    expect(ids).toHaveLength(20);
    expect(ids.slice(0, 2)).toEqual(['order-5', 'order-21']);
    expect(ids).not.toContain('order-1');
  });

  it.each(['not json', '{}', 'null'])('is empty when the saved data is %s', (saved) => {
    localStorage.setItem('mini-shop-orders', saved);

    expect(loadOrderIds()).toEqual([]);
  });
});
