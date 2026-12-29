import { Route, Routes } from 'react-router';
import { CartPage } from './cart/CartPage';
import { CatalogPage } from './catalog/CatalogPage';
import { CheckoutPage } from './checkout/CheckoutPage';
import { Header } from './components/Header';
import { ScrollToTop } from './components/ScrollToTop';
import { StatusMessage } from './components/StatusMessage';
import { MyOrdersPage } from './order/MyOrdersPage';
import { OrderPage } from './order/OrderPage';

export function App() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route index element={<CatalogPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<MyOrdersPage />} />
          <Route path="orders/:orderId" element={<OrderPage />} />
          <Route path="*" element={<StatusMessage title="Page not found" linkToCatalog />} />
        </Routes>
      </main>
    </>
  );
}
