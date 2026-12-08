#!/usr/bin/env bash
#
# Bootstrap a local development environment.
#
# Default: Nix-native Postgres and Redis from scripts/dev-services.sh.
# Docker is a fallback only: USE_DOCKER=1 ./scripts/bootstrap-dev.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

USE_DOCKER="${USE_DOCKER:-0}"
PG_PORT="${POSTGRES_PORT:-5432}"
REDIS_PORT_NATIVE="${REDIS_PORT:-6379}"
LOCAL_DB_URL="postgresql://insertscout:insertscout@127.0.0.1:${PG_PORT}/insertscout"
LOCAL_TEST_DB_URL="postgresql://insertscout:insertscout@127.0.0.1:${PG_PORT}/insertscout_test"

require() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    echo "Enter the Nix dev shell (direnv allow or nix develop) and retry." >&2
    exit 1
  fi
}

require bun
require openssl

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
fi

# Set or replace a key without ever printing secret values.
set_env() {
  local key="$1" value="$2"
  if grep -q "^${key}=" .env; then
    sed -i "s|^${key}=.*|${key}=${value}|" .env
  else
    printf '%s=%s\n' "$key" "$value" >> .env
  fi
}

# Development is local-only. This overwrites any production-pointing values.
set_env NODE_ENV development
set_env DATABASE_URL "$LOCAL_DB_URL"
set_env DATABASE_URL_TEST "$LOCAL_TEST_DB_URL"
set_env REDIS_HOST 127.0.0.1
set_env REDIS_PORT "$REDIS_PORT_NATIVE"
set_env REDIS_PASSWORD devredis
set_env STORAGE_LOC "$ROOT/storage"
set_env LOG_FILE "$ROOT/.logs/dev.ndjson"
set_env DEV_USER_ROLES "user,admin,developer"
set_env DEV_USER_ROLE "admin"

replace_placeholder() {
  local key="$1" value="$2"
  if grep -q "^${key}=replace-me" .env; then
    sed -i "s|^${key}=.*|${key}=${value}|" .env
    echo "Generated ${key}."
  fi
}

replace_placeholder "BETTER_AUTH_SECRET" "$(openssl rand -hex 32)"
replace_placeholder "WORKER_WEBHOOK_TOKEN" "$(openssl rand -hex 32)"

# A legacy apps/web/.env.local can override the root .env when Next is started
# without bun. Move it aside so there is one source of truth.
if [ -f apps/web/.env.local ]; then
  mkdir -p .dev
  mv apps/web/.env.local ".dev/env.local.legacy.$(date +%Y%m%d%H%M%S)"
  echo "Moved apps/web/.env.local to .dev/ (one root .env is authoritative)."
fi

mkdir -p storage .logs

echo "Installing dependencies..."
bun install --frozen-lockfile

echo "Building workspace packages..."
bun run build:packages

if [ "$USE_DOCKER" = "1" ]; then
  echo "USE_DOCKER=1: starting Postgres and Redis with Docker (fallback)."
  require docker
  if ! docker info >/dev/null 2>&1; then
    echo "Docker daemon is not available. Start Docker and retry." >&2
    exit 1
  fi
  docker compose -f docker-compose.dev.yml --env-file .env up -d
  export POSTGRES_PORT="$PG_PORT"
else
  echo "Starting native Postgres and Redis (Nix dev shell)..."
  ./scripts/dev-services.sh start
fi

echo "Checking the development environment is local-only..."
./scripts/check-dev-env.sh

echo "Stamping existing database baseline (if needed)..."
bun --env-file=.env run db:stamp-baseline

echo "Applying development database migrations..."
bun --env-file=.env run db:migrate

echo "Applying test database schema..."
./scripts/push-test-db.sh

echo "Seeding development user..."
bun --env-file=.env run db:seed:dev

echo
echo "Development environment is ready."
echo "  Web:    bun run dev"
echo "  Worker: bun run dev:worker"
echo "  Status: ./scripts/dev-services.sh status"
echo "  Stop:   bun run dev:services:down"
echo
echo "  Login:  dev@insertscout.local / dev-password"
echo
echo "Open http://localhost:3000/auth/login"
echo "In development, verification/reset links are printed in the web terminal."
echo "JSONL logs: $ROOT/.logs/dev.ndjson"
