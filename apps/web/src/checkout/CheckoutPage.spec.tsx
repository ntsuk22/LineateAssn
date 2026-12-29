import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CreateOrderRequest } from '../api/shopApi';
import { loadCart } from '../cart/cartStorage';
import { loadOrderIds } from '../order/orderHistory';
import { mockApi, mug, orderWith, renderApp } from '../test-utils';

const savedCart = [{ productId: 1, quantity: 2 }];

function errorAnswer(status: number, code: string, details: unknown) {
  return () => Response.json({ code, message: '', details }, { status });
}

function successAnswer() {
  return Response.json(orderWith('PENDING'), { status: 201 });
}

async function fillForm(name = 'Test Customer'): Promise<void> {
  await userEvent.type(await screen.findByLabelText('Full name'), name);
  await userEvent.type(screen.getByLabelText('Email'), 'customer@example.com');
  await userEvent.type(screen.getByLabelText('Shipping address'), '1 Test Street');
}

function placeOrder(): Promise<void> {
  return userEvent.click(screen.getByRole('button', { name: 'Place order' }));
}

describe('checkout page', () => {
  it('goes from the cart to the saved order and empties the cart', async () => {
    const answer = vi.fn<(request: CreateOrderRequest) => Response>(successAnswer);
    mockApi([mug], [answer]);
    renderApp('/cart', savedCart);

    await userEvent.click(await screen.findByRole('link', { name: 'Checkout' }));
    await fillForm();
    await placeOrder();

    expect(await screen.findByText('Waiting for payment')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cart (0)' })).toBeTruthy();
    expect(loadCart()).toEqual({ items: [] });
    expect(loadOrderIds()).toEqual([orderWith('PENDING').id]);
    expect(answer).toHaveBeenCalledWith({
      idempotencyKey: expect.any(String) as string,
      items: savedCart,
      customerName: 'Test Customer',
      customerEmail: 'customer@example.com',
      shippingAddress: '1 Test Street',
      expectedTotalCents: 2123,
    });
  });

  it('does not send the form while a field is empty', async () => {
    mockApi([mug]);
    renderApp('/checkout', savedCart);
    await screen.findByLabelText('Full name');

    await placeOrder();

    expect(screen.getByLabelText<HTMLInputElement>('Full name').validity.valueMissing).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('names the product that is sold out and keeps the cart', async () => {
    const products = [{ productId: 1, name: 'Mug', availableStock: 0 }];
    mockApi([mug], [errorAnswer(409, 'INSUFFICIENT_STOCK', { products })]);
    renderApp('/checkout', savedCart);

    await fillForm();
    await placeOrder();

    expect((await screen.findByRole('alert')).textContent).toContain('Mug: out of stock');
    expect(loadCart()).toEqual({ items: savedCart });
  });

  it('shows a changed total and uses it for the next attempt', async () => {
    const products = [{ ...mug }];
    const secondAnswer = vi.fn<(request: CreateOrderRequest) => Response>(successAnswer);
    mockApi(products, [
      () => {
        products[0] = { ...mug, priceCents: 1500 };
        return errorAnswer(409, 'TOTAL_CHANGED', { totalCents: 3123 })();
      },
      secondAnswer,
    ]);
    renderApp('/checkout', savedCart);

    await fillForm();
    await placeOrder();
    expect((await screen.findByRole('alert')).textContent).toContain('$31.23');
    expect(await screen.findByText('$31.23')).toBeTruthy();
    await placeOrder();

    expect(await screen.findByText('Waiting for payment')).toBeTruthy();
    expect(secondAnswer.mock.calls[0]?.[0].expectedTotalCents).toBe(3123);
  });

  it('marks a field that only the server refused', async () => {
    mockApi(
      [mug],
      [errorAnswer(400, 'VALIDATION_FAILED', [{ field: 'customerName', message: 'Too small' }])],
    );
    renderApp('/checkout', savedCart);

    await fillForm('   ');
    await placeOrder();

    expect(await screen.findByText('Please enter a valid value.')).toBeTruthy();
    expect(screen.getByLabelText('Full name').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('false');
  });

  it('keeps the key when retrying the same order, and changes it for different details', async () => {
    const keys: string[] = [];
    const loseConnection = ({ idempotencyKey }: CreateOrderRequest): Response => {
      keys.push(idempotencyKey);
      throw new TypeError('Failed to fetch');
    };
    mockApi([mug], [loseConnection, loseConnection, loseConnection]);
    renderApp('/checkout', savedCart);

    await fillForm();
    await placeOrder();
    expect((await screen.findByRole('alert')).textContent).toContain('Please try again');
    await placeOrder();
    await vi.waitFor(() => expect(keys).toHaveLength(2));
    await screen.findByRole('button', { name: 'Place order' });
    await userEvent.type(screen.getByLabelText('Full name'), ' Junior');
    await placeOrder();
    await vi.waitFor(() => expect(keys).toHaveLength(3));

    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});
