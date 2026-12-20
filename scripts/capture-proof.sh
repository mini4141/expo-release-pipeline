#!/usr/bin/env bash
# Usage: scripts/capture-proof.sh <local|cloud>  Captures screenshots and logs into proof/phaseN-*/.
. "$(dirname "$0")/lib.sh"
phase="${1:?local|cloud}"
if [ "$phase" = local ]; then OUT=proof/phase1-local; PREFIX=""; else OUT=proof/phase2-cloud; PREFIX="cloud-"; fi
mkdir -p "$OUT/screenshots" "$OUT/logs" "$OUT/tests"
gh run list --limit 15 --json workflowName,displayTitle,conclusion,status,createdAt,databaseId > .local/actions-runs.json 2>/dev/null || echo '[]' > .local/actions-runs.json
node scripts/capture-shots.mjs "$OUT/screenshots" "$PREFIX"
if [ "$phase" = local ]; then
  rt="$(node app/scripts/runtime-version.cjs)"
  curl -fsS "http://127.0.0.1:3100/api/manifest?channel=experiment&runtime-version=$rt&platform=android" -D - | tr -d '\r' > "$OUT/logs/ota-manifest.json"
  node -e 'const t=require("fs").readFileSync(process.argv[1],"utf8");const m=t.match(/\{"id"[\s\S]*?\}\s*\n--/);console.log(t.split("\n").filter(l=>/^(HTTP|expo-|content-type)/i.test(l)).join("\n"));if(m)console.log(JSON.stringify(JSON.parse(m[0].replace(/\n--$/,"")),null,2))' "$OUT/logs/ota-manifest.json" > "$OUT/logs/ota-manifest.tmp" && mv "$OUT/logs/ota-manifest.tmp" "$OUT/logs/ota-manifest.json"
  gh run list --limit 15 > "$OUT/logs/actions-runs.txt" 2>&1 || true
  cp .local/build-info.txt "$OUT/logs/android-build.txt" 2>/dev/null || true
fi
echo "captured $phase proof into $OUT"
