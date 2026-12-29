import { Link } from 'react-router';
import { OrderSummary } from '../components/OrderSummary';
import { useAppSelector } from '../store';
import { CartLine } from './CartLine';
import { CartQuote } from './CartQuote';
import { selectCartItems } from './cartSlice';

export function CartPage() {
  const items = useAppSelector(selectCartItems);

  return (
    <CartQuote>
      {({ quote, isUpdating }) => {
        const lines = items.flatMap(({ productId, quantity }) =>
          quote.lines
            .filter((line) => line.productId === productId)
            .map((line) => ({ line, quantity })),
        );
        const hasEnoughStock = lines.every(({ line, quantity }) => quantity <= line.availableStock);

        return (
          <>
            <h1 className="text-2xl font-bold">Your cart</h1>
            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {lines.map(({ line, quantity }) => (
                  <CartLine
                    key={line.productId}
                    line={line}
                    quantity={quantity}
                    isUpdating={isUpdating}
                  />
                ))}
              </ul>
              <OrderSummary amounts={quote} isUpdating={isUpdating}>
                {hasEnoughStock ? (
                  <Link to="/checkout" className="button-primary w-full">
                    Checkout
                  </Link>
                ) : (
                  <p className="text-sm text-slate-600">
                    Reduce or remove the items marked in red to continue.
                  </p>
                )}
              </OrderSummary>
            </div>
          </>
        );
      }}
    </CartQuote>
  );
}
