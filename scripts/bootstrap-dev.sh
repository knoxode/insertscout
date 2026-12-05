#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

COMPOSE=(docker compose -f docker-compose.dev.yml --env-file .env)

require() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

require bun
require docker
require openssl

if ! docker info >/dev/null 2>&1; then
  echo "Docker daemon is not available. Start Docker and retry." >&2
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
fi

replace_placeholder() {
  local key="$1"
  local value="$2"
  if grep -q "^${key}=replace-me" .env; then
    sed -i "s|^${key}=.*|${key}=${value}|" .env
    echo "Generated ${key}."
  fi
}

replace_placeholder "BETTER_AUTH_SECRET" "$(openssl rand -hex 32)"
replace_placeholder "WORKER_WEBHOOK_TOKEN" "$(openssl rand -hex 32)"

# Storage paths are resolved relative to the process cwd. The web and worker
# dev commands run from different package directories, so pin an absolute path.
if grep -q "^STORAGE_LOC=\./storage$" .env; then
  sed -i "s|^STORAGE_LOC=.*|STORAGE_LOC=${ROOT}/storage|" .env
  echo "Set STORAGE_LOC to ${ROOT}/storage."
fi

mkdir -p storage

echo "Installing dependencies..."
bun install --frozen-lockfile

echo "Building workspace packages..."
bun run build:packages

echo "Starting Postgres and Redis..."
"${COMPOSE[@]}" up -d

echo "Waiting for Postgres..."
for i in $(seq 1 60); do
  if "${COMPOSE[@]}" exec -T postgres pg_isready -U insertscout -d insertscout >/dev/null 2>&1; then
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "Postgres did not become ready in time." >&2
    exit 1
  fi
  sleep 1
done

echo "Waiting for Redis..."
for i in $(seq 1 60); do
  if "${COMPOSE[@]}" exec -T redis sh -c 'redis-cli -a "$REDIS_PASSWORD" ping' 2>/dev/null | grep -q PONG; then
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "Redis did not become ready in time." >&2
    exit 1
  fi
  sleep 1
done

if ! "${COMPOSE[@]}" exec -T postgres psql -U insertscout -d insertscout -tAc \
  "SELECT 1 FROM pg_database WHERE datname='insertscout_test'" | grep -q 1; then
  echo "Creating insertscout_test database..."
  "${COMPOSE[@]}" exec -T postgres createdb -U insertscout insertscout_test
fi

# NOTE: The repository's Drizzle migration history is currently missing its
# initial SQL file. Use schema push for a fresh development database until the
# baseline migration is restored in the repo-cleanup slice.
echo "Applying development database schema..."
bun --env-file=.env run db:push

echo "Applying test database schema..."
./scripts/push-test-db.sh

echo "Seeding development user..."
bun run db:seed:dev

echo
echo "Development environment is ready."
echo "  Web:    bun run dev"
echo "  Worker: bun run dev:worker"
echo "  Stop:   bun run dev:services:down"
echo
echo "  Login:  dev@insertscout.local / dev-password"
echo
echo "Open http://localhost:3000/auth/login"
echo "In development, verification/reset links are printed in the web terminal."
