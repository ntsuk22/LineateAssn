import type { ReactNode } from 'react';
import { getApiError } from '../api/apiError';
import { useGetQuoteQuery, type Quote } from '../api/shopApi';
import { StatusMessage } from '../components/StatusMessage';
import { useAppDispatch, useAppSelector } from '../store';
import { itemsRemoved, selectCartItems } from './cartSlice';

interface QuoteState {
  quote: Quote;
  /** True while a newer quote is loading. The previous one is shown until it arrives. */
  isUpdating: boolean;
  reload: () => void;
}

/** Loads the prices for the cart and handles the cases in which there is nothing to show. */
export function CartQuote({ children }: { children: (state: QuoteState) => ReactNode }) {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const {
    data: quote,
    error,
    isFetching,
    refetch,
  } = useGetQuoteQuery(items, { skip: items.length === 0 });
  const reload = () => void refetch();

  if (items.length === 0) {
    return (
      <StatusMessage title="Your cart is empty" linkToCatalog>
        Add something you like.
      </StatusMessage>
    );
  }

  const apiError = getApiError(error);
  if (apiError?.code === 'PRODUCT_NOT_FOUND') {
    return (
      <StatusMessage title="Some products are no longer available">
        <button
          type="button"
          className="button-primary mt-4"
          onClick={() => dispatch(itemsRemoved(apiError.details.productIds))}
        >
          Remove them from the cart
        </button>
      </StatusMessage>
    );
  }

  if (error) {
    return (
      <StatusMessage title="Your cart could not be loaded" onRetry={reload}>
        Your items are saved. Please check your connection.
      </StatusMessage>
    );
  }

  if (!quote) {
    return <p role="status">Loading your cart…</p>;
  }

  return children({ quote, isUpdating: isFetching, reload });
}
