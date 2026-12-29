import { HttpStatus, Injectable } from '@nestjs/common';
import type { CartItem } from '../cart/cart.schema.js';
import { calculateQuote } from '../cart/pricing.js';
import { AppError } from '../common/app-error.js';
import { PrismaService } from '../database/prisma.service.js';
import type { OrderStatus, Prisma } from '../generated/prisma/client.js';
import type { CreateOrderRequest } from './order.schema.js';

const withItems = {
  include: { items: { orderBy: { id: 'asc' } } },
} satisfies Prisma.OrderDefaultArgs;

type OrderWithItems = Prisma.OrderGetPayload<typeof withItems>;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string, db: Prisma.TransactionClient = this.prisma): Promise<OrderWithItems> {
    const order = await db.order.findUnique({ where: { id }, ...withItems });
    if (!order) {
      throw new AppError(HttpStatus.NOT_FOUND, {
        code: 'ORDER_NOT_FOUND',
        message: 'This order does not exist.',
      });
    }
    return order;
  }

  /**
   * Everything happens in one transaction: any error undoes the stock changes too,
   * so the database never contains half an order.
   */
  create(request: CreateOrderRequest): Promise<OrderWithItems> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.waitForSameCheckout(tx, request.idempotencyKey);

        const existing = await tx.order.findUnique({
          where: { idempotencyKey: request.idempotencyKey },
          ...withItems,
        });
        if (existing) {
          assertSameCheckout(existing, request);
          return existing;
        }

        const outOfStockIds = await this.reserveStock(tx, request.items);

        // Read after reserving: the reserved rows are locked, so their prices cannot change now.
        const products = await tx.product.findMany({
          where: { id: { in: request.items.map((item) => item.productId) } },
        });
        const quote = calculateQuote(request.items, products);

        if (outOfStockIds.length > 0) {
          throw new AppError(HttpStatus.CONFLICT, {
            code: 'INSUFFICIENT_STOCK',
            message: 'Some products do not have enough stock.',
            details: {
              products: products
                .filter((product) => outOfStockIds.includes(product.id))
                .map(({ id, name, stock }) => ({ productId: id, name, availableStock: stock })),
            },
          });
        }

        if (quote.totalCents !== request.expectedTotalCents) {
          throw new AppError(HttpStatus.CONFLICT, {
            code: 'TOTAL_CHANGED',
            message: 'The total has changed. Please check the new total and try again.',
            details: { totalCents: quote.totalCents },
          });
        }

        return tx.order.create({
          data: {
            idempotencyKey: request.idempotencyKey,
            customerName: request.customerName,
            customerEmail: request.customerEmail,
            shippingAddress: request.shippingAddress,
            subtotalCents: quote.subtotalCents,
            shippingCents: quote.shippingCents,
            totalCents: quote.totalCents,
            items: {
              create: quote.lines.map((line) => ({
                productId: line.productId,
                productName: line.name,
                unitPriceCents: line.unitPriceCents,
                quantity: line.quantity,
              })),
            },
          },
          ...withItems,
        });
      },
      // Buyers of the same product wait for each other, so allow more than the default 2 s and 5 s.
      { maxWait: 10_000, timeout: 10_000 },
    );
  }

  /** Simulated payment: a real shop would call a payment provider first. */
  pay(id: string): Promise<OrderWithItems> {
    return this.prisma.$transaction(async (tx) => {
      const { order } = await this.leavePending(tx, id, 'PAID');
      return order;
    });
  }

  /** Cancels the order and returns its items to stock, both or neither. */
  cancel(id: string): Promise<OrderWithItems> {
    return this.prisma.$transaction(async (tx) => {
      const { order, changed } = await this.leavePending(tx, id, 'CANCELLED');
      if (changed) {
        // The same product sequence as in reserveStock, to avoid deadlocks.
        const sortedItems = [...order.items].sort((a, b) => a.productId - b.productId);
        for (const { productId, quantity } of sortedItems) {
          await tx.product.update({
            where: { id: productId },
            data: { stock: { increment: quantity } },
          });
        }
      }
      return order;
    });
  }

  /**
   * Only a PENDING order can change. Checking and changing the status is one SQL UPDATE, so of
   * several requests at the same moment only one gets "changed: true". Repeating a finished
   * action (a double click) is not an error and simply returns the order.
   */
  private async leavePending(
    tx: Prisma.TransactionClient,
    id: string,
    newStatus: Exclude<OrderStatus, 'PENDING'>,
  ): Promise<{ order: OrderWithItems; changed: boolean }> {
    const { count } = await tx.order.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: newStatus },
    });
    const order = await this.findOne(id, tx);

    if (order.status !== newStatus) {
      throw new AppError(HttpStatus.CONFLICT, {
        code: 'INVALID_STATUS_CHANGE',
        message: `This order is already ${order.status.toLowerCase()}.`,
        details: { status: order.status },
      });
    }
    return { order, changed: count === 1 };
  }

  /**
   * If the same checkout is sent twice at the same moment, the second request waits here until
   * the first one finishes, and then finds its order. PostgreSQL releases the lock at the end
   * of the transaction.
   */
  private async waitForSameCheckout(
    tx: Prisma.TransactionClient,
    idempotencyKey: string,
  ): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${idempotencyKey}, 0))`;
  }

  /**
   * Reduces stock and returns the IDs of products that do not have enough. Checking and reducing
   * is one SQL UPDATE, so two buyers can never both get the last item.
   */
  private async reserveStock(tx: Prisma.TransactionClient, items: CartItem[]): Promise<number[]> {
    // Every order locks products in the same sequence. Otherwise two orders could each hold
    // a product the other one needs and wait forever (a deadlock).
    const sortedItems = [...items].sort((a, b) => a.productId - b.productId);
    const outOfStockIds: number[] = [];

    for (const { productId, quantity } of sortedItems) {
      const { count } = await tx.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (count === 0) {
        outOfStockIds.push(productId);
      }
    }
    return outOfStockIds;
  }
}

/** The same key with different content is a client mistake, not a repeated request. */
function assertSameCheckout(order: OrderWithItems, request: CreateOrderRequest): void {
  const quantities = new Map(order.items.map((item) => [item.productId, item.quantity]));
  const isSame =
    order.customerName === request.customerName &&
    order.customerEmail === request.customerEmail &&
    order.shippingAddress === request.shippingAddress &&
    order.items.length === request.items.length &&
    request.items.every((item) => quantities.get(item.productId) === item.quantity);

  if (!isSame) {
    throw new AppError(HttpStatus.CONFLICT, {
      code: 'IDEMPOTENCY_KEY_REUSED',
      message: 'This checkout was already used for a different order.',
    });
  }
}
