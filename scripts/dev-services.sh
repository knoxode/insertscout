#!/usr/bin/env bash
#
# Nix-native local Postgres + Redis for development.
# This is the default way to run development dependencies. Docker is only a
# fallback (see `USE_DOCKER=1` in bootstrap-dev.sh).
#
# Usage:
#   ./scripts/dev-services.sh start [postgres|redis]
#   ./scripts/dev-services.sh stop
#   ./scripts/dev-services.sh restart
#   ./scripts/dev-services.sh status
#   ./scripts/dev-services.sh logs
#
# State lives in .dev/ (gitignored): the Postgres cluster, Redis AOF, logs and
# pid files. Nothing is shared with production.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STATE_DIR="${DEV_STATE_DIR:-$ROOT/.dev}"
PGDATA="$STATE_DIR/postgres"
PGSOCK="$STATE_DIR/postgres-socket"
PGLOG="$STATE_DIR/postgres.log"
REDIS_DIR="$STATE_DIR/redis"
REDISLOG="$STATE_DIR/redis.log"
REDIS_PID="$STATE_DIR/redis.pid"

PGPORT="${POSTGRES_PORT:-5432}"
REDIS_PORT="${REDIS_PORT:-6379}"
REDIS_PASSWORD="${REDIS_PASSWORD:-devredis}"
REDIS_DB_HOST="${REDIS_HOST:-127.0.0.1}"
PG_DB_HOST="127.0.0.1"

require() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing $1. Enter the Nix dev shell (direnv allow / nix develop)." >&2
    exit 1
  }
}

pg_running() {
  if command -v pg_isready >/dev/null 2>&1; then
    pg_isready -h "$PG_DB_HOST" -p "$PGPORT" -U insertscout -d postgres \
      -q >/dev/null 2>&1
  else
    port_in_use "$PGPORT"
  fi
}

redis_running() {
  if command -v redis-cli >/dev/null 2>&1; then
    redis-cli -h "$REDIS_DB_HOST" -p "$REDIS_PORT" -a "$REDIS_PASSWORD" \
      --no-auth-warning ping 2>/dev/null | grep -q PONG
  else
    port_in_use "$REDIS_PORT"
  fi
}

port_in_use() {
  ss -ltn 2>/dev/null | awk '{print $4}' | grep -Eq "[:.]$1$"
}

start_postgres() {
  require initdb
  require pg_ctl
  require pg_isready

  if pg_running; then
    echo "postgres: already listening on $PG_DB_HOST:$PGPORT"
    return
  fi

  if port_in_use "$PGPORT"; then
    echo "postgres: port $PGPORT is already in use by another process." >&2
    echo "Set POSTGRES_PORT to a free port and retry." >&2
    exit 1
  fi

  mkdir -p "$STATE_DIR" "$PGSOCK"

  if [ ! -s "$PGDATA/PG_VERSION" ]; then
    echo "postgres: initialising cluster in $PGDATA"
    initdb -D "$PGDATA" -U insertscout \
      --auth-local=trust --auth-host=trust \
      --no-locale --encoding=UTF8 >/dev/null
  fi

  # Keep the cluster loopback-only, on the configured port, in UTC. Replace
  # the previous block so repeated starts do not grow postgresql.conf.
  if grep -q "# InsertScout dev settings" "$PGDATA/postgresql.conf"; then
    sed -i '/# InsertScout dev settings/,$d' "$PGDATA/postgresql.conf"
  fi

  cat >>"$PGDATA/postgresql.conf" <<EOF

# InsertScout dev settings
listen_addresses = '$PG_DB_HOST'
port = $PGPORT
unix_socket_directories = '$PGSOCK'
timezone = 'UTC'
log_timezone = 'UTC'
EOF

  echo "postgres: starting on $PG_DB_HOST:$PGPORT"
  pg_ctl -D "$PGDATA" -l "$PGLOG" \
    -o "-p $PGPORT -k $PGSOCK" start >/dev/null

  for _ in $(seq 1 60); do
    pg_running && break
    sleep 0.5
  done

  if ! pg_running; then
    echo "postgres: failed to start; see $PGLOG" >&2
    exit 1
  fi

  for db in insertscout insertscout_test; do
    if ! psql -h "$PG_DB_HOST" -p "$PGPORT" -U insertscout -d postgres \
      -tAc "SELECT 1 FROM pg_database WHERE datname='$db'" | grep -q 1; then
      echo "postgres: creating database $db"
      createdb -h "$PG_DB_HOST" -p "$PGPORT" -U insertscout "$db"
    fi
  done
}

