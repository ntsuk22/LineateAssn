import type { Order, OrderItem, OrderStatus } from '../generated/prisma/client.js';

export interface OrderResponse {
  id: string;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: {
    productId: number;
    name: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  createdAt: string;
}

/** Lists the public fields one by one, so internal ones are never sent by accident. */
export function toOrderResponse(order: Order & { items: OrderItem[] }): OrderResponse {
  return {
    id: order.id,
    status: order.status,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    shippingAddress: order.shippingAddress,
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.productName,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: item.unitPriceCents * item.quantity,
    })),
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
  };
}
