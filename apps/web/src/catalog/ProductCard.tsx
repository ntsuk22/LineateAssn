import type { Product } from '../api/shopApi';
import { itemAdded, MAX_QUANTITY, selectQuantity } from '../cart/cartSlice';
import { formatCents } from '../format';
import { useAppDispatch, useAppSelector } from '../store';

const LOW_STOCK = 5;

export function ProductCard({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const inCart = useAppSelector((state) => selectQuantity(state, product.id));
  const isSoldOut = product.stock === 0;
  const canAdd = inCart < Math.min(product.stock, MAX_QUANTITY);

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
      <img
        src={product.imageUrl}
        alt=""
        className={`aspect-4/3 w-full object-cover ${isSoldOut ? 'opacity-50' : ''}`}
      />
      <div className="flex grow flex-col p-4">
        <h2 className="font-semibold">{product.name}</h2>
        <p className="mt-1 grow text-sm text-slate-600">{product.description}</p>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-lg font-bold">{formatCents(product.priceCents)}</span>
          <span className="text-sm text-slate-600">
            {isSoldOut && 'Out of stock'}
            {!isSoldOut && product.stock <= LOW_STOCK && `Only ${product.stock} left`}
          </span>
        </div>
        <button
          type="button"
          className="button-primary mt-3"
          disabled={!canAdd}
          aria-label={`Add ${product.name} to cart`}
          onClick={() => dispatch(itemAdded(product.id))}
        >
          Add to cart
        </button>
        {inCart > 0 && <p className="mt-2 text-center text-sm text-slate-600">In cart: {inCart}</p>}
      </div>
    </li>
  );
}
