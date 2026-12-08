#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

if [ -z "${DATABASE_URL_TEST:-}" ]; then
  echo "DATABASE_URL_TEST is not set. Add it to .env or export it." >&2
  exit 1
fi

echo "Checking the test database is local-only..."
CHECK_DATABASE_URL="${DATABASE_URL_TEST}" ./scripts/check-dev-env.sh

echo "Stamping test database baseline (if needed)..."
DATABASE_URL="$DATABASE_URL_TEST" bun --no-env-file run --filter @insertscout/db db:stamp-baseline

echo "Applying test database migrations..."
DATABASE_URL="$DATABASE_URL_TEST" bun --no-env-file run --filter @insertscout/db db:migrate
