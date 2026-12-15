# AGENTS.md

InsertScout identifies where a T-DNA construct inserted in a plant genome.
This file is for agents and human contributors working in the repository.

## Commands (run from the repo root)

- Install: `bun install`
- Full stack: `bun run dev`; focused: `bun run dev:web` or `bun run dev:worker`
- UI only: `bun run dev:ui` (Next only, no worker)
- Lint/format/typecheck: `bun run lint`, `bun run format`, `bun run typecheck`
- Unit tests: `bun run test`; one file: `bun test tests/unit/<file>.test.ts`
- Integration tests: `bun run test:integration`
- Biological validation: `bun run test:biology:strict`
- Production build: `bun run build`
- Migrations: `bun run db:generate`, review the SQL, then `bun run db:migrate`

Run the narrowest checks that cover the change before calling it done. UI
changes also need `./scripts/visual-check.sh`.

## Context and task discipline

- Use the todo list for any task with three or more steps. Keep exactly one
  item in progress and update it after each step, not only at the end.
- After compaction, a long tool run, or a subagent hand-off, re-read the todo
  list; rebuild it from the summary if it is missing. Keep the active plan and
  decisions on the issue/PR so a fresh session can resume.
- Prefer `execute`/Code Mode for batched MCP calls and `explore` subagents for
  broad searches. Keep raw output out of the main context.

## Task tracking

Work is tracked in the **insertscout** project:
<https://github.com/users/knoxode/projects/4>.

- Read the board before starting an open-ended task; pick `agent-ready` Todo
  items (or what you were asked to do), set them to In Progress, and move them
  to Done when the PR merges.
- File follow-up work as an issue, not as a chat-only TODO or a code comment.
- Use `needs-investigation` when a decision is needed before implementation,
  and `needs-approval` before merge or deploy. Cross-repo board:
  <https://github.com/users/knoxode/projects/1>.

## Work order

Pick work from the board in this order:

1. **Priority** first: P0 → P1 → P2.
2. **Effort** second, smallest first: S → M → L.
3. An explicit request from the working developer overrides this order.

One branch and one PR per coherent change set; do not split work solely
because it is small.

## Stack and layout

Bun 1.4 + Node.js 24; Next.js 16 App Router, React 19, TypeScript strict;
Drizzle/Postgres; BullMQ/Redis; Tailwind 4. Use Bun, never npm or yarn.

`apps/web` (UI, auth, API) and `apps/worker` (pipelines); `packages/core`
(use cases, read models, formatting), `db`, `storage`, `queue`, `logger`;
`tests` and `docs` at the root.

## Code conventions

- Formatting lives in `@insertscout/core/format/*` and domain vocabulary in
  `@insertscout/core/domain/vocabulary.ts`. Put new formatting, status labels
  and role/provenance mappings there, not in page components.
- Tailwind presentation mappings belong in
  `apps/web/src/lib/presentation/status.ts`.
- Logging goes through `@insertscout/logger`; the admin viewer reads Loki in
  production and `LOG_FILE` locally (`docs/logging.md`). Keep secrets out of
  logs and add redaction paths for new sensitive fields.

## Boundaries

- Never edit generated output (`.next/`, `dist/`, `result*`) or the squashed
  Drizzle baseline by hand; generate and review a migration. Never commit
  `.env*`, credentials or stored data; local state stays in `.dev/`, `storage/`,
  `.logs/`.
- Ask before adding a dependency, changing CI/deploy, or changing the schema
  outside the scoped migration. Keep this root file as the index; package rules
  live in the nearest nested `AGENTS.md`, and the closest file wins.

## Visual review gate

Changes that affect layout, styling, navigation or user-visible content need a
human visual check before merge.

1. Add `needs-visual-review` and leave the PR open.
2. Start `./scripts/dev-preview.sh`; post the URL, credentials and routes, plus
   desktop/mobile evidence from `./scripts/visual-check.sh <route> --name <slug>`
   and `.dev/visual/<slug>/report.json`.
3. Wait for an explicit approve/request-changes/deny comment, then add
   `visual-approved` or `visual-changes-requested`. Do not merge on green CI
   alone; `needs-approval` still applies to production changes.

## Change size and batching

Group related fixes that touch the same screen, feature or subsystem into one
branch and PR; add commits instead of opening a PR per small fix. Split only
when changes are independently revertible/reviewable or need separate visual
review, so the CI/build matrix stays at one run.

