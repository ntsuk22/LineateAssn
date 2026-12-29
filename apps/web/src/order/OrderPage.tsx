import { Link, useParams } from 'react-router';
import { getApiError } from '../api/apiError';
import { useCancelOrderMutation, useGetOrderQuery, usePayOrderMutation } from '../api/shopApi';
import { ErrorAlert } from '../components/ErrorAlert';
import { OrderSummary } from '../components/OrderSummary';
import { StatusMessage } from '../components/StatusMessage';
import { formatCents, formatDate } from '../format';
import { StatusBadge } from './StatusBadge';

export function OrderPage() {
  const { orderId = '' } = useParams();
  const { data: order, error, refetch } = useGetOrderQuery(orderId);
  const [payOrder, payment] = usePayOrderMutation();
  const [cancelOrder, cancellation] = useCancelOrderMutation();

  if (!order) {
    const code = getApiError(error)?.code;
    if (code === 'ORDER_NOT_FOUND' || code === 'BAD_REQUEST') {
      return <StatusMessage title="Order not found" linkToCatalog />;
    }
    if (error) {
      return (
        <StatusMessage title="The order could not be loaded" onRetry={() => void refetch()}>
          Please check your connection.
        </StatusMessage>
      );
    }
    return <p role="status">Loading your order…</p>;
  }

  const isChanging = payment.isLoading || cancellation.isLoading;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Your order</h1>
        <span role="status">
          <StatusBadge status={order.status} />
        </span>
      </div>
      <p className="mt-1 text-sm break-all text-slate-600">
        Order number {order.id}, placed {formatDate(order.createdAt)}
      </p>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="rounded-xl border border-slate-200 bg-white">
          <ul className="divide-y divide-slate-200">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-4 p-4">
                <div>
                  <h2 className="font-semibold">{item.name}</h2>
                  <p className="text-sm text-slate-600">
                    {item.quantity} × {formatCents(item.unitPriceCents)}
                  </p>
                </div>
                <span className="font-semibold">{formatCents(item.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <address className="border-t border-slate-200 p-4 text-sm break-words text-slate-600 not-italic">
            <p className="font-semibold text-slate-900">Ship to</p>
            <p>{order.customerName}</p>
            <p>{order.shippingAddress}</p>
            <p>{order.customerEmail}</p>
          </address>
        </div>
        <OrderSummary amounts={order}>
          {(payment.isError || cancellation.isError) && (
            <ErrorAlert>
              The order could not be changed. Its current status is shown above.
            </ErrorAlert>
          )}
          {order.status === 'PENDING' && (
            <>
              <button
                type="button"
                className="button-primary w-full"
                disabled={isChanging}
                onClick={() => void payOrder(order.id)}
              >
                Pay now
              </button>
              <button
                type="button"
                className="button-secondary w-full"
                disabled={isChanging}
                onClick={() => void cancelOrder(order.id)}
              >
                Cancel order
              </button>
              <p className="text-center text-xs text-slate-600">
                This is a demo. No real payment is made.
              </p>
            </>
          )}
          {order.status !== 'PENDING' && (
            <Link to="/" className="button-secondary w-full">
              Continue shopping
            </Link>
          )}
        </OrderSummary>
      </div>
    </>
  );
}
