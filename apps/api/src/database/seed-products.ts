import type { PrismaClient } from '../generated/prisma/client.js';
import { sampleProducts } from './sample-products.js';

/** Adds missing sample products. Existing ones, including their current stock, are not changed. */
export async function seedProducts(prisma: PrismaClient): Promise<number> {
  const { count } = await prisma.product.createMany({ data: sampleProducts, skipDuplicates: true });
  return count;
}
