import { Link } from 'react-router';
import { selectCartCount } from '../cart/cartSlice';
import { useAppSelector } from '../store';

export function Header() {
  const count = useAppSelector(selectCartCount);

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold">
          Mini Shop
        </Link>
        <div className="flex gap-6 font-medium">
          <Link to="/orders" className="hover:text-indigo-700">
            My orders
          </Link>
          <Link to="/cart" className="hover:text-indigo-700">
            Cart <span aria-live="polite">({count})</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
