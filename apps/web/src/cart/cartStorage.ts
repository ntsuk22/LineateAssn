import { isValidQuantity, type CartItem, type CartState } from './cartSlice';

const STORAGE_KEY = 'mini-shop-cart';

/** Users can edit localStorage and old versions may remain there, so nothing in it is trusted. */
export function loadCart(): CartState {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (Array.isArray(saved) && saved.every(isCartItem)) {
      return { items: saved.map(({ productId, quantity }) => ({ productId, quantity })) };
    }
  } catch {
    // Broken JSON, or storage is blocked by the browser: start with an empty cart.
  }
  return { items: [] };
}

export function saveCart(cart: CartState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart.items));
  } catch {
    // Storage is full or blocked: the cart still works until the page is closed.
  }
}

function isCartItem(value: unknown): value is CartItem {
  const item = value as Partial<CartItem> | null;
  return (
    Number.isInteger(item?.productId) &&
    typeof item?.quantity === 'number' &&
    isValidQuantity(item.quantity)
  );
}
