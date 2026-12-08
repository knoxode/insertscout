---
name: db-readonly
description: Inspect the local Postgres database with read-only SQL. Use for schema questions, row counts, and debugging data without changing it.
---

# Read-only database access

Use `psql` against the local development database. Do not add a Postgres MCP
server: the connection string is already in `.env`, and a read-only transaction
is enforced by Postgres, not by a tool description.

## Connect

```sh
PGOPTIONS='-c default_transaction_read_only=on' \
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c 'select 1'
```

Always set `default_transaction_read_only=on`. Prose rules are advice; the
Postgres setting is enforcement.

## Explore

```sh
psql "$DATABASE_URL" -c '\dt'
psql "$DATABASE_URL" -c '\d table_name'
psql "$DATABASE_URL" -c 'select * from table_name limit 50'
```

Add `limit` to every `select` that could return more than a screen. Ask for
specific columns instead of `select *` on wide tables.

## Never

- Never run `insert`, `update`, `delete`, `truncate`, or DDL here.
- Never point `DATABASE_URL` at production. `scripts/check-dev-env.sh` enforces
  loopback hosts for local work.
- Never use `bun run db:push` to make a schema change. Generate a migration with
  `bun run db:generate`, review the SQL, then apply it with `bun run db:migrate`.

If a task genuinely needs a write or a schema change, stop and ask. That is a
code change with a migration, not a query.
