#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ ! -f .env ]; then
  echo "Missing .env. Run ./scripts/bootstrap-dev.sh first." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
. ./.env
set +a

if [ -z "${DATABASE_URL_TEST:-}" ]; then
  echo "DATABASE_URL_TEST is not set in .env." >&2
  exit 1
fi

echo "Stamping test database baseline (if needed)..."
DATABASE_URL="$DATABASE_URL_TEST" bun --no-env-file run --filter @insertscout/db db:stamp-baseline

echo "Applying test database migrations..."
DATABASE_URL="$DATABASE_URL_TEST" bun --no-env-file run --filter @insertscout/db db:migrate
