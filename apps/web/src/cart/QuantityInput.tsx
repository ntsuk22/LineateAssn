import { useState } from 'react';
import { isValidQuantity, MAX_QUANTITY } from './cartSlice';

interface QuantityInputProps {
  productName: string;
  quantity: number;
  availableStock: number;
  onChange: (quantity: number) => void;
}

const buttonStyle =
  'size-9 cursor-pointer text-lg hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300';

export function QuantityInput(props: QuantityInputProps) {
  const { productName, quantity, availableStock, onChange } = props;
  // Text that is being typed. It may be empty or invalid for a moment, but the cart never is.
  const [draft, setDraft] = useState<string | null>(null);

  function handleTyping(text: string): void {
    setDraft(text);
    if (isValidQuantity(Number(text))) {
      onChange(Number(text));
    }
  }

  return (
    <div className="flex items-center rounded-lg border border-slate-300">
      <button
        type="button"
        className={buttonStyle}
        aria-label={`Decrease quantity of ${productName}`}
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        −
      </button>
      <input
        inputMode="numeric"
        className="h-9 w-10 text-center"
        aria-label={`Quantity of ${productName}`}
        value={draft ?? quantity}
        onChange={(event) => handleTyping(event.target.value)}
        onBlur={() => setDraft(null)}
      />
      <button
        type="button"
        className={buttonStyle}
        aria-label={`Increase quantity of ${productName}`}
        disabled={quantity >= Math.min(availableStock, MAX_QUANTITY)}
        onClick={() => onChange(quantity + 1)}
      >
        +
      </button>
    </div>
  );
}
