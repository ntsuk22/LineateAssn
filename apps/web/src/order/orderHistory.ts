const STORAGE_KEY = 'mini-shop-orders';
const MAX_ORDERS = 20;

/**
 * There is no login, so this browser remembers which orders it placed, newest first.
 * Only IDs are saved: names, addresses and current statuses stay on the server.
 */
export function loadOrderIds(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    // Broken JSON, or storage is blocked by the browser.
    return [];
  }
}

export function rememberOrder(id: string): void {
  // Reads the list again, because another tab may have added an order.
  const ids = [id, ...loadOrderIds().filter((savedId) => savedId !== id)].slice(0, MAX_ORDERS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage is full or blocked: the order exists, it is only missing from the list.
  }
}