start_redis() {
  require redis-server
  require redis-cli

  if redis_running; then
    echo "redis: already listening on $REDIS_DB_HOST:$REDIS_PORT"
    return
  fi

  if port_in_use "$REDIS_PORT"; then
    echo "redis: port $REDIS_PORT is already in use by another process." >&2
    echo "Set REDIS_PORT to a free port and retry." >&2
    exit 1
  fi

  mkdir -p "$REDIS_DIR"

  echo "redis: starting on $REDIS_DB_HOST:$REDIS_PORT"
  TZ=UTC redis-server \
    --bind "$REDIS_DB_HOST" \
    --port "$REDIS_PORT" \
    --dir "$REDIS_DIR" \
    --appendonly yes \
    --daemonize yes \
    --pidfile "$REDIS_PID" \
    --logfile "$REDISLOG" \
    --requirepass "$REDIS_PASSWORD"

  for _ in $(seq 1 60); do
    redis_running && break
    sleep 0.2
  done

  if ! redis_running; then
    echo "redis: failed to start; see $REDISLOG" >&2
    exit 1
  fi
}

stop_postgres() {
  if [ -s "$PGDATA/PG_VERSION" ]; then
    pg_ctl -D "$PGDATA" stop -m fast >/dev/null 2>&1 || true
    echo "postgres: stopped"
  fi
}

stop_redis() {
  if [ -f "$REDIS_PID" ]; then
    kill "$(cat "$REDIS_PID")" 2>/dev/null || true
    for _ in $(seq 1 30); do
      [ -f "$REDIS_PID" ] || break
      sleep 0.1
    done
    echo "redis: stopped"
  elif redis_running; then
    redis-cli -h "$REDIS_DB_HOST" -p "$REDIS_PORT" -a "$REDIS_PASSWORD" \
      --no-auth-warning shutdown nosave >/dev/null 2>&1 || true
    echo "redis: stopped"
  fi
}

case "${1:-start}" in
  start)
    target="${2:-all}"
    case "$target" in
      all) start_postgres; start_redis ;;
      postgres|db) start_postgres ;;
      redis) start_redis ;;
      *)
        echo "usage: $0 start [postgres|redis]" >&2
        exit 2
        ;;
    esac
    echo
    echo "Local development services are running."
    if [ "$target" != "redis" ]; then
      echo "  DATABASE_URL=postgresql://insertscout:insertscout@$PG_DB_HOST:$PGPORT/insertscout"
    fi
    if [ "$target" != "postgres" ] && [ "$target" != "db" ]; then
      echo "  REDIS_HOST=$REDIS_DB_HOST REDIS_PORT=$REDIS_PORT"
    fi
    ;;
  stop)
    if port_in_use 3000; then
      echo "warning: a dev server is listening on :3000." >&2
      echo "         Stopping Postgres will break its open connections; restart the app after services start." >&2
    fi
    stop_redis
    stop_postgres
    ;;
  restart)
    "$0" stop
    "$0" start
    ;;
  status)
    if pg_running; then
      echo "postgres: up on $PG_DB_HOST:$PGPORT"
    else
      echo "postgres: down"
    fi
    if redis_running; then
      echo "redis: up on $REDIS_DB_HOST:$REDIS_PORT"
    else
      echo "redis: down"
    fi
    ;;
  logs)
    echo "=== postgres ($PGLOG) ==="
    tail -n 40 "$PGLOG" 2>/dev/null || true
    echo "=== redis ($REDISLOG) ==="
    tail -n 40 "$REDISLOG" 2>/dev/null || true
    ;;
  *)
    echo "usage: $0 {start|stop|restart|status|logs}" >&2
    exit 2
    ;;
esac
