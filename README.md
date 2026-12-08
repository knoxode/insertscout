# InsertScout

InsertScout identifies where a T-DNA construct was inserted in a plant genome
from sequencing reads, with a web UI for uploads, analysis tracking, and
genome-browser visualisation.

## Architecture

| Path | Purpose |
|---|---|
| `apps/web` | Next.js UI, auth, HTTP API |
| `apps/worker` | BullMQ worker and bioinformatics pipelines |
| `packages/core` | Application use cases and read models |
| `packages/db` | Drizzle schema, queries, and operations |
| `packages/storage` | Local/S3-compatible file storage |
| `packages/queue` | BullMQ queues and Redis connection |
| `tests` | Integration test data and helpers |
| `docs` | Design notes, including [insertion inference](docs/insertion-inference.md) and [logging](docs/logging.md) |

The project uses **Bun** for package management and local dev scripts, with
**Node.js 24** as the production runtime for the web app and worker.

## Prerequisites

- Nix with flakes and direnv (recommended). The dev shell provides Bun,
  Node.js 24, Postgres 17, Redis and the bioinformatics tools.
- `openssl`.
- Docker is **not** required. It is an explicit fallback only.

## Development quickstart

```bash
direnv allow          # or: nix develop

# Starts local Postgres + Redis, creates .env, generates secrets,
# runs migrations and seeds the admin user
./scripts/bootstrap-dev.sh

# Full stack (web + worker)
bun run dev

# Focused loops: the counterpart still runs locally so jobs and uploads work
bun run dev:web       # web in the foreground, worker in the background
bun run dev:worker    # worker in the foreground, web in the background

# UI-only loop: no worker, no Redis/BullMQ
bun run dev:ui
```

For layout, styling or component work, use `bun run dev:ui` and start only
Postgres if the route reads data (`./scripts/dev-services.sh start postgres`).
Do not start the full stack for visual-only checks.

Open <http://localhost:3000>.

### Visual review

For layout, styling or navigation changes, use the review preview instead of a
bare dev server:

```bash
./scripts/dev-preview.sh
```

It refuses a non-local database/Redis, runs the bootstrap, seeds the synthetic
demo data, and starts both the web and worker processes. Log in at
<http://localhost:3000/auth/login> with `dev@insertscout.local` /
`dev-password`.

### Background processes

Background service output goes to `.dev/web.log` and `.dev/worker.log`.
Add `--no-other` when you want two terminals and no automatic counterpart:

```bash
./scripts/dev.sh web --no-other
./scripts/dev.sh worker --no-other
```

`dev:web:only` and `dev:worker:only` are equivalent for shell scripts.

### Local services

Development dependencies run as ordinary local processes from the Nix dev
shell, not containers. State lives in `.dev/` (gitignored):

```bash
./scripts/dev-services.sh start     # Postgres + Redis
./scripts/dev-services.sh start postgres  # Postgres only (UI checks)
./scripts/dev-services.sh status
./scripts/dev-services.sh logs
./scripts/dev-services.sh stop
```

Ports default to 5432 and 6379; override with `POSTGRES_PORT` and `REDIS_PORT`.
`bootstrap-dev.sh` rewrites `DATABASE_URL`, `REDIS_*`, `STORAGE_LOC` and
`LOG_FILE` in `.env` to local values, so `.env` is the single source of truth.

### Environment safety

Development must never touch production. Two independent guards enforce this:

- `scripts/check-dev-env.sh` runs before `dev`, migrations, seeds and
  integration tests.
- `packages/db` and `packages/queue` refuse non-loopback hosts when
  `NODE_ENV` is not `production`.

If you genuinely need a throwaway remote database, set
`ALLOW_REMOTE_DEV_DB=1` for that command only. Never set it in `.env`.

### Without Nix

Install Node.js 24, Bun 1.4, Postgres 17 and Redis, then run
`./scripts/bootstrap-dev.sh`; it uses those binaries and the same local
scripts. Docker is the last resort:

```bash
USE_DOCKER=1 ./scripts/bootstrap-dev.sh
```

## Release policy

Do not merge to `main` or deploy to production without explicit approval from
the developer you are working with. `main` is the deploy branch: a merge
publishes `:main` images and triggers the Portainer webhook. Build and verify
features locally first.

### Registering in development

Leave `RESEND_API_KEY` blank. When you register, the verification link is
printed in the terminal running `bun run dev`:

```
[dev email]
To: you@example.com
Subject: Verify your email address
Verification URL: http://localhost:3000/api/auth/verify-email?...
```

Open that URL, then log in. The same applies to password-reset links.

### Social login

GitHub and Google buttons appear only when their client ID and secret are set
in `.env`. Use these local callback URLs when creating development OAuth apps:

- GitHub: `http://localhost:3000/api/auth/callback/github`
- Google: `http://localhost:3000/api/auth/callback/google`

Leave them blank to use email/password only.

