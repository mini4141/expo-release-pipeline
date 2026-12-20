#!/usr/bin/env bash
# Shared helpers: run from the repo root, strict mode, logging.
# shellcheck disable=SC2034
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
export MSYS_NO_PATHCONV=1
export PATH="$ROOT/.local/bin:$PATH"
log() { printf '%s %s\n' "$(date -u +%H:%M:%S)" "$*" >&2; }
wait_http() { # wait_http <url> <seconds>
  for _ in $(seq "$2"); do curl -fsS --max-time 3 "$1" >/dev/null 2>&1 && return 0; sleep 2; done
  log "timeout waiting for $1"; return 1
}
