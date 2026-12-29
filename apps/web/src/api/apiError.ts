/** Returns the IDs from a PRODUCT_NOT_FOUND error, or an empty list for any other error. */
export function getMissingProductIds(error: unknown): number[] {
  const body = (error as { data?: { code?: string; details?: { productIds?: number[] } } } | null)
    ?.data;
  return body?.code === 'PRODUCT_NOT_FOUND' ? (body.details?.productIds ?? []) : [];
}
