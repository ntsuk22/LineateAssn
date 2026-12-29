import { useEffect, useState } from 'react';
import { fetchHealth, type Health } from '../api/health';

const labels = { up: 'Connected', down: 'Not connected', unknown: 'Unknown' };
const colors = { up: 'text-green-700', down: 'text-red-700', unknown: 'text-slate-500' };

export function ConnectionStatus() {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchHealth(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setHealth(result);
      }
    });
    return () => controller.abort();
  }, []);

  if (!health) {
    return <p className="mt-8 text-slate-500">Checking connection…</p>;
  }

  return (
    <dl className="mt-8 divide-y divide-slate-200 rounded-lg border border-slate-200">
      <StatusRow name="API" state={health.api} />
      <StatusRow name="Database" state={health.database} />
    </dl>
  );
}

function StatusRow({ name, state }: { name: string; state: keyof typeof labels }) {
  return (
    <div className="flex justify-between px-4 py-3">
      <dt>{name}</dt>
      <dd className={`font-medium ${colors[state]}`}>{labels[state]}</dd>
    </div>
  );
}
