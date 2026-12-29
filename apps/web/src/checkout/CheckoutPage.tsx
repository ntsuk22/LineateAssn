import { useRef, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { getApiError } from '../api/apiError';
import { useCreateOrderMutation, type CheckoutDetails } from '../api/shopApi';
import { CartQuote } from '../cart/CartQuote';
import { cartCleared, selectCartItems } from '../cart/cartSlice';
import { OrderSummary } from '../components/OrderSummary';
import { formatCents } from '../format';
import { rememberOrder } from '../order/orderHistory';
import { useAppDispatch, useAppSelector } from '../store';
import { CheckoutError } from './CheckoutError';
import { TextField } from './TextField';

export function CheckoutPage() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const [createOrder, { data: order, error, isLoading }] = useCreateOrderMutation();
  const lastAttempt = useRef({ content: '', idempotencyKey: '' });

  if (order) {
    return <Navigate to={`/orders/${order.id}`} replace />;
  }

  /**
   * Trying again with the same content keeps the key, so a lost answer cannot lead to two orders.
   * Different content is a different order and gets a new key.
   */
  function getIdempotencyKey(content: string): string {
    if (lastAttempt.current.content !== content) {
      lastAttempt.current = { content, idempotencyKey: crypto.randomUUID() };
    }
    return lastAttempt.current.idempotencyKey;
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
    expectedTotalCents: number,
    reloadQuote: () => void,
  ): Promise<void> {
    event.preventDefault();
    const details = Object.fromEntries(
      new FormData(event.currentTarget),
    ) as unknown as CheckoutDetails;
    const idempotencyKey = getIdempotencyKey(JSON.stringify({ items, details }));

    const result = await createOrder({ ...details, items, idempotencyKey, expectedTotalCents });

    if (result.data) {
      rememberOrder(result.data.id);
      dispatch(cartCleared());
    } else if (getApiError(result.error)) {
      // The server refused, usually because a price or the stock changed: show current numbers.
      reloadQuote();
    }
  }

  const apiError = getApiError(error);
  const invalidFields =
    apiError?.code === 'VALIDATION_FAILED' ? apiError.details.map(({ field }) => field) : [];

  return (
    <CartQuote>
      {({ quote, isUpdating, reload }) => (
        <>
          <h1 className="text-2xl font-bold">Checkout</h1>
          <form
            className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_20rem]"
            onSubmit={(event) => void submit(event, quote.totalCents, reload)}
          >
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <TextField
                label="Full name"
                name="customerName"
                autoComplete="name"
                maxLength={100}
                isInvalid={invalidFields.includes('customerName')}
              />
              <TextField
                label="Email"
                name="customerEmail"
                type="email"
                autoComplete="email"
                maxLength={254}
                isInvalid={invalidFields.includes('customerEmail')}
              />
              <TextField
                label="Shipping address"
                name="shippingAddress"
                autoComplete="street-address"
                maxLength={500}
                isInvalid={invalidFields.includes('shippingAddress')}
              />
            </div>
            <OrderSummary amounts={quote} isUpdating={isUpdating}>
              <ul className="space-y-1 border-t border-slate-200 pt-3 text-sm text-slate-600">
                {quote.lines.map((line) => (
                  <li key={line.productId} className="flex justify-between gap-4">
                    <span>
                      {line.quantity} × {line.name}
                    </span>
                    <span>{formatCents(line.lineTotalCents)}</span>
                  </li>
                ))}
              </ul>
              {error && <CheckoutError error={apiError} />}
              <button
                type="submit"
                className="button-primary w-full"
                disabled={isLoading || isUpdating}
              >
                {isLoading ? 'Placing order…' : 'Place order'}
              </button>
              <Link to="/cart" className="block text-center text-sm text-slate-600 underline">
                Back to cart
              </Link>
            </OrderSummary>
          </form>
        </>
      )}
    </CartQuote>
  );
}
