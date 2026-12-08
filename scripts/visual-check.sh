#!/usr/bin/env bash
#
# Capture desktop and mobile screenshots of a route and report browser-side
# problems. Intended for the visual-check skill and for small UI changes.
#
#   ./scripts/visual-check.sh /overview --name account-overview
#   ./scripts/visual-check.sh /auth/login --profile insertscout
#   ./scripts/visual-check.sh / --no-mobile --strict
#
# The dev server must already be running (`bun run dev:web`). Output goes to
# .dev/visual/<name>/ and is gitignored.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: scripts/visual-check.sh [route] [options]

  route                 Path or absolute URL (default: /)
  --name NAME           Output directory name (default: derived from route)
  --base-url URL        Base URL (default: http://localhost:3000)
  --out DIR             Output root (default: .dev/visual)
  --device NAME         Mobile device (default: iPhone 15)
  --desktop WxH         Desktop viewport (default: 1440x900)
  --profile NAME|PATH   agent-browser profile for authenticated pages
  --no-desktop          Skip the desktop capture
  --no-mobile           Skip the mobile capture
  --strict              Exit non-zero on console errors or failed requests
  -h, --help            Show this help

Examples:
  scripts/visual-check.sh / --name home
  scripts/visual-check.sh /projects/123 --profile insertscout
  scripts/visual-check.sh /auth/login --device "Pixel 9"
EOF
}

route="/"
name=""
base_url="${VISUAL_BASE_URL:-http://localhost:3000}"
out_root="${VISUAL_OUT_DIR:-.dev/visual}"
device="${VISUAL_DEVICE:-iPhone 15}"
desktop="${VISUAL_DESKTOP:-1440x900}"
profile=""
do_desktop=1
do_mobile=1
strict=0

while [ $# -gt 0 ]; do
  case "$1" in
    --name) name="${2:?--name needs a value}"; shift 2 ;;
    --base-url) base_url="${2:?--base-url needs a value}"; shift 2 ;;
    --out) out_root="${2:?--out needs a value}"; shift 2 ;;
    --device) device="${2:?--device needs a value}"; shift 2 ;;
    --desktop) desktop="${2:?--desktop needs WxH}"; shift 2 ;;
    --profile) profile="${2:?--profile needs a value}"; shift 2 ;;
    --no-desktop) do_desktop=0; shift ;;
    --no-mobile) do_mobile=0; shift ;;
    --strict) strict=1; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "unknown option: $1" >&2; usage >&2; exit 2 ;;
    *) route="$1"; shift ;;
  esac
done

if [ "$do_desktop" = 0 ] && [ "$do_mobile" = 0 ]; then
  echo "nothing to capture: both desktop and mobile are disabled" >&2
  exit 2
fi

command -v agent-browser >/dev/null 2>&1 || {
  echo "agent-browser is not on PATH." >&2
  echo "On NixOS use a wrapper or: nix shell nixpkgs#agent-browser nixpkgs#chromium -c bash" >&2
  exit 1
}
command -v jq >/dev/null 2>&1 || {
  echo "jq is required for the report" >&2
  exit 1
}

case "$route" in
  http://*|https://*) url="$route" ;;
  *) url="${base_url%/}/${route#/}" ;;
esac

if ! curl -sS -o /dev/null --max-time 5 "$base_url"; then
  echo "dev server is not reachable at $base_url" >&2
  echo "start it with: bun run dev:web" >&2
  exit 1
fi

if [ -z "$name" ]; then
  name=$(printf '%s' "${route#/}" | tr -c 'A-Za-z0-9_-' '-' | sed 's/^-*//;s/-*$//')
  [ -n "$name" ] || name="root"
fi
safe_name=$(printf '%s' "$name" | tr -c 'A-Za-z0-9_-' '-' | sed 's/^-*//;s/-*$//')
[ -n "$safe_name" ] || safe_name="route"

mkdir -p "$out_root/$safe_name"
dir="$(cd "$out_root/$safe_name" && pwd)"

read -r desk_w desk_h <<<"${desktop//x/ }"

ab=(agent-browser)
if [ -n "$profile" ]; then
  ab+=(--profile "$profile")
fi

meta_files=()
overall_errors=0
overall_failed=0
auth_redirect=0

