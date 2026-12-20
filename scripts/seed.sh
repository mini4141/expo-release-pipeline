#!/usr/bin/env bash
# Resets the local database to the migrations plus supabase/seed.sql (demo coach, one athlete).
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$PWD/.local/bin:$PATH"
supabase db reset --local 2>&1 | tail -3
