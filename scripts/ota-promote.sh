#!/usr/bin/env bash
# Usage: scripts/ota-promote.sh   (experiment -> production)   |   scripts/ota-promote.sh rollback
set -euo pipefail
cd "$(dirname "$0")/.."
runtime="$(node app/scripts/runtime-version.cjs)"
if [ "${1:-}" = "rollback" ]; then
  node scripts/ota-admin.mjs rollback production "$runtime"
else
  node scripts/ota-admin.mjs promote experiment production "$runtime"
fi
