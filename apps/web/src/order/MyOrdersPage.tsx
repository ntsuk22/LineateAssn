import { useState } from 'react';
import { Link } from 'react-router';
import { getApiError } from '../api/apiError';
import { useGetOrderQuery } from '../api/shopApi';
import { StatusMessage } from '../components/StatusMessage';
import { formatCents, formatDate } from '../format';
import { loadOrderIds } from './orderHistory';
import { StatusBadge } from './StatusBadge';

export function MyOrdersPage() {
  const [orderIds] = useState(loadOrderIds);

  if (orderIds.length === 0) {
    return (
      <StatusMessage title="You have no orders yet" linkToCatalog>
        Orders you place in this browser will appear here.
      </StatusMessage>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold">My orders</h1>
      <p className="mt-1 text-sm text-slate-600">The latest orders placed in this browser.</p>
      <ul className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {orderIds.map((id) => (
          <li key={id}>
            <OrderRow id={id} />
          </li>
        ))}
      </ul>
    </>
  );
}

function OrderRow({ id }: { id: string }) {
  const { data: order, error } = useGetOrderQuery(id);

  if (!order) {
    const isMissing = getApiError(error)?.code === 'ORDER_NOT_FOUND';
    return (
      <p className="p-4 text-slate-600">
        {!error && 'Loading order…'}
        {error && (isMissing ? 'This order no longer exists.' : 'This order could not be loaded.')}
      </p>
    );
  }

  return (
    <Link
      to={`/orders/${id}`}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 hover:bg-slate-50"
    >
      <span className="grow basis-60">
        <span className="block font-semibold">
          {order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}
        </span>
        <span className="text-sm text-slate-600">{formatDate(order.createdAt)}</span>
      </span>
      <StatusBadge status={order.status} />
      <span className="font-semibold">{formatCents(order.totalCents)}</span>
    </Link>
  );
}
