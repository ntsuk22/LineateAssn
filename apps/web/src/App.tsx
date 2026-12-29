import { ConnectionStatus } from './components/ConnectionStatus';

export function App() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-slate-900">
      <h1 className="text-3xl font-bold">Mini Shop</h1>
      <p className="mt-2 text-slate-600">The project is set up. The shop comes next.</p>
      <ConnectionStatus />
    </main>
  );
}
