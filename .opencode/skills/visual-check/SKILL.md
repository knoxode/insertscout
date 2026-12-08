---
name: visual-check
description: Capture desktop and mobile screenshots of a route, check console and network errors, and report visual issues. Use for small UI changes before requesting visual review.
---

# Visual check

Use `scripts/visual-check.sh` to capture both viewports. Do not ask for visual
review from a screenshot you did not take.

## Workflow

1. Start the app if it is not already running:

   ```sh
   bun run dev:web
   ```

   Wait for `Ready` in `.dev/web.log`.

2. Capture the route:

   ```sh
   ./scripts/visual-check.sh /<route> --name <short-name>
   ```

   - Desktop: 1440x900.
   - Mobile: iPhone 15 (override with `--device "Pixel 9"`).
   - Output: `.dev/visual/<name>/desktop.png`, `mobile.png`, `report.json`.

3. Read `report.json`, then read both PNGs with the `read` tool.

4. Check the list below.

5. Report the route, viewports, screenshot paths, console/network errors, and
   what changed for each viewport.

## Authenticated routes

If the report has `"authRedirect": true`, sign in once with a persistent
profile:

```sh
agent-browser --profile insertscout open http://localhost:3000/auth/login
```

Then pass the profile to the script:

```sh
./scripts/visual-check.sh /overview --name overview --profile insertscout
```

## Check

- Content is present and not clipped at either width.
- No horizontal scroll or overlapping controls on mobile.
- Tap targets are usable (roughly 44px or more).
- The changed control works: default, hover/focus, empty, error.
- Images and fonts load; no broken icons.
- No new console errors and no 4xx/5xx requests in `report.json`.
- For layout changes, also capture a narrow desktop viewport:

  ```sh
  ./scripts/visual-check.sh /<route> --name <name>-narrow --desktop 390x844 --no-mobile
  ```

## Notes

- The Next dev overlay and animations can make screenshots differ slightly
  between runs. Treat the images as evidence, not as a pixel-perfect baseline.
- `next-devtools` is for app-level signals (`get_errors`, `get_routes`,
  `get_page_metadata`); this script is for the rendered page.
- Next.js version-specific agent rules live in `apps/web/AGENTS.md`, generated
  by `next dev`. Read them before changing Next code.
