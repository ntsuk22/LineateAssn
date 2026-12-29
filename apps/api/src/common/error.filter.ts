import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError, type ErrorBody } from './app-error.js';

/** Turns every error into the same JSON shape and hides the details of unexpected ones. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const { status, body } = this.describe(error);
    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }

  private describe(error: unknown): { status: number; body: ErrorBody } {
    if (error instanceof AppError) {
      return { status: error.getStatus(), body: error.getResponse() as ErrorBody };
    }

    // Errors from NestJS itself, such as an unknown address or broken JSON.
    if (error instanceof HttpException && error.getStatus() < 500) {
      const status = error.getStatus();
      return { status, body: { code: HttpStatus[status] ?? 'ERROR', message: error.message } };
    }

    this.logger.error('Unexpected error', error);
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
    };
  }
}
