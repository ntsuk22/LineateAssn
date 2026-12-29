import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { Product } from '../generated/prisma/client.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(): Promise<Product[]> {
    return this.prisma.product.findMany({ orderBy: { id: 'asc' } });
  }
}
