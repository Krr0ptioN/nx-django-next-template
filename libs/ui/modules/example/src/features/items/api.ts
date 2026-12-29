import { ApiError, request } from '@outcometrik/api';
import type { ExampleItemsResponse } from './types';

function isExampleItem(value: unknown): value is { id: string; title: string } {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' && typeof candidate.title === 'string'
  );
}

export async function getItems(
  signal?: AbortSignal,
): Promise<ExampleItemsResponse> {
  const data = await request<unknown>('/api/v1/example/items/', { signal });
  if (
    !data ||
    typeof data !== 'object' ||
    !Array.isArray((data as Record<string, unknown>).items) ||
    !(data as { items: unknown[] }).items.every(isExampleItem)
  ) {
    throw new ApiError('unexpected', 200);
  }
  return { items: (data as ExampleItemsResponse).items };
}
