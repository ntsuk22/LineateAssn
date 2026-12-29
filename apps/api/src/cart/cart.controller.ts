import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PrismaService } from '../database/prisma.service.js';
import { quoteRequestSchema, type QuoteRequest } from './cart.schema.js';
import { calculateQuote, type Quote } from './pricing.js';

@Controller('cart')
export class CartController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Prices a cart without saving anything. Too little stock is not an error here:
   * the client compares "quantity" with "availableStock" and can still show the cart.
   */
  @Post('quote')
  @HttpCode(HttpStatus.OK)
  async quote(
    @Body(new ZodValidationPipe(quoteRequestSchema)) { items }: QuoteRequest,
  ): Promise<Quote> {
    const products = await this.prisma.product.findMany({
      where: { id: { in: items.map((item) => item.productId) } },
    });
    return calculateQuote(items, products);
  }
}
