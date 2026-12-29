# Nx + Django + Next.js Template

A standalone modular monorepo template keeping the reusable libraries and conventions (Nx, Django REST Framework, Wireup DI, Celery, Next.js, TanStack Query, Playwright E2E) while removing application-specific domain code.

## Stack

- **Monorepo**: Nx + pnpm workspaces
- **Backend**: Django 5.2, Django REST Framework, Wireup DI, Celery + Valkey, PostgreSQL, OpenTelemetry, Ruff, Pytest
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (strict), AdminCN Free (shadcn/ui + Base UI + Tailwind CSS v4), TanStack Query, Vitest, Playwright E2E

## Repository structure

```text
apps/
  api/                    # Django + DRF + Wireup + Celery host application
    auth_api/             # Basic session auth (/api/auth/{session,login,register,logout}/)
    config/               # Settings, URLs, Wireup DI, telemetry, cache, safe exception handler
    health/               # /api/health/ readiness endpoint
    jobs/                 # Generic async job outbox / replay / backfill framework
  web/                    # Next.js App Router host application (/, /login, /register)
    e2e/                  # Playwright E2E specs (home, auth)
libs/
  generics/perf/          # Shared Python performance helpers
  modules/
    example/              # Starter Django + DRF + Wireup domain module boilerplate
  ui/
    core/                 # Shared UI primitives & design tokens (@app/ui) — ready to replace
    api/                  # Shared transport client and normalized errors (@app/api)
    modules/
      system/             # System module (health query)
      example/            # Starter frontend feature module boilerplate
infra/
  compose*.yaml           # Local Postgres, Valkey, and observability Compose stacks
  postgres/               # Postgres init scripts and docs
  observability/          # Prometheus, Grafana, Loki, Tempo, OTel configs
  scripts/                # Backup, restore, migration lint, and CI helpers
tools/
  auth-e2e-server.py      # Disposable SQLite API server for Playwright E2E
  *.sh                    # Dev environment and API management scripts
docs/
  CODE_STYLE.md           # Canonical frontend module & React conventions
  runbooks/               # Operational runbooks
```

## Quick start

```sh
# 1. Install JS dependencies and regenerate lockfile
pnpm install

# 2. Sync Python API dependencies
pnpm prepare:api

# 3. Run checks
pnpm nx run ui-system:test
pnpm nx run ui-example:test
pnpm nx run web:typecheck
pnpm nx run api:test
pnpm nx run web:e2e

# 4. Start dev servers (in separate terminals)
pnpm dev:api
pnpm dev:web
```

## Notes

- The starter pages (`/`, `/login`, `/register`) intentionally use lightweight semantic HTML + utility classes so you can drop in your new component system cleanly.
- Search and replace `@app/` (and `app_perf` / `APP`) with your project's name when creating a new repo from this template.
- Replace `libs/modules/example` and `libs/ui/modules/example` with your domain modules following [docs/CODE_STYLE.md](docs/CODE_STYLE.md).
- Copy `.env.example` to `.env` and update secrets before deploying.
