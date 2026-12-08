# Visual validation

Small UI changes still need desktop and mobile evidence. The `visual-check`
skill wraps `scripts/visual-check.sh`; the script is the deterministic part, and
the agent reads the resulting images.

## Why a skill and a script, not an MCP

- `agent-browser` already drives a real Chromium and returns compact snapshots.
- An MCP server would add tool definitions on every turn and duplicate the CLI.
- The script captures both viewports, console errors, failed requests, and a
  JSON report in one command.
- The agent reads the screenshots with the `read` tool; the human still makes
  the visual call.

## Usage

Start the app first:

```sh
bun run dev:web
```

Then capture a route:

```sh
./scripts/visual-check.sh /projects/123 --name project-detail
```

| Option | Default | Purpose |
|---|---|---|
| `route` | `/` | Path or absolute URL |
| `--name` | derived from route | Output directory name |
| `--base-url` | `http://localhost:3000` | Dev server |
| `--out` | `.dev/visual` | Output root (gitignored) |
| `--device` | `iPhone 15` | Mobile emulation |
| `--desktop` | `1440x900` | Desktop viewport |
| `--profile` | none | Reuse an `agent-browser` login profile |
| `--no-desktop` / `--no-mobile` | both on | Skip a viewport |
| `--strict` | off | Exit non-zero on console/network errors |

Output:

```text
.dev/visual/project-detail/
  desktop.png
  mobile.png
  desktop.console.json
  desktop.network.json
  mobile.console.json
  mobile.network.json
  report.json
```

`report.json` records the requested and final URL, screenshot path, console
error count, 4xx/5xx count, and whether the route redirected to `/auth/login`.

## Authenticated routes

Sign in once with a persistent profile:

```sh
agent-browser --profile insertscout open http://localhost:3000/auth/login
```

Then:

```sh
./scripts/visual-check.sh /overview --name overview --profile insertscout
```

The script warns when the final URL is `/auth/login` but the requested route was
something else.

## Before/after comparison

For a small change, capture the same route on both trees:

```sh
# main
./scripts/visual-check.sh /route --name route-before
# branch
./scripts/visual-check.sh /route --name route-after
```

Read both `desktop.png` and `mobile.png` pairs and describe the difference. A
git worktree is the clean way to keep the two checkouts separate.

There is no pixel-diff baseline yet. The Next dev overlay and animations can
change a few pixels between runs, so a naive image hash is not reliable. For
stable diffs, disable the dev indicator (`devIndicators: false` in
`apps/web/next.config.ts`) or compare visually.

## Next.js-generated rules

This repo runs Next 16.5.1 and disables generated agent rules in
`apps/web/next.config.ts` (`agentRules: false`,
`experimental.agentUpgrade: false`). `next dev` therefore does not write
`apps/web/AGENTS.md`. Read the bundled docs under
`node_modules/next/dist/docs/` for version-specific Next behaviour; the root
`AGENTS.md` carries the board, branch, deploy-gate, secrets and review rules.

## Limits

- The human still approves the visual review; the script only produces evidence.
- Auth pages need a logged-in profile.
- CI does not run a browser yet. `--strict` is available for a future job.
