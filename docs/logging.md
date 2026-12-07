# Logging

InsertScout writes structured JSON with `pino` from `packages/logger`. The
admin UI reads the same logs back at `/admin/logs` (admin role only).

## Sources

| Environment | Source | How |
|---|---|---|
| Production | Loki | Docker container logs are shipped by Grafana Alloy; the web container queries Loki on the observability overlay |
| Local development | JSONL file | Set `LOG_FILE` and both dev processes append to it |

The page does not add a second log store. In production the homelab Loki stack
(`stacks/observability` in `homelab-ag`) remains the single source of truth.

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
<http://localhost:3000/admin/logs> shows both services. The console stays
human-readable; the file receives JSON.

The file is truncated manually (there is no rotation); delete it whenever it
gets large:

```bash
rm -f .logs/dev.ndjson
```

## Job correlation

The worker wraps each job handler in an `AsyncLocalStorage` context containing
`jobId`, `jobName` and `workerId`. Every log line emitted inside the handler,
including pipeline modules that use the root worker logger, inherits those
fields. The run detail page links to `/admin/logs?q=<jobId>`.

## Retention

Loki keeps 14 days. The local file is unbounded, so it is development-only and
must not be set in production.
