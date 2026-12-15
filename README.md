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
```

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
publishes `:main` images and triggers the Portainer webhook. Images go out only
on a push to `main`, on the nightly `Docker Publish` schedule and on `v*.*.*`
tags — never on a push to a feature branch. Build and verify features locally
first.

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
bun run dev                 # web dev server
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
`insertscout_test`. `scripts/dev-services.sh` creates both in its Nix-native
Postgres; with `USE_DOCKER=1` they live in the Postgres container from
`docker-compose.dev.yml` instead.

## CI

GitHub Actions separates validation from builds:

- **Computational validation** — lint, typecheck, migration drift, unit and
  integration tests.
- **Biological validation** — the deterministic synthetic inference suite.
- **Validation gate** — the `quality` job requires every validation job.
- **Builds** — the application build and Docker images only run after the gate
  passes.

### Where CI runs

Every job runs on the repo-scoped self-hosted runner `plex-insertscout` on the
`plex` Proxmox VM (labels `self-hosted`, `linux`, `x64`, `insertscout-ci`), not
on GitHub-hosted `ubuntu-latest`. The host is provisioned by `knoxode/homelab-ag`
(`scripts/runner-bootstrap.sh`); it has Docker with buildx but no `sudo`, so a
workflow must never install system packages itself. The runner is persistent:
`$HOME` is the runner root and keeps `~/.bun`, `~/.local` and the workspace
between jobs.

What that means in practice:

- **The host provides the tools.** The bootstrap installs `gh`, `shellcheck`,
  `minimap2` and `samtools`; `curl` and `jq` come from the base image. The
  biology job fails with an explicit error when the alignment tools are missing,
  instead of skipping the suite and reporting green.
- **Job state is reset, not inherited.** `actions/checkout` still resets the
  workspace (`git clean -ffdx`), and job-level `env:` wins over a leftover
  `.env`.
- **Postgres runs as a service container on a port Docker picks.** 5432 already
  hosts the live database on plex, so the integration job derives
  `DATABASE_URL` and `DATABASE_URL_TEST` from
  `${{ job.services.postgres.ports['5432'] }}`.
- **Docker uses one shared daemon.** The buildx jobs use a fixed per-matrix
  builder name and remove the builder at the end of the job. Image layers are
  cached on the runner's disk in `~/.cache/buildx-cache/<scope>` (`mode=max`,
  scopes `web` and `worker`). Jobs that write the same scope are serialised by a
  `buildx-<scope>` concurrency group in both workflows, because the local
  exporter rewrites its index non-atomically. **No CI build contacts a registry
  for cache**: a ghcr.io auth timeout in the `cache-from` fallback failed the
  `web` build in run 49439413969 while its siblings passed, so the registry
  entry was removed from `ci.yml`. Only `docker-publish.yml` uses the ghcr cache
  (`ghcr.io/<repo>-buildcache:<scope>`): it writes it once a night and imports it
  only after a reachability probe, so a rebuilt runner can be warmed by a
  publish run. Nothing uses the GitHub Actions cache.
- **Caches live on the runner and are bounded there.** Dependencies come from
  the persistent Bun store in `~/.bun/install/cache`, evicted oldest-first to
  4 GiB on every job — size is the only policy, because Bun reuses entries by
  hardlink, which does not update their mtime, so an age rule would delete
  entries every job depends on. The buildx cache is bounded at 20 GiB before
  each build by evicting the largest scope through a container (buildkitd
  writes it as root, and `ghrunner` has no sudo); the job fails only if that
  prune itself fails. Both are plain directories under `$HOME`. A runner with a
  fresh `$HOME` therefore builds CI cold from Docker's own image store, which
  keeps the base images, until the next nightly publish repopulates the registry
  seed — that is the accepted cost of not depending on a remote cache. The
  measured effect of keeping both caches on the runner: validation jobs that
  took 200–280 s now finish in 16–39 s. A cold `$HOME` pays the old cost again
  until the caches refill, and its first Docker build is slow; later builds
  report `CACHED` for unchanged layers.

### While plex is down for maintenance

A push or pull request is not lost while the runner is offline: its run stays
`queued` and starts when the runner reconnects. Do not cancel it for that reason
and do not re-push to wake it.

```bash
gh run list --workflow=ci.yml --limit 10   # queued and running CI runs
gh run view <run-id>                       # including why a run is waiting
gh run watch <run-id>                      # follow it once plex is back
gh run rerun <run-id> --failed             # retry after a host fix
```

Inspect the runner service and its listener log on plex, and repair the host with
`scripts/runner-bootstrap.sh` from `knoxode/homelab-ag`. A push to `main`
publishes images and triggers the deploy; `Docker Publish` also publishes on its
nightly schedule and on `v*.*.*` tags, and cannot be started by hand, so a
missed scheduled run waits for the next night or the next release tag.

### Fork pull requests

Plex is a production host and the runner's user is in the host's `docker` group,
so nothing from outside this repository should ever execute there. Three layers
stand in the way, and they are not interchangeable.

1. **The job gate stops an ordinary fork PR.** Every self-hosted job in
   `.github/workflows/ci.yml` carries the same `if:`:

   ```yaml
   if: github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name == github.repository
   ```

   An outside pull request that does not touch workflows therefore schedules no
   job on plex at all.
2. **A fork PR that edits workflows is stopped by a repository setting.** A
   `pull_request` run executes *the pull request's own copy* of the workflow
   files, so a fork can rewrite `ci.yml` — or add another workflow with
   `runs-on: [self-hosted, insertscout-ci]` — and that copy decides what runs.
   The job gate cannot stop this, and the `lint` counter cannot see it either,
   because it only reads `ci.yml`. The control is **Actions → General → "Require
   approval for all outside collaborators"** (`all_external_contributors`). It is
   a hard prerequisite for running CI here, not an optional extra: if that
   setting is ever relaxed, a fork PR that edits workflows reaches plex as soon
   as someone approves the run.
3. **Code review is the tripwire for merges.** `.github/CODEOWNERS` requires a
   `@knoxode` review for `.github/workflows/` and `.github/actions/`. It stops a
   workflow-editing fork PR from *merging* unreviewed; it does not stop it being
   approved and run.

Operational rules:

- **Reject, never approve, a fork PR that touches `.github/workflows/`.**
  Approving the run does not rescue it — the gates are still false, so the run is
  all-skipped — but approval is what schedules it on plex in the first place.
- **Never merge a fork PR.** Its "Validation gate" check reports *skipped*, and
  GitHub counts a skipped required check as passing, so the `Protect Main`
  ruleset does not block the merge — while a merge to `main` publishes images and
  fires the deploy. Validate a fork contribution by cherry-picking it onto a
  branch in this repository and opening the pull request here.

The runner is repo-scoped (`plex-insertscout`): it only accepts jobs from this
repository. Its `insertscout-ci` label is not a filter — a job that asks for
`self-hosted` alone still matches this runner, so labels keep nothing out.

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
the stack webhook for an immediate update.

**The datastores are not part of this stack.** Postgres and Valkey are provided
by the shared `swarm-db` stack on the external `db_internal` overlay
(`postgres:5432` and `valkey:6379`, services `swarm-db_postgres` and
`swarm-db_valkey` on plex). `web`, `worker` and `migrate` join that network and
address the shared hosts by name: `DATABASE_URL` is built from the
`POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` variables of the Portainer
stack environment, and Redis uses `REDIS_PASSWORD` against `valkey`. No new
variables are required. The shared Postgres database is `locatdna-db`, owned by
role `shaiikura`; Valkey serves DB index 0, and the app sets no database index,
so every consumer on that server shares index 0. `db_internal` is declared
`external: true`, so the `swarm-db` stack must already be deployed on plex
before this stack starts. The former per-stack `db` and `redis` services, their
`/opt/locatdna-dev-db` and `/opt/locatdna-dev-redis` bind mounts and their host
ports are gone, so a redeploy can no longer revert the app to local databases.

The `migrate` service is defined with 0 replicas so a one-shot task cannot make
the Portainer deployment look failed. Scale it to 1 when you want to run it, or
use the pre-deploy command; Docker Swarm does not order it after the database:

```bash
docker run --rm --network db_internal \
  -e DATABASE_URL="postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}" \
  ghcr.io/knoxode/insertscout-migrate:main
```

### Automated deploy from CI

The `deploy` job in `.github/workflows/ci.yml` runs after the Docker images are
published on `main`. It resolves the `insertscout` webhook from Infisical
at `/deploy` under the `INSERTSCOUT` key using the `backup` identity (the former `ci-deploy` identity was merged into it), then
calls it with `?pull=true` so Portainer pulls the new `:main` images and
redeploys the stack.

The webhook URL is resolved at run time from Infisical, so the job makes no
assumption about where it runs; it now runs on the plex runner and calls the
webhook from inside the homelab network.

If the Infisical credentials are not configured, the deploy job fails rather
than silently leaving the stack on an old image.

The web image runs on `node:24-slim`. The worker image also installs
`samtools`, `minimap2`, `tabix`, `bamtools`, and `gff3sort`.
