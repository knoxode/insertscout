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

Use the `next-devtools` MCP `browser_eval` tool when it is available; it sets up
the `agent-browser` CLI for this project. Otherwise use `agent-browser`:

```sh
agent-browser open http://localhost:3000/<route>
agent-browser snapshot -i
agent-browser click @e5
agent-browser fill @e7 'value'
agent-browser screenshot /tmp/opencode/<route>.png
```

If `agent-browser` is not installed:

```sh
nix shell nixpkgs#agent-browser -c agent-browser install
nix shell nixpkgs#agent-browser -c agent-browser open http://localhost:3000/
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
