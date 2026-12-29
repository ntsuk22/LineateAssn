import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** The API accepts at most this quantity of one product. */
export const MAX_QUANTITY = 99;

/** Only IDs and quantities. Names, prices and totals always come from the server. */
export interface CartItem {
  productId: number;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

const initialState: CartState = { items: [] };

export function isValidQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    itemAdded(state, action: PayloadAction<number>) {
      const item = state.items.find(({ productId }) => productId === action.payload);
      if (!item) {
        state.items.push({ productId: action.payload, quantity: 1 });
      } else if (isValidQuantity(item.quantity + 1)) {
        item.quantity += 1;
      }
    },
    quantityChanged(state, action: PayloadAction<CartItem>) {
      const { productId, quantity } = action.payload;
      const item = state.items.find((candidate) => candidate.productId === productId);
      if (item && isValidQuantity(quantity)) {
        item.quantity = quantity;
      }
    },
    itemsRemoved(state, action: PayloadAction<number[]>) {
      state.items = state.items.filter(({ productId }) => !action.payload.includes(productId));
    },
    cartCleared(state) {
      state.items = [];
    },
  },
  selectors: {
    selectCartItems: (state) => state.items,
    selectCartCount: (state) => state.items.reduce((sum, item) => sum + item.quantity, 0),
    selectQuantity: (state, productId: number) =>
      state.items.find((item) => item.productId === productId)?.quantity ?? 0,
  },
});

export const cartReducer = cartSlice.reducer;
export const { itemAdded, quantityChanged, itemsRemoved, cartCleared } = cartSlice.actions;
export const { selectCartItems, selectCartCount, selectQuantity } = cartSlice.selectors;
