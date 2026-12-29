import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import type { Product } from '../src/generated/prisma/client.js';
import type { OrderResponse } from '../src/orders/order.response.js';
import { createTestApp } from './create-test-app.js';

describe('orders', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mug: Product;
  let lamp: Product;

  beforeAll(async () => {
    app = await createTestApp();
    // A listening server is needed for requests that run at the same time.
    await app.listen(0);
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    const base = { description: 'For tests', imageUrl: '/test.svg' };
    mug = await prisma.product.create({
      data: { ...base, name: 'Mug', priceCents: 1000, stock: 5 },
    });
    lamp = await prisma.product.create({
      data: { ...base, name: 'Lamp', priceCents: 3000, stock: 1 },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  /** One mug: 1000 + 500 shipping = 1500. */
  function checkout(changes: object = {}) {
    return {
      idempotencyKey: randomUUID(),
      items: [{ productId: mug.id, quantity: 1 }],
      customerName: 'Test Customer',
      customerEmail: 'customer@example.com',
      shippingAddress: '1 Test Street',
      expectedTotalCents: 1500,
      ...changes,
    };
  }

  function postOrder(body: object) {
    return request(app.getHttpServer()).post('/api/orders').send(body);
  }

  async function stockOf(product: Product): Promise<number> {
    return (await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stock;
  }

  function countByStatus(responses: { status: number }[]) {
    const counts: Record<number, number> = {};
    for (const { status } of responses) {
      counts[status] = (counts[status] ?? 0) + 1;
    }
    return counts;
  }

  /**
   * Locks the product, sends the requests, and unlocks it only when all of them wait in the
   * database. This guarantees that they overlap, instead of depending on lucky timing.
   */
  async function sendWhileLocked<T>(
    product: Product,
    requestCount: number,
    send: () => Promise<T>,
  ): Promise<T> {
    const { result } = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT 1 FROM products WHERE id = ${product.id} FOR UPDATE`;
      const pending = send();
      await vi.waitFor(async () => {
        const [row] = await prisma.$queryRaw<{ waiting: number }[]>`
          SELECT count(*)::int AS waiting FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'`;
        expect(row?.waiting).toBe(requestCount);
      }, 4000);
      // Wrapped in an object: returning the promise itself would wait for it before unlocking.
      return { result: pending };
    });
    return result;
  }

  describe('successful order', () => {
    it('saves the order and its items, and reduces stock', async () => {
      const response = await postOrder(
        checkout({
          items: [
            { productId: mug.id, quantity: 2 },
            { productId: lamp.id, quantity: 1 },
          ],
          expectedTotalCents: 5000,
        }),
      );
      const order = response.body as OrderResponse;

      expect(response.status).toBe(201);
      expect(order).toMatchObject({
        status: 'PENDING',
        customerName: 'Test Customer',
        items: [
          { name: 'Mug', unitPriceCents: 1000, quantity: 2, lineTotalCents: 2000 },
          { name: 'Lamp', unitPriceCents: 3000, quantity: 1, lineTotalCents: 3000 },
        ],
        subtotalCents: 5000,
        shippingCents: 0,
        totalCents: 5000,
      });
      expect(order).not.toHaveProperty('idempotencyKey');
      expect(await stockOf(mug)).toBe(3);
      expect(await stockOf(lamp)).toBe(0);

      const saved = await request(app.getHttpServer()).get(`/api/orders/${order.id}`);
      expect(saved.status).toBe(200);
      expect(saved.body).toEqual(order);
    });

    it('does not change when the product changes later', async () => {
      const { id } = (await postOrder(checkout())).body as OrderResponse;
      await prisma.product.update({
        where: { id: mug.id },
        data: { name: 'New name', priceCents: 9999 },
      });

      const saved = await request(app.getHttpServer()).get(`/api/orders/${id}`);

      expect(saved.body).toMatchObject({
        items: [{ name: 'Mug', unitPriceCents: 1000 }],
        totalCents: 1500,
      });
    });
  });

  describe('rejected order', () => {
    async function expectNothingSaved(): Promise<void> {
      expect(await prisma.order.count()).toBe(0);
      expect(await stockOf(mug)).toBe(5);
      expect(await stockOf(lamp)).toBe(1);
    }

    it('saves nothing when one of two products has too little stock', async () => {
      const response = await postOrder(
        checkout({
          items: [
            { productId: mug.id, quantity: 1 },
            { productId: lamp.id, quantity: 2 },
          ],
          expectedTotalCents: 7000,
        }),
      );

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({
        code: 'INSUFFICIENT_STOCK',
        details: { products: [{ productId: lamp.id, name: 'Lamp', availableStock: 1 }] },
      });
      await expectNothingSaved();
    });

    it('rejects a fake price and reports the real total', async () => {
      const response = await postOrder(
        checkout({
          items: [{ productId: mug.id, quantity: 1, unitPriceCents: 1 }],
          expectedTotalCents: 501,
        }),
      );

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({
        code: 'TOTAL_CHANGED',
        details: { totalCents: 1500 },
      });
      await expectNothingSaved();
    });

    it('rejects a product that does not exist', async () => {
      const response = await postOrder(
        checkout({
          items: [
            { productId: mug.id, quantity: 1 },
            { productId: 2_000_000_000, quantity: 1 },
          ],
        }),
      );

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
      await expectNothingSaved();
    });

    it('lists every invalid field', async () => {
      const response = await postOrder(
        checkout({ customerName: '   ', customerEmail: 'wrong', shippingAddress: '' }),
      );

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [
          { field: 'customerName' },
          { field: 'customerEmail' },
          { field: 'shippingAddress' },
        ],
      });
      await expectNothingSaved();
    });
  });

  it('rejects a character that PostgreSQL cannot save', async () => {
    const response = await postOrder(checkout({ customerName: 'Test\u0000' }));

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ details: [{ field: 'customerName' }] });
  });

  it('rejects a request that is too large', async () => {
    const response = await postOrder(checkout({ customerName: 'x'.repeat(200_000) }));

    expect(response.status).toBe(413);
    expect(response.body).toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
  });

  describe('repeated checkout', () => {
    it('returns the first order when the same request is sent again', async () => {
      const body = checkout();

      const first = await postOrder(body);
      const second = await postOrder(body);

      expect(second.body).toEqual(first.body);
      expect(await prisma.order.count()).toBe(1);
      expect(await stockOf(mug)).toBe(4);
    });

    it('creates one order when the last item is ordered by a double click', async () => {
      const body = checkout({
        items: [{ productId: lamp.id, quantity: 1 }],
        expectedTotalCents: 3500,
      });

      const responses = await sendWhileLocked(lamp, 5, () =>
        Promise.all(Array.from({ length: 5 }, () => postOrder(body))),
      );

      expect(countByStatus(responses)).toEqual({ 201: 5 });
      expect(new Set(responses.map((r) => (r.body as OrderResponse).id)).size).toBe(1);
      expect(await prisma.order.count()).toBe(1);
      expect(await stockOf(lamp)).toBe(0);
    });

    it('rejects the same key with different content', async () => {
      const body = checkout();
      await postOrder(body);

      const response = await postOrder({ ...body, customerName: 'Somebody Else' });

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
      expect(await prisma.order.count()).toBe(1);
    });
  });

  describe('many buyers at the same time', () => {
    it('sells exactly 5 items to 20 buyers', async () => {
      const responses = await Promise.all(Array.from({ length: 20 }, () => postOrder(checkout())));

      expect(countByStatus(responses)).toEqual({ 201: 5, 409: 15 });
      expect(await prisma.order.count()).toBe(5);
      expect(await stockOf(mug)).toBe(0);
    });

    it('does not deadlock when carts list the same products in opposite order', async () => {
      await prisma.product.updateMany({ data: { stock: 100 } });
      const items = [
        { productId: mug.id, quantity: 1 },
        { productId: lamp.id, quantity: 1 },
      ];

      const responses = await Promise.all(
        Array.from({ length: 20 }, (_, index) =>
          postOrder(
            checkout({
              items: index % 2 === 0 ? items : items.toReversed(),
              expectedTotalCents: 4500,
            }),
          ),
        ),
      );

      expect(countByStatus(responses)).toEqual({ 201: 20 });
      expect(await stockOf(mug)).toBe(80);
      expect(await stockOf(lamp)).toBe(80);
    });
  });

  describe('order status', () => {
    function changeStatus(id: string, action: 'pay' | 'cancel') {
      return request(app.getHttpServer()).post(`/api/orders/${id}/${action}`);
    }

    /** One lamp (the last one) and two mugs. */
    async function createOrder(): Promise<string> {
      const response = await postOrder(
        checkout({
          items: [
            { productId: mug.id, quantity: 2 },
            { productId: lamp.id, quantity: 1 },
          ],
          expectedTotalCents: 5000,
        }),
      );
      expect(response.status).toBe(201);
      return (response.body as OrderResponse).id;
    }

    it('pays an order and keeps its items reserved', async () => {
      const id = await createOrder();

      const response = await changeStatus(id, 'pay');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id, status: 'PAID' });
      expect(await stockOf(lamp)).toBe(0);
    });

    it('cancels an order and returns its items to stock', async () => {
      const id = await createOrder();

      const response = await changeStatus(id, 'cancel');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id, status: 'CANCELLED' });
      expect(await stockOf(mug)).toBe(5);
      expect(await stockOf(lamp)).toBe(1);
    });

    it('does not cancel a paid order', async () => {
      const id = await createOrder();
      await changeStatus(id, 'pay');

      const response = await changeStatus(id, 'cancel');

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({
        code: 'INVALID_STATUS_CHANGE',
        details: { status: 'PAID' },
      });
      expect(await stockOf(lamp)).toBe(0);
    });

    it('does not pay a cancelled order', async () => {
      const id = await createOrder();
      await changeStatus(id, 'cancel');

      const response = await changeStatus(id, 'pay');

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ details: { status: 'CANCELLED' } });
    });

    it('returns stock once when two cancel requests arrive at the same time', async () => {
      const id = await createOrder();

      const responses = await sendWhileLocked(lamp, 2, () =>
        Promise.all([changeStatus(id, 'cancel'), changeStatus(id, 'cancel')]),
      );

      expect(countByStatus(responses)).toEqual({ 200: 2 });
      expect(await stockOf(mug)).toBe(5);
      expect(await stockOf(lamp)).toBe(1);
    });

    it('accepts only one of pay and cancel sent at the same time', async () => {
      const id = await createOrder();

      const [paid, cancelled] = await Promise.all([
        changeStatus(id, 'pay'),
        changeStatus(id, 'cancel'),
      ]);

      expect(countByStatus([paid, cancelled])).toEqual({ 200: 1, 409: 1 });
      expect(await stockOf(lamp)).toBe(paid.status === 200 ? 0 : 1);
    });

    it('returns 404 for an order that does not exist', async () => {
      const response = await changeStatus(randomUUID(), 'cancel');

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ code: 'ORDER_NOT_FOUND' });
    });
  });

  it('returns a clear error for an order that does not exist', async () => {
    const unknown = await request(app.getHttpServer()).get(`/api/orders/${randomUUID()}`);
    const invalid = await request(app.getHttpServer()).get('/api/orders/abc');

    expect(unknown.status).toBe(404);
    expect(unknown.body).toMatchObject({ code: 'ORDER_NOT_FOUND' });
    expect(invalid.status).toBe(400);
    expect(invalid.body).toMatchObject({ code: 'BAD_REQUEST' });
  });
});
