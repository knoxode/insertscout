# Logging

InsertScout writes structured JSON with `pino` from `packages/logger`. The
admin UI reads the same logs back at `/admin/logs` (admin role only).

## Sources

| Environment | Source | How |
|---|---|---|
| Production | Loki | Docker container logs for **web, worker, db and redis** are shipped by Grafana Alloy; the web container queries Loki on the observability overlay |
| Local development | Local files | App JSONL plus the native Postgres/Redis logs written by `scripts/dev-services.sh` |

The page does not add a second log store. In production the homelab Loki stack
(`stacks/observability` in `homelab-ag`) remains the single source of truth.
A Postgres-backed log store is a proposal tracked in #100; do not implement it
unless an explicit decision reverses this document and the log source
abstraction.
The service filter offers all, web, worker, Postgres and Redis. In Loki the
database streams are `insertscout_db` and `insertscout_redis`; selecting
"All services" uses the whole `stack="insertscout"` selector.

### Production

`docker-compose.prod.yml` sets:

```yaml
web:
  environment:
    LOKI_URL: http://observability_loki:3100
  networks:
    - observability

networks:
  observability:
    external: true
    name: observability_observability
```

Loki runs with `auth_enabled: false`, so no token is required. The query uses
the `stack="insertscout"` and `service="insertscout_web|insertscout_worker"`
stream labels and `| json` for level and text filters.

To disable the log page's Loki source, remove `LOKI_URL`; the page will explain
that aggregation is not configured.

### Local development

Add this to `.env`:

```dotenv
LOG_FILE=.logs/dev.ndjson
```

Then start web and worker as usual. Both append to the same file, so
<http://localhost:3000/admin/logs> shows both services. The page also reads the
native Postgres and Redis logs from `.dev/postgres.log` and `.dev/redis.log`;
run `./scripts/dev-services.sh start` to create them. All three sources are
merged and filtered together.

The native services run with UTC timestamps so the parsed log times line up
with the application logs.

The file is truncated manually (there is no rotation); delete it whenever it
gets large:

```bash
rm -f .logs/dev.ndjson
```

## Normalisation

Every source is parsed into one model by `apps/web/src/lib/logs/parse.ts`
before it reaches the table, so the page behaves the same with Loki, local
files, or a partial setup:

- pino JSON (web, worker) — level, message and fields as written.
- Postgres native lines — `YYYY-MM-DD hh:mm:ss.SSS TZ [pid] LEVEL: message`,
  with `ERROR`/`FATAL`/`PANIC` mapped to error, `WARNING` to warn and
  `DEBUG*` to debug.
- Redis native lines — `pid:role date level message`, plus the timestamp-less
  boot lines (the pid/role prefix is dropped).
- Anything else keeps its text and is labelled `raw` instead of `unknown`.

Level filtering happens after parsing, not in LogQL, so plain-text database
lines filter the same way as application logs and no log-shipper parsing
pipeline is required. `LOKI_URL` only needs to expose the standard
`/loki/api/v1` API with `stack` and `service` stream labels.

## Job correlation

The worker wraps each job handler in an `AsyncLocalStorage` context containing
`jobId`, `jobName` and `workerId`. Every log line emitted inside the handler,
including pipeline modules that use the root worker logger, inherits those
fields. The run detail page links to `/admin/logs?q=<jobId>`.

## Retention

Loki keeps 14 days. The local file is unbounded, so it is development-only and
must not be set in production.
