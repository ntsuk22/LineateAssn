import { getMissingProductIds } from '../api/apiError';
import { useGetQuoteQuery } from '../api/shopApi';
import { StatusMessage } from '../components/StatusMessage';
import { formatCents } from '../money';
import { useAppDispatch, useAppSelector } from '../store';
import { CartLine } from './CartLine';
import { itemsRemoved, selectCartItems } from './cartSlice';

export function CartPage() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  // While a new quote loads, "data" is still the previous one, so the page does not flicker.
  const {
    data: quote,
    error,
    isFetching,
    refetch,
  } = useGetQuoteQuery(items, { skip: items.length === 0 });

  if (items.length === 0) {
    return (
      <StatusMessage title="Your cart is empty" linkToCatalog>
        Add something you like.
      </StatusMessage>
    );
  }

  const missingProductIds = getMissingProductIds(error);
  if (missingProductIds.length > 0) {
    return (
      <StatusMessage title="Some products are no longer available">
        <button
          type="button"
          className="button-primary mt-4"
          onClick={() => dispatch(itemsRemoved(missingProductIds))}
        >
          Remove them from the cart
        </button>
      </StatusMessage>
    );
  }

  if (error) {
    return (
      <StatusMessage title="Your cart could not be loaded" onRetry={() => void refetch()}>
        Your items are saved. Please check your connection.
      </StatusMessage>
    );
  }

  if (!quote) {
    return <p role="status">Loading your cart…</p>;
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Your cart</h1>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {items.map((item) => {
            const line = quote.lines.find(({ productId }) => productId === item.productId);
            return (
              line && (
                <CartLine
                  key={item.productId}
                  line={line}
                  quantity={item.quantity}
                  isUpdating={isFetching}
                />
              )
            );
          })}
        </ul>
        <section
          aria-label="Order summary"
          aria-busy={isFetching}
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <dl className={`space-y-2 ${isFetching ? 'opacity-50' : ''}`}>
            <SummaryRow label="Subtotal" value={formatCents(quote.subtotalCents)} />
            <SummaryRow
              label="Shipping"
              value={quote.shippingCents === 0 ? 'Free' : formatCents(quote.shippingCents)}
            />
            <SummaryRow label="Total" value={formatCents(quote.totalCents)} isTotal />
          </dl>
        </section>
      </div>
    </>
  );
}

interface SummaryRowProps {
  label: string;
  value: string;
  isTotal?: boolean;
}

function SummaryRow({ label, value, isTotal = false }: SummaryRowProps) {
  return (
    <div
      className={`flex justify-between ${isTotal ? 'border-t border-slate-200 pt-2 text-lg font-bold' : ''}`}
    >
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
