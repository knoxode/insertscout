---
name: visual-check
description: Verify a UI change in a real browser before asking for visual review. Use for pages, forms, navigation, and styling changes.
---

# Visual check

Run the app, drive the affected route in a real browser, and report what you
saw. Do not ask for visual review from a screenshot you did not take.

## Start the app

```sh
bun run dev:web
```

This starts the web UI in the foreground and a local worker in the background.
Wait for the Next.js ready line in `.dev/web.log` before browsing.

## Drive the page

Use the `next-devtools` MCP `browser_eval` tool first; it reports whether the
CLI is ready. On NixOS, `agent-browser`'s managed Chrome is a generic Linux
binary and will not run. Use Nixpkgs Chromium and pass its path:

```sh
nix shell nixpkgs#agent-browser nixpkgs#chromium -c bash -lc '
  agent-browser --executable-path "$(command -v chromium)" open http://localhost:3000/<route>
  agent-browser snapshot -i
  agent-browser click @e5
  agent-browser fill @e7 "value"
  agent-browser screenshot /tmp/opencode/<route>.png
'
```

If a local `agent-browser` wrapper is installed (for example
`~/.local/bin/agent-browser`), the plain commands work too:

```sh
agent-browser open http://localhost:3000/<route>
agent-browser snapshot -i
```

## Check

- The page renders without a Next.js error overlay.
- `get_errors` (or the browser console) has no new errors.
- No failed requests in the network panel for the assets the page needs.
- The changed control works: click, submit, empty state, and error state.
- Narrow width, if the change is layout-related.

## Report

List the route, the interaction, the result, and the screenshot path. If a check
fails, fix it before reporting. Do not claim a visual change is correct from
typecheck or unit tests alone.
