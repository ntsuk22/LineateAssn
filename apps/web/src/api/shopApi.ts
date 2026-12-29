import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { CartItem } from '../cart/cartSlice';

export interface Product {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
}

export interface QuoteLine {
  productId: number;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  availableStock: number;
}

export interface Quote {
  lines: QuoteLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELLED';

export interface Order {
  id: string;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: {
    productId: number;
    name: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  createdAt: string;
}

export type CheckoutDetails = Pick<Order, 'customerName' | 'customerEmail' | 'shippingAddress'>;

export interface CreateOrderRequest extends CheckoutDetails {
  idempotencyKey: string;
  items: CartItem[];
  /** The total the customer sees. The server refuses the order if its own total is different. */
  expectedTotalCents: number;
}

export const shopApi = createApi({
  reducerPath: 'shopApi',
  baseQuery: fetchBaseQuery({ baseUrl: `${window.location.origin}/api` }),
  // Stock and prices change, so every visit to a page asks the server again.
  refetchOnMountOrArgChange: true,
  tagTypes: ['Order'],
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({ query: () => '/products' }),
    // A POST that only calculates and saves nothing, so it is a query and not a mutation.
    getQuote: build.query<Quote, CartItem[]>({
      query: (items) => ({ url: '/cart/quote', method: 'POST', body: { items } }),
    }),
    createOrder: build.mutation<Order, CreateOrderRequest>({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
    }),
    getOrder: build.query<Order, string>({
      query: (id) => `/orders/${encodeURIComponent(id)}`,
      providesTags: ['Order'],
    }),
    // Both load the order again, also after an error: it may have been changed in another window.
    payOrder: build.mutation<Order, string>({
      query: (id) => ({ url: `/orders/${id}/pay`, method: 'POST' }),
      invalidatesTags: ['Order'],
    }),
    cancelOrder: build.mutation<Order, string>({
      query: (id) => ({ url: `/orders/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['Order'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetQuoteQuery,
  useCreateOrderMutation,
  useGetOrderQuery,
  usePayOrderMutation,
  useCancelOrderMutation,
} = shopApi;
