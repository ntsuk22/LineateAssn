import { useGetProductsQuery } from '../api/shopApi';
import { StatusMessage } from '../components/StatusMessage';
import { ProductCard } from './ProductCard';

export function CatalogPage() {
  const { data: products, isError, refetch } = useGetProductsQuery();

  if (products) {
    return (
      <>
        <h1 className="text-2xl font-bold">Products</h1>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </ul>
        {products.length === 0 && <p className="text-slate-600">There are no products yet.</p>}
      </>
    );
  }

  if (isError) {
    return (
      <StatusMessage title="Products could not be loaded" onRetry={() => void refetch()}>
        Please check your connection.
      </StatusMessage>
    );
  }

  return <p role="status">Loading products…</p>;
}
