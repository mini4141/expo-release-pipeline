#!/usr/bin/env bash
# Phase 2 tests and proof against the deployed stack: OTA publish/promote/rollback on the cloud server, Playwright, screenshots.
. "$(dirname "$0")/lib.sh"
. scripts/azure-env.sh
OUT=proof/phase2-cloud; mkdir -p "$OUT/logs" "$OUT/tests" "$OUT/screenshots"
set -a; . .local/cloud.env; set +a
export PUBLIC_UPDATES_URL="$UPDATES_SERVER_URL" PUBLIC_SUPABASE_URL="$SUPABASE_URL" PUBLIC_SUPABASE_ANON_KEY="$SUPABASE_ANON_KEY"
cp .local/cloud.env .local/env  # web builds read .local/env
log "build the two web channels against the cloud endpoints"
bash scripts/build-web.sh
[ -f .local/serve-web.pid ] && kill "$(cat .local/serve-web.pid)" 2>/dev/null || true
nohup node scripts/serve-web.mjs > .local/serve-web.log 2>&1 &
echo $! > .local/serve-web.pid
sleep 2
RC=0
log "playwright against the cloud"
pnpm exec playwright test 2>&1 | sed -E 's/\x1b\[[0-9;]*[A-Za-z]//g' | grep -v '^{' | redact | tee "$OUT/tests/playwright-cloud.txt" || RC=1
cp reports/playwright.xml "$OUT/tests/playwright-cloud.xml" 2>/dev/null || true
{ echo "# cloud OTA (updates server on Container Apps, bundles in Blob Storage) @ $(date -u +%FT%TZ)"
  rt=$(node app/scripts/runtime-version.cjs)
  node scripts/ota-admin.mjs state | redact
  node scripts/ota-check.mjs "$rt" | redact
  az storage blob list --subscription "$SUB" --account-name "$(out storage_account)" -c bundles --auth-mode key --account-key "$(az storage account keys list --subscription "$SUB" -n "$(out storage_account)" --query '[0].value' -o tsv)" --query "[].{name:name,size:properties.contentLength}" -o table | head -12
} > "$OUT/logs/cloud-ota.txt" 2>&1 || true
log "Log Analytics: updates server publish/promote/rollback lines"
WS=$(out law_customer_id)
Q='ContainerAppConsoleLogs_CL | where ContainerAppName_s == "updates-server" and (Log_s has "publish" or Log_s has "promote" or Log_s has "rollback") | project TimeGenerated, Log_s | order by TimeGenerated asc | take 30'
for _ in $(seq 20); do
  R=$(az rest --method post --url "https://api.loganalytics.io/v1/workspaces/$WS/query" --resource https://api.loganalytics.io --body "{\"query\": $(printf '%s' "$Q" | node -p 'JSON.stringify(require("fs").readFileSync(0,"utf8"))')}" 2>/dev/null || true)
  echo "$R" | grep -q '"Log_s"' && break; sleep 20
done
echo "$R" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const t=JSON.parse(s).tables[0];for(const r of t.rows)console.log(r[0],r[1])}catch{console.log("no rows yet")}})' | redact > "$OUT/logs/log-analytics-updates.txt"
bash scripts/capture-proof.sh cloud || RC=1
exit $RC
