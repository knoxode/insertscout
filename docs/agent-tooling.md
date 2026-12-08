# Agent tooling

OpenCode reads this repository's MCP servers from `.opencode/opencode.json`.
MCP servers are project-scoped on purpose: their tools and instructions load on
every turn, and this repository only needs a small set. MCP tools are reached
through `execute`/Code Mode by default, so their full schemas stay out of the
normal request unless an agent opens them.

## Enabled

| Server | Why |
|---|---|
| `next-devtools-mcp` | Connects to the running Next.js 16 dev server for live errors, routes, logs, route compilation and `browser_eval`. |
| `github` | Issues, projects, pull requests, actions and labels. Uses `gh auth token`, so no PAT is stored in the repo. Project-scoped because board work is repo-specific. |

Start the app with `bun run dev:web` before using `next-devtools`; the dev server
exposes `/_next/mcp` and the connector discovers it.

For simple GitHub reads, `gh` is still cheaper than an MCP call. Use the MCP for
batched or project-aware work, and call it through `execute` so intermediate
results do not all enter the main context.

## Deliberately not enabled

- **Postgres MCP.** The local database is reachable with `psql`, and a
  `default_transaction_read_only=on` transaction is stronger than a server-side
  read-only flag. See the `db-readonly` skill.
- **Drizzle MCP.** The official `drizzle-kit mcp` and skills currently target
  `drizzle-orm@rc`; this repo pins `drizzle-orm@0.45.4`. Revisit when the MCP
  ships on the stable line. Until then use `bun run db:generate` and review the
  SQL.
- **Logs MCP.** The admin log viewer already has a narrow read path; see
  `docs/logging.md`.

## Skills

Skills load on demand and avoid putting task procedures in every prompt.

| Skill | Use |
|---|---|
| `db-readonly` | Inspect local Postgres with read-only SQL. |
| `visual-check` | Capture desktop/mobile screenshots, console and network reports. |

## Browser

`agent-browser` is the preferred way to verify UI work: it returns compact
accessibility snapshots and keeps the page out of the context until needed.
Use the `next-devtools` `browser_eval` gateway, then run the CLI.

On NixOS, do **not** run `agent-browser install`: it downloads a generic
dynamically linked Chrome that NixOS cannot execute. Use Nixpkgs Chromium:

```sh
nix shell nixpkgs#agent-browser nixpkgs#chromium -c bash -lc '
  agent-browser --executable-path "$(command -v chromium)" open http://localhost:3000/
'
```

A local `~/.local/bin/agent-browser` wrapper can hide that detail. The
`visual-check` skill has the full loop.

## Next.js-generated rules

`apps/web/next.config.ts` sets `agentRules: false` and
`experimental.agentUpgrade: false`, so `next dev` no longer writes
`apps/web/AGENTS.md`. Read the bundled docs under `node_modules/next/dist/docs/`
for version-specific Next behaviour; the root `AGENTS.md` remains authoritative
for workflow, safety and deploy rules.

## Adding a server

Add it under `mcp.servers` in `.opencode/opencode.json`, use `"disabled": true`
to commit it without connecting, and put secrets in `environment` as
`{env:NAME}`. Prefer a skill for process and a CLI for local work; add MCP when
the agent needs an authenticated or stateful interface.
