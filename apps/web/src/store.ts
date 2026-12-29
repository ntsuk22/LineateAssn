import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { shopApi } from './api/shopApi';
import { cartReducer } from './cart/cartSlice';
import { loadCart, saveCart } from './cart/cartStorage';

export function createStore() {
  const store = configureStore({
    reducer: { cart: cartReducer, [shopApi.reducerPath]: shopApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(shopApi.middleware),
    preloadedState: { cart: loadCart() },
  });

  let savedCart = store.getState().cart;
  store.subscribe(() => {
    const { cart } = store.getState();
    if (cart !== savedCart) {
      savedCart = cart;
      saveCart(cart);
    }
  });

  return store;
}

type Store = ReturnType<typeof createStore>;

export const useAppDispatch = useDispatch.withTypes<Store['dispatch']>();
export const useAppSelector = useSelector.withTypes<ReturnType<Store['getState']>>();
