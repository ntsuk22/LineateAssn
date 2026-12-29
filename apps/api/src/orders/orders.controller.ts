import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { createOrderSchema, type CreateOrderRequest } from './order.schema.js';
import { toOrderResponse, type OrderResponse } from './order.response.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  async create(
    @Body(new ZodValidationPipe(createOrderSchema)) request: CreateOrderRequest,
  ): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.create(request));
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.findOne(id));
  }

  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  async pay(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.pay(id));
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancel(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponse> {
    return toOrderResponse(await this.orders.cancel(id));
  }
}
