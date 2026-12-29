import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { seedProducts } from '../src/database/seed-products.js';
import { PrismaClient, type Prisma, type Product } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const productData = {
  name: 'Test product',
  description: 'For tests',
  imageUrl: '/test.svg',
  priceCents: 1000,
  stock: 5,
};

function orderData(product: Product, quantity = 1): Prisma.OrderCreateInput {
  const subtotalCents = product.priceCents * quantity;
  return {
    customerName: 'Test Customer',
    customerEmail: 'customer@example.com',
    shippingAddress: '1 Test Street',
    subtotalCents,
    shippingCents: 500,
    totalCents: subtotalCents + 500,
    idempotencyKey: randomUUID(),
    items: {
      create: {
        product: { connect: { id: product.id } },
        productName: product.name,
        unitPriceCents: product.priceCents,
        quantity,
      },
    },
  };
}

beforeEach(async () => {
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('seedProducts', () => {
  it('adds products once and keeps changed stock when it runs again', async () => {
    expect(await seedProducts(prisma)).toBe(12);
    await prisma.product.update({ where: { name: 'Ceramic Mug' }, data: { stock: 3 } });

    expect(await seedProducts(prisma)).toBe(0);

    expect(await prisma.product.count()).toBe(12);
    const mug = await prisma.product.findUniqueOrThrow({ where: { name: 'Ceramic Mug' } });
    expect(mug.stock).toBe(3);
  });
});

describe('database rules', () => {
  it('saves an order with its items as PENDING', async () => {
    const product = await prisma.product.create({ data: productData });

    const order = await prisma.order.create({
      data: orderData(product, 2),
      include: { items: true },
    });

    expect(order).toMatchObject({ status: 'PENDING', subtotalCents: 2000, totalCents: 2500 });
    expect(order.items).toMatchObject([{ productName: 'Test product', quantity: 2 }]);
  });

  it('rejects negative stock', async () => {
    const product = await prisma.product.create({ data: productData });

    await expect(
      prisma.product.update({ where: { id: product.id }, data: { stock: { decrement: 6 } } }),
    ).rejects.toThrow('products_stock_check');
  });

  it('rejects a zero quantity and saves no part of the order', async () => {
    const product = await prisma.product.create({ data: productData });

    await expect(prisma.order.create({ data: orderData(product, 0) })).rejects.toThrow(
      'order_items_quantity_check',
    );
    expect(await prisma.order.count()).toBe(0);
  });

  it('rejects a total that is not subtotal plus shipping', async () => {
    const product = await prisma.product.create({ data: productData });

    await expect(
      prisma.order.create({ data: { ...orderData(product), totalCents: 1 } }),
    ).rejects.toThrow('orders_total_check');
  });

  it('rejects a second order with the same idempotency key', async () => {
    const product = await prisma.product.create({ data: productData });
    const data = orderData(product);
    await prisma.order.create({ data });

    await expect(prisma.order.create({ data })).rejects.toMatchObject({ code: 'P2002' });
  });
});
