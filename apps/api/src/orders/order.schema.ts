import { z } from 'zod';
import { cartItemsSchema } from '../cart/cart.schema.js';

/** Required text. PostgreSQL cannot save the null character, so it is refused here. */
function requiredText(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .refine((text) => !text.includes('\0'), { message: 'Invalid character' });
}

export const createOrderSchema = z.object({
  /** Created once per checkout by the client. Repeating the request returns the same order. */
  idempotencyKey: z.uuid(),
  items: cartItemsSchema,
  customerName: requiredText(100),
  customerEmail: z.email().max(254),
  shippingAddress: requiredText(500),
  /** The total the customer saw. It is only compared with the server's total, never saved. */
  expectedTotalCents: z.int().min(0),
});

export type CreateOrderRequest = z.infer<typeof createOrderSchema>;