## Demo data

For local UI and workflow testing, seed a deterministic synthetic dataset:

```bash
bun run db:seed:dev-data
```

This creates:

- a small synthetic genome and GFF3 annotation,
- a synthetic T-DNA plasmid using real left/right border sequences,
- draft, running, and completed demo projects,
- synthetic FASTQ samples and completed job artifacts.

The seed is idempotent and writes generated files under `STORAGE_LOC`
(`storage/` by default), which is gitignored. It does not add binaries or
database dumps to git.

Synthetic data is for exercising the app, not for validating biology. Real
reference genomes and reads should be downloaded on demand into gitignored
paths; a checksum-verified fetch script is planned.

The synthetic annotation starts as `PENDING`. The worker indexes it with
`gff3sort` and GenomeTools (`gt`), which are included in both the Nix dev
shell and the Docker worker image.

## Useful commands

```bash
bun run dev                 # web + worker dev servers
bun run dev:ui              # web UI only, no worker
bun run dev:worker          # worker dev server
bun run dev:services        # start Postgres + Redis
bun run dev:services:down   # stop Postgres + Redis
bun run dev:services:logs   # follow service logs

bun run build               # build packages, web, and worker
bun run db:migrate          # apply Drizzle migrations
bun run db:stamp-baseline   # mark an existing push-created DB as baselined
bun run db:push             # apply current schema directly (escape hatch)
bun run db:push:test        # apply migrations to the test database
bun run db:generate         # generate a new Drizzle migration
bun run db:seed:dev         # create the development user
bun run db:seed:dev-data    # create synthetic demo references and projects
```

The Drizzle history is squashed into `packages/db/drizzle/0000_initial_baseline.sql`.
Fresh databases are created with `db:migrate`. Databases that were previously
created with `db:push` can be marked as already baselined with
`db:stamp-baseline`; `bootstrap-dev.sh` does this automatically before
migrating.

The development database is `insertscout`; the automated-test database is
`insertscout_test`. Both live in the Postgres container from
`docker-compose.dev.yml`.

## CI

GitHub Actions separates validation from builds:

- **Computational validation** — lint, typecheck, migration drift, unit and
  integration tests.
- **Biological validation** — the deterministic synthetic inference suite.
- **Validation gate** — the `quality` job requires every validation job.
- **Builds** — the application build and Docker images only run after the gate
  passes.

Dependencies are cached from `bun.lock`, alignment tools and Next.js build
output are cached, and Docker layers use the GitHub Actions cache.

## Roles

Roles are additive in `user.roles` (for example `['admin', 'developer']`).
The legacy `user.role` column remains as the primary value for compatibility.
Admins can access admin tools; developers can replay onboarding. Admin no
longer implies developer.

## Environment

Copy `.env.example` to `.env`, or let `bootstrap-dev.sh` do it. The important
variables are:

- `DATABASE_URL` and `DATABASE_URL_TEST`
- `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET`
- `PUBLIC_API_BASE`
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- `STORAGE_LOC`
- `RESEND_API_KEY` (optional in development)
- `WORKER_WEBHOOK_TOKEN`
- `GITHUB_*` / `GOOGLE_*` (optional)

## Docker images

```bash
docker build -f apps/web/Dockerfile -t insertscout-web .
docker build -f apps/worker/Dockerfile -t insertscout-worker .
docker build -f apps/web/Dockerfile --target migrate -t insertscout-migrate .
```

## Production deployment

`docker-compose.prod.yml` is the live `insertscout` stack. It is a Portainer
Git-based stack tracking this file on `main`; the repository compose file is
the source of truth. The stack has no polling interval; the CI deploy job calls
the stack webhook for an immediate update. The old `locatdna-dev-db` stack has
been retired.

The `migrate` service is defined with 0 replicas so a one-shot task cannot make
the Portainer deployment look failed. Scale it to 1 when you want to run it, or
use the pre-deploy command; Docker Swarm does not order it after the database:

```bash
docker run --rm --network insertscout_locatdna_internal \
  -e DATABASE_URL="postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}" \
  ghcr.io/knoxode/insertscout-migrate:main
```

### Automated deploy from CI

The `deploy` job in `.github/workflows/ci.yml` runs after the Docker images are
published on `main`. It resolves the `insertscout` webhook from Infisical
at `/deploy` under the `INSERTSCOUT` key using the `backup` identity (the former `ci-deploy` identity was merged into it), then
calls it with `?pull=true` so Portainer pulls the new `:main` images and
redeploys the stack.

The webhook is reachable from GitHub-hosted runners through the restricted
`hooks.tha.haus` route. No GitHub Actions webhook secret is used.

If the Infisical credentials are not configured, the deploy job fails rather
than silently leaving the stack on an old image.

The web image runs on `node:24-slim`. The worker image also installs
`samtools`, `minimap2`, `tabix`, `bamtools`, and `gff3sort`.
