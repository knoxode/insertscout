# AGENTS.md

InsertScout is a Bun + Next.js monorepo. This file is for agents and human
contributors working in the repository.

## Task tracking

Work is tracked in the **insertscout** project:
<https://github.com/users/knoxode/projects/4>.

- Read the board before starting an open-ended task; pick `agent-ready` Todo
  items (or what you were asked to do), set them to In Progress, and move them
  to Done when the PR merges.
- File follow-up work as an issue, not as a chat-only TODO or a code comment.
- Use the `needs-approval` label when a change needs the working developer's
  sign-off before merge or deploy.
- The cross-repo board is <https://github.com/users/knoxode/projects/1>.

## Work order

Pick work from the board in this order:

1. **Priority** first: P0 → P1 → P2.
2. **Effort** second, smallest first: S → M → L.
3. An explicit request from the working developer overrides this order.

One branch and one PR per coherent change set; do not split work solely
because it is small.

## Visual review gate

Changes that affect layout, styling, navigation or user-visible content need a
human visual check before merge.

1. Add the `needs-visual-review` label and leave the PR open.
2. Start the preview with `./scripts/dev-preview.sh`, then post the URL,
   credentials and the routes/screens to check in the PR.
3. Before posting, capture desktop and mobile evidence with
   `./scripts/visual-check.sh <route> --name <slug>` for each changed route.
   Attach the screenshot paths and any console/network errors from
   `.dev/visual/<slug>/report.json`. See `docs/visual-validation.md`.
4. Wait for an explicit comment from the developer: approve, request changes,
   or deny.
5. On approval, add `visual-approved`. On requested changes, add
   `visual-changes-requested` and iterate.
6. Do not merge on green CI alone. `needs-approval` still applies to production
   changes.

## Change size and batching

Group related fixes that touch the same screen, feature or subsystem into one
branch and one PR. Add commits to the open branch instead of opening another PR
for each small fix. Split only when changes are independently
revertible/reviewable or need separate visual review. This keeps the CI/build
matrix to one run.

## Production is gated

`main` is the deploy branch. A merge to `main` publishes `:main` images and
triggers the Portainer webhook for stack 52.

**Do not merge to `main`, push a release tag, or otherwise deploy to production
without explicit approval from the developer you are working with.** Build the
feature on a branch, verify it locally, and leave the PR ready for review. A
green PR is not approval to deploy.

## Watch merges and deploys

After arming auto-merge or merging to `main`, watch the PR through merge and
the resulting main CI/deploy run. Verify stack 52 with
`hl verify insertscout`; the `homelab-insertscout-sync` timer on `ag` is the
safety net for the Swarm worker image cache. Do not start overlapping insertscout
work until the deploy is clear.

## Develop locally first

1. `direnv allow` (or `nix develop`).
2. `./scripts/bootstrap-dev.sh` once.
3. Pick a focused loop: `bun run dev:web` runs the web UI in the foreground and
   a local worker in the background, so uploads and jobs behave like production.
   `bun run dev:worker` is the reverse. `bun run dev` runs both.
4. Verify pages, migrations and tests against local services before proposing a
   production change.

The counterpart always runs from this checkout against local Postgres/Redis;
it never points at production. Background logs are in `.dev/web.log` and
`.dev/worker.log`.

The default development services are **Nix-native Postgres and Redis** run as
local processes by `scripts/dev-services.sh`. State lives in `.dev/`.
Docker is a fallback only: `USE_DOCKER=1 ./scripts/bootstrap-dev.sh`.

For a non-Nix machine, install Node.js 24, Bun 1.4, Postgres 17 and Redis; the
same scripts work without Docker.

## Never develop against production

- Keep `DATABASE_URL` and `REDIS_HOST` on loopback (`127.0.0.1`/`localhost`).
- `scripts/check-dev-env.sh` runs before `dev`, migrations, seeds and
  integration tests.
- `packages/db` and `packages/queue` refuse remote hosts when
  `NODE_ENV` is not `production`.
- `ALLOW_REMOTE_DEV_DB=1` exists only for a deliberate throwaway remote
  database. Do not put it in `.env`.

## Code conventions

- Formatting lives in `@insertscout/core/format/*` and domain vocabulary in
  `@insertscout/core/domain/vocabulary.ts`. Put new formatting, status labels
  and role/provenance mappings there, not in page components.
- Tailwind presentation mappings belong in
  `apps/web/src/lib/presentation/status.ts`.
- Logging goes through `@insertscout/logger`. The admin log viewer reads Loki in
  production and `LOG_FILE` locally; see `docs/logging.md`.
- Keep secrets out of logs. Add redaction paths for new sensitive fields.
- Keep secrets out of logs. Add redaction paths for new sensitive fields.
- Next.js-specific agent rules are generated into `apps/web/AGENTS.md` by
  `next dev`. Read that file before changing Next code. It is version-specific
  and rewritten by the dev server; this root file remains authoritative for
  workflow, safety and deploy rules.
