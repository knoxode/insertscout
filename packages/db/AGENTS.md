# packages/db

Drizzle schema and database operations.

- Schema lives in `src/schema.ts`; queries in `src/queries/`; write operations in
  `src/operations/`.
- Never hand-edit `drizzle/0000_initial_baseline.sql`. Run
  `bun run db:generate`, review the SQL, then `bun run db:migrate`.
- `db:push` is an escape hatch, not the normal schema workflow. Do not use it to
  make a change that should have a migration.
- Local work only: keep `DATABASE_URL` on loopback. The `db-readonly` skill uses
  a read-only transaction; writes belong in a scoped code change with tests.
- Add unit tests for selection rules and an integration test when a change
  crosses the database boundary.
