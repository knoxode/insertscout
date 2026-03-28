#!/bin/sh
set -eu

missing=""

check_var() {
  name="$1"
  eval "value=\${$name:-}"

  if [ -z "$value" ]; then
    missing="$missing $name"
  fi
}

check_var DATABASE_URL
check_var PUBLIC_API_BASE
check_var BETTER_AUTH_URL
check_var BETTER_AUTH_SECRET
check_var GOOGLE_CLIENT_ID
check_var GOOGLE_CLIENT_SECRET
check_var GITHUB_CLIENT_ID
check_var GITHUB_CLIENT_SECRET
check_var REDIS_HOST
check_var REDIS_PORT
check_var REDIS_PASSWORD
check_var STORAGE_LOC
check_var RESEND_API_KEY
check_var WORKER_WEBHOOK_TOKEN

if [ -n "$missing" ]; then
  echo "Missing required environment variables:$missing" >&2
  exit 1
fi

exec "$@"
