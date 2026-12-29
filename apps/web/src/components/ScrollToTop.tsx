import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Without a full page load, the browser would keep the scroll position of the previous page. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // The braces matter: newer browsers return a promise here, and an effect must not return one.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
