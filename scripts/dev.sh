#!/usr/bin/env bash
#
# Run a focused development loop with the other half of the system available.
#
#   ./scripts/dev.sh web       # web in the foreground, worker in the background
#   ./scripts/dev.sh worker    # worker in the foreground, web in the background
#   ./scripts/dev.sh both      # both in the foreground
#
# The counterpart runs from this checkout against local Postgres/Redis, so job
# uploads and processing behave like production without touching it.
#
# Flags:
#   --no-other   only run the selected service (use two terminals if you want)
#   --no-seed    skip the idempotent demo-data seed (on by default for web)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

target="${1:-both}"
shift || true

run_other=1
seed=1

for arg in "$@"; do
  case "$arg" in
    --no-other) run_other=0 ;;
    --no-seed) seed=0 ;;
    *)
      echo "unknown option: $arg" >&2
      exit 2
      ;;
  esac
done

case "$target" in
  web|worker|both) ;;
  *)
    echo "usage: $0 {web|worker|both} [--no-other] [--no-seed]" >&2
    exit 2
    ;;
esac

if [ ! -f .env ]; then
  echo ".env is missing. Run ./scripts/bootstrap-dev.sh first." >&2
  exit 1
fi

command -v bun >/dev/null 2>&1 || {
  echo "bun is not available. Enter the Nix dev shell (direnv allow)." >&2
  exit 1
}

./scripts/check-dev-env.sh
./scripts/dev-services.sh start >/dev/null

mkdir -p .dev .logs

web_cmd=(bun --env-file=.env run --filter @insertscout/web dev)
worker_cmd=(bun --env-file=.env run --filter @insertscout/worker dev)

pids=()

start_bg() {
  local name="$1"
  shift
  local log=".dev/${name}.log"

  if command -v setsid >/dev/null 2>&1; then
    setsid "$@" >"$log" 2>&1 &
  else
    "$@" >"$log" 2>&1 &
  fi

  pids+=("$!")
  echo "$name: started in the background (pid $!, log $log)"
}

cleanup() {
  trap - EXIT INT TERM

  for pid in "${pids[@]:-}"; do
    [ -n "$pid" ] || continue
    # Kill the process group when setsid is available, then the direct child.
    kill -- -"$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true
  done

  wait 2>/dev/null || true
}

trap cleanup EXIT INT TERM

if [ "$seed" = "1" ] && { [ "$target" = "web" ] || [ "$target" = "both" ]; }; then
  # Idempotent: makes the web UI useful on a fresh database.
  bun --env-file=.env run db:seed:dev-data >/dev/null 2>&1 || {
    echo "demo-data seed skipped (run 'bun run db:seed:dev-data' to see why)" >&2
  }
fi

case "$target" in
  web)
    if [ "$run_other" = "1" ]; then
      start_bg worker "${worker_cmd[@]}"
    fi
    echo "web: http://localhost:3000"
    "${web_cmd[@]}"
    ;;
  worker)
    if [ "$run_other" = "1" ]; then
      start_bg web "${web_cmd[@]}"
      echo "web: http://localhost:3000 (background)"
    fi
    "${worker_cmd[@]}"
    ;;
  both)
    start_bg web "${web_cmd[@]}"
    start_bg worker "${worker_cmd[@]}"
    echo "web: http://localhost:3000; worker: see .dev/worker.log"
    echo "Press Ctrl-C to stop both."
    wait -n
    exit_code=$?
    exit "$exit_code"
    ;;
esac
