# apps/web

Next.js 16 App Router UI, auth and HTTP API.

- Route groups: `src/app/(public)/auth`, `src/app/(protected)/(users)`,
  `src/app/(onboarding)/onboarding`, plus admin routes. Check the existing
  group before adding a top-level route.
- Shared primitives live in `src/components/ui/` (`Panel`, `Card`, `Button`,
  `Input`, `DataTable`, `Field`). Reuse them instead of adding per-page styles.
  Domain-specific UI lives in `src/ui/`.
- Status/colour mappings belong in `src/lib/presentation/status.ts`; labels and
  vocabulary belong in `@insertscout/core/domain/vocabulary.ts`.
- Server Components by default. Add `'use client'` only for hooks or event
  handlers, and keep fetches in the page/server layer.
- Changes to layout, styling, navigation or visible content need the
  `visual-check` skill and the visual review gate in the root `AGENTS.md`.
- For a pure UI check, use `bun run dev:ui`; do not start the worker, Redis or
  the full stack. Start Postgres only if the route reads data.
