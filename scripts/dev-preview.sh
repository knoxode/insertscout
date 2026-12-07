#!/usr/bin/env bash
#
# Start a local InsertScout preview for visual review.
#
# This is the same flow as the development quickstart, with two guardrails:
#   - it refuses to run against a non-local database or Redis;
#   - it seeds the synthetic demo data so the draft, running and completed
#     screens can be reviewed without uploading real files.
#
# Usage: ./scripts/dev-preview.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

require_local_env() {
  local key=$1
  local pattern=$2
  if ! grep -qE "^${key}=${pattern}" .env; then
    echo "Refusing to start: ${key} in .env is not local." >&2
    echo "Create a local .env (see .env.example) before running the preview." >&2
    exit 1
  fi
}

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
fi

require_local_env "DATABASE_URL" "postgresql://[^@]+@(localhost|127[.]0[.]0[.]1):"
require_local_env "REDIS_HOST" "(localhost|127[.]0[.]0[.]1)"

if [ ! -x "$(command -v bun)" ]; then
  echo "bun is not on PATH. Run inside 'nix develop' or install Bun 1.4." >&2
  exit 1
fi

./scripts/bootstrap-dev.sh
bun run db:seed:dev-data

echo
echo "Starting the web and worker dev servers."
echo "  URL:      http://localhost:3000/auth/login"
echo "  Login:    ${DEV_USER_EMAIL:-dev@insertscout.local} / ${DEV_USER_PASSWORD:-dev-password}"
echo "  Stop:     Ctrl-C"
echo

exec bun run dev
