# Nx + Django + Next.js Template

A standalone modular monorepo template extracted from our production architecture, keeping the reusable libraries and conventions while removing application-specific domain code.

## Stack

- **Monorepo**: Nx + pnpm workspaces
- **Backend**: Django 5.2, Django REST Framework, Wireup DI, Celery + Valkey, PostgreSQL, OpenTelemetry, Ruff, Pytest
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (strict), TanStack Query, Tailwind CSS v4, shadcn/ui, Vitest, Playwright

## Repository structure

```text
apps/
  api/                    # Django + DRF + Wireup + Celery host application
    config/               # Settings, URLs, Wireup DI, telemetry, cache, safe exception handler
    health/               # /api/health/ readiness endpoint
    jobs/                 # Generic async job outbox / replay / backfill framework
  web/                    # Next.js App Router host application
  observe-perf/           # Reusable performance observability tooling
libs/
  generics/perf/          # Shared Python performance helpers
  modules/
    example/              # Starter Django + DRF + Wireup domain module boilerplate
  ui/
    core/                 # Shared shadcn/ui primitives and design tokens (@outcometrik/ui)
    api/                  # Shared transport client and normalized errors (@outcometrik/api)
    modules/
      system/             # System module (health query)
      example/            # Starter frontend feature module boilerplate
infra/
  compose*.yaml           # Local Postgres, Valkey, and observability Compose stacks
  postgres/               # Postgres init scripts and docs
  observability/          # Prometheus, Grafana, Loki, Tempo, OTel configs
  scripts/                # Backup, restore, migration lint, and CI helpers
tools/                    # Dev environment and API management scripts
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

# 4. Start dev servers (in separate terminals)
pnpm dev:api
pnpm dev:web
```

## Creating a new project from this template

1. Search and replace `@outcometrik/` if you want a custom npm scope (in `package.json`, `tsconfig.base.json`, `apps/web/`, and `libs/ui/`).
2. Replace `libs/modules/example` and `libs/ui/modules/example` with your domain modules following [docs/CODE_STYLE.md](docs/CODE_STYLE.md).
3. Copy `.env.example` to `.env` and update secrets before deploying.
4. Push to a new GitHub repository and enable **Template repository** in repository settings if desired.
