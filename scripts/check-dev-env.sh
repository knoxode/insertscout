#!/usr/bin/env bash
#
# Refuse to run development tooling against a remote database or Redis.
#
# Production is deliberately exempt: the deploy images set NODE_ENV=production.
# For a throwaway remote dev database, set ALLOW_REMOTE_DEV_DB=1 explicitly.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Capture explicit overrides before .env is sourced so a one-off
# `DATABASE_URL=... ./scripts/check-dev-env.sh` cannot be masked by .env.
explicit_database_url="${DATABASE_URL:-}"
explicit_database_url_test="${DATABASE_URL_TEST:-}"
explicit_redis_host="${REDIS_HOST:-}"
explicit_node_env="${NODE_ENV:-}"
explicit_allow_remote="${ALLOW_REMOTE_DEV_DB:-}"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

[ -n "$explicit_database_url" ] && DATABASE_URL="$explicit_database_url"
[ -n "$explicit_database_url_test" ] && DATABASE_URL_TEST="$explicit_database_url_test"
[ -n "$explicit_redis_host" ] && REDIS_HOST="$explicit_redis_host"
[ -n "$explicit_node_env" ] && NODE_ENV="$explicit_node_env"
[ -n "$explicit_allow_remote" ] && ALLOW_REMOTE_DEV_DB="$explicit_allow_remote"

node_env="${NODE_ENV:-development}"
if [ "$node_env" = "production" ]; then
  exit 0
fi

if [ "${ALLOW_REMOTE_DEV_DB:-0}" = "1" ]; then
  echo "check-dev-env: ALLOW_REMOTE_DEV_DB=1, skipping the local-only check." >&2
  exit 0
fi

fail=0

host_from_url() {
  local url="$1"
  url="${url#*://}"
  url="${url#*@}"
  printf '%s' "${url%%[:/?]*}"
}

check_database() {
  local name="$1" url="$2" host
  [ -n "$url" ] || return 0
  host="$(host_from_url "$url")"
  case "$host" in
    localhost|127.0.0.1|::1|\[::1\]|db|postgres) ;;
    *)
      echo "check-dev-env: $name points at remote host '$host'." >&2
      fail=1
      ;;
  esac
}

check_redis() {
  local host="${REDIS_HOST:-127.0.0.1}"
  case "$host" in
    localhost|127.0.0.1|::1|\[::1\]|redis) ;;
    *)
      echo "check-dev-env: REDIS_HOST points at remote host '$host'." >&2
      fail=1
      ;;
  esac
}

check_database "DATABASE_URL" "${DATABASE_URL:-}"
check_database "DATABASE_URL_TEST" "${DATABASE_URL_TEST:-}"
check_redis

if [ -n "${CHECK_DATABASE_URL:-}" ]; then
  # Explicit override used by scripts that validate a different database
  # (for example DATABASE_URL_TEST) without .env overwriting it.
  check_database "CHECK_DATABASE_URL" "$CHECK_DATABASE_URL"
fi

if [ "$fail" -ne 0 ]; then
  cat >&2 <<'EOF'

Refusing to run development tooling against remote services.

Development must use the local Nix services:

  ./scripts/dev-services.sh start
  ./scripts/bootstrap-dev.sh

Then keep DATABASE_URL/REDIS_HOST pointed at 127.0.0.1 in .env.
If you really need a throwaway remote database, set ALLOW_REMOTE_DEV_DB=1.
EOF
  exit 1
fi

exit 0
