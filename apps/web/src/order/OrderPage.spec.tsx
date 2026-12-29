import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { OrderStatus } from '../api/shopApi';
import { orderWith, renderApp } from '../test-utils';

const orderPath = `/orders/${orderWith('PENDING').id}`;

/** An API with one order. "statusInDatabase" may differ from what the page has loaded. */
function mockOrder(status: OrderStatus) {
  const order = { statusInDatabase: status };
  vi.stubGlobal('fetch', (request: Request) => {
    if (request.method === 'POST') {
      if (order.statusInDatabase !== 'PENDING') {
        return Promise.resolve(Response.json({ code: 'INVALID_STATUS_CHANGE' }, { status: 409 }));
      }
      order.statusInDatabase = request.url.endsWith('/pay') ? 'PAID' : 'CANCELLED';
    }
    return Promise.resolve(Response.json(orderWith(order.statusInDatabase)));
  });
  return order;
}

describe('order page', () => {
  it('shows the items, amounts and address', async () => {
    mockOrder('PENDING');
    renderApp(orderPath);

    expect(await screen.findByText('Mug')).toBeTruthy();
    expect(screen.getByText('2 × $10.00')).toBeTruthy();
    expect(screen.getByText('$21.23')).toBeTruthy();
    expect(screen.getByText('1 Test Street')).toBeTruthy();
  });

  it.each([
    { button: 'Pay now', status: 'Paid' },
    { button: 'Cancel order', status: 'Cancelled' },
  ])('changes the status to $status after "$button"', async ({ button, status }) => {
    mockOrder('PENDING');
    renderApp(orderPath);

    await userEvent.click(await screen.findByRole('button', { name: button }));

    expect(await screen.findByText(status)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the real status when the order was changed in another window', async () => {
    const order = mockOrder('PENDING');
    renderApp(orderPath);
    const payButton = await screen.findByRole('button', { name: 'Pay now' });
    order.statusInDatabase = 'CANCELLED';

    await userEvent.click(payButton);

    expect(await screen.findByText('Cancelled')).toBeTruthy();
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('explains that an order does not exist', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(Response.json({ code: 'ORDER_NOT_FOUND' }, { status: 404 })),
    );
    renderApp(orderPath);

    expect(await screen.findByText('Order not found')).toBeTruthy();
  });
});
