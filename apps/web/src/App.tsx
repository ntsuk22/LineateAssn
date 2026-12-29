import { Route, Routes } from 'react-router';
import { CartPage } from './cart/CartPage';
import { CatalogPage } from './catalog/CatalogPage';
import { Header } from './components/Header';
import { StatusMessage } from './components/StatusMessage';

export function App() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route index element={<CatalogPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="*" element={<StatusMessage title="Page not found" linkToCatalog />} />
        </Routes>
      </main>
    </>
  );
}
