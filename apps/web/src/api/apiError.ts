/** The error answers of the API that the pages handle in a special way. */
export type ApiError =
  | { code: 'PRODUCT_NOT_FOUND'; details: { productIds: number[] } }
  | {
      code: 'INSUFFICIENT_STOCK';
      details: { products: { productId: number; name: string; availableStock: number }[] };
    }
  | { code: 'TOTAL_CHANGED'; details: { totalCents: number } }
  | { code: 'VALIDATION_FAILED'; details: { field: string; message: string }[] }
  | { code: 'ORDER_NOT_FOUND' | 'BAD_REQUEST' | 'INVALID_STATUS_CHANGE' };

/** Returns undefined when the server could not be reached or did not answer with JSON. */
export function getApiError(error: unknown): ApiError | undefined {
  const data = (error as { data?: unknown } | undefined)?.data;
  return typeof data === 'object' && data !== null && 'code' in data
    ? (data as ApiError)
    : undefined;
}
