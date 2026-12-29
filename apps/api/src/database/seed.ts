import { PrismaPg } from '@prisma/adapter-pg';
import { validateEnv } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { seedProducts } from './seed-products.js';

const { DATABASE_URL } = validateEnv(process.env);
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

try {
  console.log(`Sample products added: ${await seedProducts(prisma)}`);
} finally {
  await prisma.$disconnect();
}