capture() {
  local label="$1" viewport_desc="$2" setup="$3"
  local sess="vc-${safe_name}-${label}"
  local shot="$dir/${label}.png"
  local console_json="$dir/${label}.console.json"
  local network_json="$dir/${label}.network.json"
  local meta="$dir/${label}.meta.json"

  "${ab[@]}" --session "$sess" close >/dev/null 2>&1 || true
  "${ab[@]}" --session "$sess" console --clear >/dev/null 2>&1 || true
  "${ab[@]}" --session "$sess" network requests --clear >/dev/null 2>&1 || true

  if [ "$setup" = "desktop" ]; then
    "${ab[@]}" --session "$sess" set viewport "$desk_w" "$desk_h" >/dev/null
  else
    if ! "${ab[@]}" --session "$sess" set device "$device" >/dev/null 2>"$dir/${label}.device.err"; then
      echo "could not emulate $device:" >&2
      cat "$dir/${label}.device.err" >&2
      exit 1
    fi
  fi

  "${ab[@]}" --session "$sess" open "$url" >/dev/null 2>&1
  timeout 20 "${ab[@]}" --session "$sess" wait --load networkidle >/dev/null 2>&1 || \
    "${ab[@]}" --session "$sess" wait 1200 >/dev/null 2>&1 || true

  local shot_out changed
  shot_out=$("${ab[@]}" --session "$sess" screenshot --full "$shot" 2>&1 || true)
  if [ -f "$shot" ]; then
    changed="saved"
  else
    changed="failed"
    printf 'screenshot failed: %s\n' "$shot_out" >&2
  fi

  "${ab[@]}" --session "$sess" console --json >"$console_json" 2>/dev/null || echo '{}' >"$console_json"
  "${ab[@]}" --session "$sess" network requests --json --status 400-599 >"$network_json" 2>/dev/null || echo '{}' >"$network_json"

  local title final errors failed
  title=$("${ab[@]}" --session "$sess" get title 2>/dev/null || true)
  final=$("${ab[@]}" --session "$sess" get url 2>/dev/null || true)
  errors=$(jq '[.data.messages[]? | select(.type == "error")] | length' "$console_json" 2>/dev/null || echo 0)
  failed=$(jq '.data.requests | length' "$network_json" 2>/dev/null || echo 0)
  errors=${errors:-0}
  failed=${failed:-0}

  if [ "$final" != "$url" ] && printf '%s' "$final" | grep -q '/auth/login'; then
    auth_redirect=1
  fi

  overall_errors=$((overall_errors + errors))
  overall_failed=$((overall_failed + failed))

  jq -n \
    --arg label "$label" \
    --arg viewport "$viewport_desc" \
    --arg title "$title" \
    --arg requestedUrl "$url" \
    --arg finalUrl "$final" \
    --arg screenshot "$shot" \
    --arg changed "$changed" \
    --argjson consoleErrors "$errors" \
    --argjson failedRequests "$failed" \
    '{label:$label, viewport:$viewport, title:$title, requestedUrl:$requestedUrl, finalUrl:$finalUrl, screenshot:$screenshot, screenshotStatus:$changed, consoleErrors:$consoleErrors, failedRequests:$failedRequests}' \
    >"$meta"

  meta_files+=("$meta")
  "${ab[@]}" --session "$sess" close >/dev/null 2>&1 || true

  printf '%s\t%s\ttitle=%s\terrors=%s\tfailed=%s\t%s\n' \
    "$label" "$viewport_desc" "$title" "$errors" "$failed" "$shot"
}

if [ "$do_desktop" = 1 ]; then
  capture "desktop" "${desk_w}x${desk_h}" "desktop"
fi
if [ "$do_mobile" = 1 ]; then
  capture "mobile" "$device" "mobile"
fi

jq -s \
  --arg route "$route" \
  --arg name "$safe_name" \
  --arg generated "$(date -Iseconds)" \
  --arg authRedirect "$auth_redirect" \
  '{route:$route, name:$name, generated:$generated, authRedirect:($authRedirect == "1"), viewports:.}' \
  "${meta_files[@]}" >"$dir/report.json"

echo "report: $dir/report.json"
if [ "$auth_redirect" = 1 ]; then
  echo "warning: redirected to /auth/login; use --profile after signing in once" >&2
fi
if [ "$overall_errors" -gt 0 ]; then
  echo "console errors: $overall_errors" >&2
  jq -r '.viewports[] | select(.consoleErrors > 0) | .label + ":"' "$dir/report.json" >&2
fi
if [ "$overall_failed" -gt 0 ]; then
  echo "failed requests (4xx/5xx): $overall_failed" >&2
fi

if [ "$strict" = 1 ] && { [ "$overall_errors" -gt 0 ] || [ "$overall_failed" -gt 0 ]; }; then
  exit 1
fi
