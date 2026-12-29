import { afterEach, describe, expect, it, vi } from 'vitest';
import { getItems } from './api';

describe('getItems', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns validated starter items', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ items: [{ id: '1', title: 'Starter item' }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(getItems()).resolves.toEqual({
      items: [{ id: '1', title: 'Starter item' }],
    });
  });
});
