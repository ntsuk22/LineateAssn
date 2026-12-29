import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import type { Product } from '../src/generated/prisma/client.js';
import { createTestApp } from './create-test-app.js';

describe('catalog and cart', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let mug: Product;
  let lamp: Product;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    const base = { description: 'For tests', imageUrl: '/test.svg' };
    mug = await prisma.product.create({
      data: { ...base, name: 'Mug', priceCents: 1299, stock: 2 },
    });
    lamp = await prisma.product.create({
      data: { ...base, name: 'Lamp', priceCents: 3999, stock: 0 },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  function postQuote(body: object) {
    return request(app.getHttpServer()).post('/api/cart/quote').send(body);
  }

  it('lists products, including those out of stock', async () => {
    const response = await request(app.getHttpServer()).get('/api/products');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([mug, lamp]);
  });

  it('uses database prices and ignores a price sent by the client', async () => {
    const response = await postQuote({
      items: [{ productId: mug.id, quantity: 2, unitPriceCents: 1 }],
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      lines: [
        {
          productId: mug.id,
          name: 'Mug',
          imageUrl: '/test.svg',
          unitPriceCents: 1299,
          quantity: 2,
          lineTotalCents: 2598,
          availableStock: 2,
        },
      ],
      subtotalCents: 2598,
      shippingCents: 500,
      totalCents: 3098,
    });
  });

  it('still prices a cart that asks for more than the stock', async () => {
    const response = await postQuote({ items: [{ productId: lamp.id, quantity: 1 }] });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ lines: [{ quantity: 1, availableStock: 0 }] });
  });

  it('names the products that do not exist', async () => {
    const response = await postQuote({
      items: [
        { productId: mug.id, quantity: 1 },
        { productId: 2_000_000_000, quantity: 1 },
      ],
    });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      code: 'PRODUCT_NOT_FOUND',
      message: 'Some products are no longer available.',
      details: { productIds: [2_000_000_000] },
    });
  });

  it.each([
    ['zero quantity', [{ productId: 1, quantity: 0 }], 'items.0.quantity'],
    ['negative quantity', [{ productId: 1, quantity: -1 }], 'items.0.quantity'],
    ['fractional quantity', [{ productId: 1, quantity: 1.5 }], 'items.0.quantity'],
    ['quantity sent as text', [{ productId: 1, quantity: '2' }], 'items.0.quantity'],
    ['quantity above 99', [{ productId: 1, quantity: 100 }], 'items.0.quantity'],
    ['ID too large for the database', [{ productId: 3e9, quantity: 1 }], 'items.0.productId'],
    ['empty cart', [], 'items'],
    ['missing items', undefined, 'items'],
    [
      'repeated product',
      [
        { productId: 1, quantity: 1 },
        { productId: 1, quantity: 1 },
      ],
      'items',
    ],
  ])('rejects %s', async (_name, items, field) => {
    const response = await postQuote({ items });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ field }] });
  });

  it('uses the same error format for broken JSON and unknown addresses', async () => {
    const brokenJson = await request(app.getHttpServer())
      .post('/api/cart/quote')
      .set('Content-Type', 'application/json')
      .send('{"items":');
    const unknownAddress = await request(app.getHttpServer()).get('/api/nothing');

    expect(brokenJson.status).toBe(400);
    expect(brokenJson.body).toMatchObject({ code: 'BAD_REQUEST' });
    expect(unknownAddress.status).toBe(404);
    expect(unknownAddress.body).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('hides the details of unexpected errors', async () => {
    vi.spyOn(prisma.product, 'findMany').mockRejectedValue(new Error('secret detail'));

    const response = await request(app.getHttpServer()).get('/api/products');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
    });
  });
});
