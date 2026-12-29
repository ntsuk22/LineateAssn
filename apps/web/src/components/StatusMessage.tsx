import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface StatusMessageProps {
  title: string;
  children?: ReactNode;
  onRetry?: () => void;
  linkToCatalog?: boolean;
}

/** A centred message for empty, error and not-found states. */
export function StatusMessage({ title, children, onRetry, linkToCatalog }: StatusMessageProps) {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="mt-2 text-slate-600">{children}</div>
      <div className="mt-6">
        {onRetry && (
          <button type="button" className="button-primary" onClick={onRetry}>
            Try again
          </button>
        )}
        {linkToCatalog && (
          <Link to="/" className="button-primary">
            Browse products
          </Link>
        )}
      </div>
    </div>
  );
}
