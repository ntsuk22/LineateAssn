import type { OrderStatus } from '../api/shopApi';

const labels: Record<OrderStatus, { text: string; style: string }> = {
  PENDING: { text: 'Waiting for payment', style: 'bg-amber-100 text-amber-900' },
  PAID: { text: 'Paid', style: 'bg-green-100 text-green-900' },
  CANCELLED: { text: 'Cancelled', style: 'bg-slate-200 text-slate-800' },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { text, style } = labels[status];
  return <span className={`rounded-full px-3 py-1 text-sm font-medium ${style}`}>{text}</span>;
}
