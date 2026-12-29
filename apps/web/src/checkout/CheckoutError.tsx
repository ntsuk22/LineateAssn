import type { ApiError } from '../api/apiError';
import { ErrorAlert } from '../components/ErrorAlert';
import { formatCents } from '../format';

/** Explains why the order was not placed and what the customer can do. */
export function CheckoutError({ error }: { error: ApiError | undefined }) {
  switch (error?.code) {
    case 'INSUFFICIENT_STOCK':
      return (
        <ErrorAlert>
          <p>There is not enough stock. Please go back and change your cart:</p>
          <ul className="mt-1 list-inside list-disc">
            {error.details.products.map(({ productId, name, availableStock }) => (
              <li key={productId}>
                {name}: {availableStock === 0 ? 'out of stock' : `only ${availableStock} available`}
              </li>
            ))}
          </ul>
        </ErrorAlert>
      );
    case 'TOTAL_CHANGED':
      return (
        <ErrorAlert>
          The total has changed to {formatCents(error.details.totalCents)}. If you agree, place the
          order again.
        </ErrorAlert>
      );
    case 'VALIDATION_FAILED':
      return <ErrorAlert>Please check the details you entered.</ErrorAlert>;
    default:
      return (
        <ErrorAlert>
          We could not confirm your order. Please try again. You will not get the same order twice.
        </ErrorAlert>
      );
  }
}
