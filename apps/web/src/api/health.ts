export interface Health {
  api: 'up' | 'down';
  database: 'up' | 'down' | 'unknown';
}

/** Never throws: an unreachable API is a normal result for a status check. */
export async function fetchHealth(signal?: AbortSignal): Promise<Health> {
  try {
    const response = await fetch('/api/health', { signal });
    const body = (await response.json()) as { database?: unknown };
    if (body.database === 'up' || body.database === 'down') {
      return { api: 'up', database: body.database };
    }
  } catch {
    // Network failure, or the proxy answered with something that is not JSON.
  }
  return { api: 'down', database: 'unknown' };
}
