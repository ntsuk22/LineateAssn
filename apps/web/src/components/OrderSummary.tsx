import type { ReactNode } from 'react';
import { formatCents } from '../format';

interface OrderSummaryProps {
  amounts: { subtotalCents: number; shippingCents: number; totalCents: number };
  isUpdating?: boolean;
  children?: ReactNode;
}

export function OrderSummary({ amounts, isUpdating = false, children }: OrderSummaryProps) {
  return (
    <section
      aria-label="Order summary"
      aria-busy={isUpdating}
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      <dl className={`space-y-2 ${isUpdating ? 'opacity-50' : ''}`}>
        <SummaryRow label="Subtotal" value={formatCents(amounts.subtotalCents)} />
        <SummaryRow
          label="Shipping"
          value={amounts.shippingCents === 0 ? 'Free' : formatCents(amounts.shippingCents)}
        />
        <SummaryRow label="Total" value={formatCents(amounts.totalCents)} isTotal />
      </dl>
      {children && <div className="mt-4 space-y-3">{children}</div>}
    </section>
  );
}

interface SummaryRowProps {
  label: string;
  value: string;
  isTotal?: boolean;
}

function SummaryRow({ label, value, isTotal = false }: SummaryRowProps) {
  return (
    <div
      className={`flex justify-between ${isTotal ? 'border-t border-slate-200 pt-2 text-lg font-bold' : ''}`}
    >
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