## CI runs on the plex runner

Workflows run on the repo-scoped self-hosted runner `plex-insertscout` on
`plex`, not on `ubuntu-latest`, so CI waits while plex is down; do not cancel a
queued run for that reason. Plex is a production host and `ghrunner` is in its
`docker` group, so outside code is kept off it in layers: every self-hosted job
is gated on `github.event.pull_request.head.repo.full_name ==
github.repository`, which stops an ordinary fork PR; the repository setting
"Require approval for all outside collaborators" (`all_external_contributors`)
is a **hard prerequisite**, because a `pull_request` run executes the pull
request's own workflow files and a fork can point them at the runner; and
`.github/CODEOWNERS` requires a `@knoxode` review for workflow and action
changes. Reject — never approve — a fork PR that touches `.github/workflows/`,
and never merge any fork PR: its "Validation gate" is *skipped*, GitHub counts a
skipped required check as passing, so `Protect Main` will not block the merge
while merging to `main` publishes images and deploys. Validate a fork by
cherry-picking it onto a branch in this repository. The bootstrap installs `gh`,
`shellcheck`, `minimap2` and `samtools` (base image: `curl`, `jq`, Docker) and
`ghrunner` has no `sudo`, so a workflow must not install system packages: change
`knoxode/homelab-ag` `scripts/runner-bootstrap.sh` instead. `README.md` ("Where
CI runs", "Fork pull requests") covers how to inspect and rerun a run.

## Production is gated

`main` is the deploy branch: a merge publishes `:main` images and triggers the
Portainer webhook for stack 52. The stack does not run its own databases:
Postgres and Valkey come from the shared `swarm-db` stack over the external
`db_internal` network, using only the variables already in the Portainer stack
environment (see README "Production deployment"). Never add `db` or `redis`
services back to `docker-compose.prod.yml`.

**Do not merge to `main`, push a release tag, or deploy without explicit
approval from the developer you are working with.** Build on a branch, verify
locally, and leave the PR ready for review. A green PR is not approval.

## Watch merges and deploys

After auto-merge or merge to `main`, watch the PR through the main CI/deploy
run and verify stack 52 with `hl verify insertscout`. The
`homelab-insertscout-sync` timer on `ag` is the worker-image cache safety net.
Do not start overlapping work until the deploy is clear.

## Develop locally first

1. `direnv allow` (or `nix develop`), then `./scripts/bootstrap-dev.sh` once.
2. Use `bun run dev:web` (web foreground, local worker background),
   `bun run dev:worker` (reverse), or `bun run dev` (both). The counterpart runs
   from this checkout against local services, never production.
3. Verify pages, migrations and tests locally before proposing a production
   change. Logs are in `.dev/web.log` and `.dev/worker.log`.

For a pure UI check (layout, styling, components; no uploads, jobs, Redis or
BullMQ), start only Postgres if the route reads data:
`./scripts/dev-services.sh start postgres`, then `bun run dev:ui`. Do not start
the worker or the full stack for visual-only work.

Services are **Nix-native Postgres and Redis** started by
`scripts/dev-services.sh`; state lives in `.dev/`. Docker is a fallback only:
`USE_DOCKER=1 ./scripts/bootstrap-dev.sh`. Without Nix, install Node.js 24,
Bun 1.4, Postgres 17 and Redis; the same scripts work.

## Never develop against production

- Keep `DATABASE_URL` and `REDIS_HOST` on loopback (`127.0.0.1`/`localhost`).
- `scripts/check-dev-env.sh` runs before dev, migrations, seeds and integration
  tests; `packages/db` and `packages/queue` also refuse remote hosts outside
  production.
- `ALLOW_REMOTE_DEV_DB=1` is only for a deliberate throwaway remote database.
  Do not put it in `.env`.

## Tooling

- Project MCP servers live in `.opencode/opencode.json` (GitHub and
  `next-devtools`) and are reached through `execute`/Code Mode, so their full
  schemas do not load into every request. Use the `db-readonly` and
  `visual-check` skills; prefer the CLI over a new MCP for one-off local work.
  See `docs/agent-tooling.md`.
- `apps/web/AGENTS.md` is hand-written, not generated by `next dev`
  (`agentRules` is disabled).
