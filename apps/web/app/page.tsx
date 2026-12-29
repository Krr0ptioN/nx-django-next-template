'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { request } from '@outcometrik/api';
import { useItemsQuery } from '@outcometrik/example';
import { useHealthQuery } from '@outcometrik/system';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  QueryState,
  StatusDot,
  ThemeToggle,
} from '@outcometrik/ui';

interface SessionUser {
  id: number;
  username: string;
  email: string;
}

export default function HomePage() {
  const health = useHealthQuery();
  const items = useItemsQuery();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let active = true;
    request<{ user: SessionUser | null }>('/api/auth/session/')
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    await request('/api/auth/logout/', { method: 'POST' });
    setUser(null);
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-black focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-16 focus:outline-none"
      >
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <Badge variant="outline">Starter Template</Badge>
            <h1 className="text-3xl font-semibold tracking-tight">
              Nx + Django + Next.js Monorepo
            </h1>
            <p className="text-muted-foreground text-sm">
              Minimal starter with Django REST Framework, Wireup DI, Next.js,
              TanStack Query, shadcn/ui, session auth, and Playwright E2E.
            </p>
          </div>

          <nav
            aria-label="Authentication"
            className="flex items-center gap-2 text-sm"
          >
            <ThemeToggle />
            {user ? (
              <>
                <span className="text-muted-foreground">
                  Signed in as {user.username}
                </span>
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/register">Register</Link>
                </Button>
              </>
            )}
          </nav>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>API health</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <StatusDot
              variant={
                health.isError
                  ? 'danger'
                  : health.data?.status === 'ok'
                    ? 'success'
                    : 'neutral'
              }
              label={health.message}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Example module items</CardTitle>
          </CardHeader>
          <CardContent>
            <QueryState
              query={items}
              isEmpty={(data) => data.items.length === 0}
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
              <QueryState.Ready>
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
              </QueryState.Ready>
            </QueryState>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
