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

export const shopApi = createApi({
  reducerPath: 'shopApi',
  baseQuery: fetchBaseQuery({ baseUrl: `${window.location.origin}/api` }),
  // Stock and prices change, so every visit to a page asks the server again.
  refetchOnMountOrArgChange: true,
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({ query: () => '/products' }),
    // A POST that only calculates and saves nothing, so it is a query and not a mutation.
    getQuote: build.query<Quote, CartItem[]>({
      query: (items) => ({ url: '/cart/quote', method: 'POST', body: { items } }),
    }),
  }),
});

export const { useGetProductsQuery, useGetQuoteQuery } = shopApi;
