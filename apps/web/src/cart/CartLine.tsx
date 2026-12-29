import type { QuoteLine } from '../api/shopApi';
import { formatCents } from '../format';
import { useAppDispatch } from '../store';
import { itemsRemoved, quantityChanged } from './cartSlice';
import { QuantityInput } from './QuantityInput';

interface CartLineProps {
  line: QuoteLine;
  /** From the cart, so it reacts at once. The line itself may still show the previous quote. */
  quantity: number;
  isUpdating: boolean;
}

export function CartLine({ line, quantity, isUpdating }: CartLineProps) {
  const dispatch = useAppDispatch();
  const { productId, name, availableStock } = line;

  return (
    <li className="flex flex-wrap items-center gap-4 p-4">
      <img src={line.imageUrl} alt="" className="h-16 w-20 rounded-lg object-cover" />
      <div className="min-w-40 grow basis-40">
        <h2 className="font-semibold">{name}</h2>
        <p className="text-sm text-slate-600">{formatCents(line.unitPriceCents)} each</p>
        {quantity > availableStock && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {availableStock === 0 ? 'Out of stock' : `Only ${availableStock} available`}
          </p>
        )}
      </div>
      <QuantityInput
        productName={name}
        quantity={quantity}
        availableStock={availableStock}
        onChange={(newQuantity) => dispatch(quantityChanged({ productId, quantity: newQuantity }))}
      />
      <span className={`w-20 text-right font-semibold ${isUpdating ? 'opacity-50' : ''}`}>
        {formatCents(line.lineTotalCents)}
      </span>
      <button
        type="button"
        aria-label={`Remove ${name}`}
        className="cursor-pointer text-sm text-slate-600 underline hover:text-red-700"
        onClick={() => dispatch(itemsRemoved([productId]))}
      >
        Remove
      </button>
    </li>
  );
}
