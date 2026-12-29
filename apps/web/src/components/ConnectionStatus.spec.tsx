import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConnectionStatus } from './ConnectionStatus';

describe('ConnectionStatus', () => {
  it('shows that the API and database are connected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ status: 'ok', database: 'up' })),
    );
    render(<ConnectionStatus />);

    expect(await screen.findAllByText('Connected')).toHaveLength(2);
  });

  it('shows a database problem separately from an API problem', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(Response.json({ status: 'error', database: 'down' }, { status: 503 })),
    );
    render(<ConnectionStatus />);

    expect(await screen.findByText('Connected')).toBeTruthy();
    expect(screen.getByText('Not connected')).toBeTruthy();
  });

  it('shows that the API is not reachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<ConnectionStatus />);

    expect(await screen.findByText('Not connected')).toBeTruthy();
    expect(screen.getByText('Unknown')).toBeTruthy();
  });
});
