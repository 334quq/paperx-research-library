#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND_DIR="$ROOT_DIR/frontend"

BACKEND_HOST="${BACKEND_HOST:-0.0.0.0}"
BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_HOST="${FRONTEND_HOST:-0.0.0.0}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
APP_URL="${APP_URL:-http://localhost:${FRONTEND_PORT}}"

export GEMINI_API_KEY="${GEMINI_API_KEY:-}"
export GEMINI_MODEL="${GEMINI_MODEL:-gemini-2.0-flash}"
export CROSSREF_MAILTO="${CROSSREF_MAILTO:-paperx@example.com}"
export DATABASE_URL="${DATABASE_URL:-sqlite:///./backend/app.db}"
export VITE_API_BASE_URL="${VITE_API_BASE_URL:-/api}"

skip_install=false

usage() {
  cat <<'EOF'
Usage: ./scripts/run-dev.sh [--skip-install]

Starts the PaperX backend and frontend together.
EOF
}

case "${1:-}" in
  "")
    ;;
  --skip-install)
    skip_install=true
    ;;
  -h|--help)
    usage
    exit 0
    ;;
  *)
    usage >&2
    exit 2
    ;;
esac

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf 'Missing required command: %s\n' "$1" >&2
    exit 1
  fi
}

require_command uv
require_command npm

cd "$ROOT_DIR"

if [ "$skip_install" = false ]; then
  uv sync --frozen

  if [ ! -d "$FRONTEND_DIR/node_modules" ] ||
    [ "$FRONTEND_DIR/package-lock.json" -nt "$FRONTEND_DIR/node_modules/.package-lock.json" ]; then
    (cd "$FRONTEND_DIR" && npm ci)
  fi
fi

cleanup() {
  local status=$?
  local pids=()
  trap - EXIT INT TERM
  if [ "${opener_pid:-}" ]; then
    pids+=("$opener_pid")
    kill "$opener_pid" >/dev/null 2>&1 || true
  fi
  if [ "${backend_pid:-}" ]; then
    pids+=("$backend_pid")
    kill "$backend_pid" >/dev/null 2>&1 || true
  fi
  if [ "${frontend_pid:-}" ]; then
    pids+=("$frontend_pid")
    kill "$frontend_pid" >/dev/null 2>&1 || true
  fi
  if [ "${#pids[@]}" -gt 0 ]; then
    wait "${pids[@]}" >/dev/null 2>&1 || true
  fi
  exit "$status"
}

trap cleanup EXIT INT TERM

printf 'Open PaperX: %s\n' "$APP_URL"
printf 'Keep this terminal open while using the app.\n\n'

uv run uvicorn backend.src.main:app \
  --reload \
  --log-level warning \
  --host "$BACKEND_HOST" \
  --port "$BACKEND_PORT" &
backend_pid=$!

(cd "$FRONTEND_DIR" && npm run dev -- --host "$FRONTEND_HOST" --port "$FRONTEND_PORT") &
frontend_pid=$!

(
  if command -v curl >/dev/null 2>&1; then
    for _ in $(seq 1 30); do
      if curl -fsS "http://127.0.0.1:${FRONTEND_PORT}" >/dev/null 2>&1; then
        if command -v xdg-open >/dev/null 2>&1 &&
          { [ -n "${DISPLAY:-}" ] || [ -n "${WAYLAND_DISPLAY:-}" ]; }; then
          xdg-open "$APP_URL" >/dev/null 2>&1 || true
        fi
        exit 0
      fi
      sleep 1
    done
  fi
) &
opener_pid=$!

wait "$backend_pid" "$frontend_pid"
