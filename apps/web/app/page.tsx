'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { request } from '@outcometrik/api';
import { useItemsQuery } from '@outcometrik/example';
import { useHealthQuery } from '@outcometrik/system';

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
            <h1 className="text-3xl font-semibold tracking-tight">
              Nx + Django + Next.js Monorepo
            </h1>
            <p className="text-muted-foreground text-sm">
              Minimal starter with Django REST Framework, Wireup DI, Next.js,
              TanStack Query, session auth, and Playwright E2E.
            </p>
          </div>

          <nav aria-label="Authentication" className="flex items-center gap-3 text-sm">
            {user ? (
              <>
                <span>Signed in as {user.username}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="border-border rounded-md border px-3 py-1.5"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="border-border rounded-md border px-3 py-1.5"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="bg-primary text-primary-foreground rounded-md px-3 py-1.5"
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </header>

        <section className="border-border rounded-lg border p-4">
          <h2 className="text-base font-medium">API health</h2>
          <p className="text-muted-foreground mt-1 text-sm">{health.message}</p>
        </section>

        <section className="border-border rounded-lg border p-4">
          <h2 className="text-base font-medium">Example module items</h2>
          {items.isPending && (
            <p className="text-muted-foreground mt-2 text-sm">Loading items…</p>
          )}
          {items.isError && (
            <p className="text-destructive mt-2 text-sm">
              Could not load example items. Start the API with{' '}
              <code className="font-mono">pnpm dev:api</code>.
            </p>
          )}
          {items.isSuccess && items.data.items.length === 0 && (
            <p className="text-muted-foreground mt-2 text-sm">No items yet.</p>
          )}
          {items.isSuccess && items.data.items.length > 0 && (
            <ul className="mt-3 space-y-2 text-sm">
              {items.data.items.map((item) => (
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
        </section>
      </main>
    </>
  );
}
