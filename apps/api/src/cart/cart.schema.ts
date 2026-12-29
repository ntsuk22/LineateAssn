import { z } from 'zod';

const MAX_DATABASE_INT = 2_147_483_647;

export const cartItemsSchema = z
  .array(
    z.object({
      productId: z.int().positive().max(MAX_DATABASE_INT),
      quantity: z.int().min(1).max(99),
    }),
  )
  .min(1, 'The cart is empty')
  .max(50)
  .refine((items) => new Set(items.map((item) => item.productId)).size === items.length, {
    message: 'Each product may appear only once',
  });

export const quoteRequestSchema = z.object({ items: cartItemsSchema });

export type CartItem = z.infer<typeof cartItemsSchema>[number];
export type QuoteRequest = z.infer<typeof quoteRequestSchema>;
