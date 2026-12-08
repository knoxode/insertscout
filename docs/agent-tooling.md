# Agent tooling

OpenCode reads this repository's MCP servers from `.opencode/opencode.json`.
MCP servers are project-scoped on purpose: their tool definitions load on every
turn, and this repository only needs the Next.js dev server.

## Enabled

| Server | Why |
|---|---|
| `next-devtools-mcp` | Connects to the running Next.js 16 dev server for live errors, routes, logs, and route compilation. |

The dev server exposes `/_next/mcp` itself; the connector discovers it. Start
the app with `bun run dev:web` before using the tools.

## Deliberately not enabled

- **GitHub MCP.** `gh` is already authenticated and the repository rules live in
  `AGENTS.md`. A GitHub MCP server adds 46 tools (~19k tokens) for work the CLI
  does more cheaply.
- **Postgres MCP.** The local database is reachable with `psql`, and a
  `default_transaction_read_only=on` transaction is stronger than a server-side
  read-only flag. See the `db-readonly` skill.
- **Drizzle MCP.** The official `drizzle-kit mcp` and skills currently target
  `drizzle-orm@rc`; this repo pins `drizzle-orm@0.45.1`. Revisit when the MCP
  ships on the stable line. Until then use `bun run db:generate` and review the
  SQL.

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

## Adding a server

Add it under `mcp.servers` in `.opencode/opencode.json`, use
`"disabled": true` to commit it without connecting, and put secrets in
`environment` as `{env:NAME}`. Prefer a skill for process and a CLI for local
work; add MCP when the agent needs an authenticated or stateful interface.
