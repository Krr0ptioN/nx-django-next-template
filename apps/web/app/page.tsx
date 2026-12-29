'use client';

import { useItemsQuery } from '@outcometrik/example';
import { useHealthQuery } from '@outcometrik/system';
import { Badge, Card, CardContent, CardHeader, CardTitle, QueryState } from '@outcometrik/ui';

export default function HomePage() {
  const health = useHealthQuery();
  const items = useItemsQuery();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-16">
      <header className="flex flex-col gap-2">
        <Badge variant="outline" className="w-fit">
          Starter Template
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Nx + Django + Next.js Monorepo
        </h1>
        <p className="text-muted-foreground text-sm">
          Modular architecture with Django REST Framework, Wireup DI, Celery,
          Next.js, TanStack Query, and shared shadcn/ui primitives.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>API health</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{health.message}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Example module items</CardTitle>
        </CardHeader>
        <CardContent>
          <QueryState
            query={items}
            empty={items.data?.items.length === 0}
          >
            <QueryState.Loading>
              <p className="text-muted-foreground text-sm">Loading items…</p>
            </QueryState.Loading>
            <QueryState.Error>
              <p className="text-destructive text-sm">
                Could not load example items. Start the API with{' '}
                <code className="font-mono">pnpm dev:api</code>.
              </p>
            </QueryState.Error>
            <QueryState.Empty>
              <p className="text-muted-foreground text-sm">No items yet.</p>
            </QueryState.Empty>
            <QueryState.Success>
              {(data) => (
                <ul className="space-y-2 text-sm">
                  {data.items.map((item) => (
                    <li
                      key={item.id}
                      className="border-border flex items-center justify-between rounded-md border px-3 py-2"
                    >
                      <span>{item.title}</span>
                      <code className="text-muted-foreground font-mono text-xs">
                        {item.id}
                      </code>
                    </li>
                  ))}
                </ul>
              )}
            </QueryState.Success>
          </QueryState>
        </CardContent>
      </Card>
    </main>
  );
}
