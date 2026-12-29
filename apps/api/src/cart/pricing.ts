import { HttpStatus } from '@nestjs/common';
import { AppError } from '../common/app-error.js';
import type { Product } from '../generated/prisma/client.js';
import type { CartItem } from './cart.schema.js';

export const SHIPPING_CENTS = 500;
export const FREE_SHIPPING_FROM_CENTS = 5000;

export interface QuoteLine {
  productId: number;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  availableStock: number;
}

export interface Quote {
  lines: QuoteLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

/** The only place where prices are calculated. Prices come from the database, never the client. */
export function calculateQuote(items: CartItem[], products: Product[]): Quote {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const lines: QuoteLine[] = [];
  const missingProductIds: number[] = [];

  for (const { productId, quantity } of items) {
    const product = productsById.get(productId);
    if (!product) {
      missingProductIds.push(productId);
      continue;
    }
    lines.push({
      productId,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPriceCents: product.priceCents,
      quantity,
      lineTotalCents: product.priceCents * quantity,
      availableStock: product.stock,
    });
  }

  if (missingProductIds.length > 0) {
    throw new AppError(HttpStatus.NOT_FOUND, {
      code: 'PRODUCT_NOT_FOUND',
      message: 'Some products are no longer available.',
      details: { productIds: missingProductIds },
    });
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const shippingCents = subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
  return { lines, subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents };
}
