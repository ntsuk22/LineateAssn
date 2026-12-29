import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from './App';
import type { CreateOrderRequest, Order, OrderStatus, Product, Quote } from './api/shopApi';
import type { CartItem } from './cart/cartSlice';
import { saveCart } from './cart/cartStorage';
import { createStore } from './store';

export const mug: Product = {
  id: 1,
  name: 'Mug',
  description: 'A mug',
  imageUrl: '/mug.svg',
  priceCents: 1000,
  stock: 3,
};
export const lamp: Product = { ...mug, id: 2, name: 'Lamp', priceCents: 6000, stock: 0 };

export function orderWith(status: OrderStatus): Order {
  return {
    id: 'b4c7f9de-3b0b-4a55-9d3c-2f6f4a4d9a10',
    status,
    customerName: 'Test Customer',
    customerEmail: 'customer@example.com',
    shippingAddress: '1 Test Street',
    items: [{ productId: 1, name: 'Mug', unitPriceCents: 1000, quantity: 2, lineTotalCents: 2000 }],
    subtotalCents: 2000,
    shippingCents: 123,
    totalCents: 2123,
    createdAt: '2026-12-29T10:00:00.000Z',
  };
}

/** Opens the whole app at an address, with a cart that was saved earlier. */
export function renderApp(path: string, savedCart: CartItem[] = []) {
  saveCart({ items: savedCart });
  return render(
    <Provider store={createStore()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );
}

type OrderAnswer = (request: CreateOrderRequest) => Response;

/**
 * A small replacement for the real API. Returns the mock, so a test can change its answers.
 * Each POST /orders takes the next function from "orderAnswers".
 */
export function mockApi(products: Product[], orderAnswers: OrderAnswer[] = []) {
  const fetchMock = vi.fn(async (request: Request): Promise<Response> => {
    if (request.url.endsWith('/api/products')) {
      return Response.json(products);
    }
    if (request.url.includes('/api/orders/')) {
      return Response.json(orderWith('PENDING'));
    }
    if (request.url.endsWith('/api/orders')) {
      const answer = orderAnswers.shift();
      if (!answer) {
        throw new Error('Unexpected order request');
      }
      return answer((await request.json()) as CreateOrderRequest);
    }
    const { items } = (await request.json()) as { items: CartItem[] };
    return quoteResponse(items, products);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function quoteResponse(items: CartItem[], products: Product[]): Response {
  const productIds = items
    .map((item) => item.productId)
    .filter((id) => !products.some((product) => product.id === id));
  if (productIds.length > 0) {
    return Response.json({ code: 'PRODUCT_NOT_FOUND', details: { productIds } }, { status: 404 });
  }

  const lines = items.flatMap(({ productId, quantity }) =>
    products
      .filter((product) => product.id === productId)
      .map(({ name, imageUrl, priceCents, stock }) => ({
        productId,
        name,
        imageUrl,
        unitPriceCents: priceCents,
        quantity,
        lineTotalCents: priceCents * quantity,
        availableStock: stock,
      })),
  );
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  // A made-up shipping price: it proves that the page shows the server's numbers.
  const quote: Quote = {
    lines,
    subtotalCents,
    shippingCents: 123,
    totalCents: subtotalCents + 123,
  };
  return Response.json(quote);
}
