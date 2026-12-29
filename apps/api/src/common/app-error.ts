import { HttpException, type HttpStatus } from '@nestjs/common';

/** The body of every error response. Clients should react to "code", not to the text. */
export interface ErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

/** An expected problem that the client can understand and handle. */
export class AppError extends HttpException {
  constructor(status: HttpStatus, body: ErrorBody) {
    super(body, status);
  }
}
