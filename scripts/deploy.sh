#!/usr/bin/env bash
# Phase 2: Terraform (platform + VM, then apps), images to ACR, Supabase migrations on the VM, resource list.
. "$(dirname "$0")/lib.sh"
. scripts/azure-env.sh
OUT=proof/phase2-cloud; mkdir -p "$OUT/logs" "$OUT/tests" "$OUT/screenshots" .local
TAG=${IMAGE_TAG:-v$(date -u +%H%M%S)}
[ -f .local/cloud-start.txt ] || date -u +%FT%TZ > .local/cloud-start.txt
log "cloud window started $(cat .local/cloud-start.txt)"
bash scripts/gen-keys.sh >/dev/null
node scripts/gen-cloud-secrets.mjs
set -a; . .local/cloud-secrets.env; set +a
export TF_VAR_jwt_secret="$JWT_SECRET" TF_VAR_anon_key="$ANON_KEY" TF_VAR_service_key="$SERVICE_KEY" TF_VAR_ota_admin_token="$OTA_ADMIN_TOKEN"
TF_VAR_ota_signing_key="$(cat .local/keys/private-key.pem)"; export TF_VAR_ota_signing_key

log "stage 1: platform (group, ACR, storage, Log Analytics, environment, VNet, Supabase VM)"
tf init -input=false >/dev/null
tf apply -input=false -auto-approve -var deploy_apps=false | tail -3

ACR=$(out acr_name); REG=$(out acr_login_server); SB=$(out supabase_url)
log "build and push images ($TAG) to $REG"
az acr login --subscription "$SUB" -n "$ACR" >/dev/null
docker build -q -t "$REG/erp/updates-server:$TAG" --label project=expo-release-pipeline updates-server >/dev/null
docker build -q -f dashboard/Dockerfile -t "$REG/erp/dashboard:$TAG" --label project=expo-release-pipeline . >/dev/null
for i in updates-server dashboard; do docker push -q "$REG/erp/$i:$TAG" >/dev/null; done

log "stage 2: container apps (updates server, dashboard)"
tf apply -input=false -auto-approve -var deploy_apps=true -var image_tag="$TAG" | tail -3
UPDATES=$(out updates_url); DASH=$(out dashboard_url)

log "wait for Supabase on the VM ($SB)"
wait_http "$SB/auth/v1/health" 900
vm() { az vm run-command invoke --subscription "$SUB" -g "$RG" -n "$(out vm_name)" --command-id RunShellScript --scripts "$1" --query "value[0].message" -o tsv; }
SQL=$(cat supabase/migrations/*.sql supabase/seed.sql | base64 -w0)
for _ in $(seq 30); do
  R=$(vm "docker exec supabase-db-1 psql -U postgres -tAc \"select count(*) from storage.buckets\" 2>&1 || true")
  echo "$R" | grep -qE '^\[stdout\]' && ! echo "$R" | grep -q ERROR && break; sleep 10
done
log "apply migrations and seed on the VM"
vm "echo $SQL | base64 -d | docker exec -i supabase-db-1 psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q" | tee "$OUT/logs/supabase-migrate-cloud.txt" | redact
wait_http "$UPDATES/healthz" 300; wait_http "$DASH/healthz" 300

{ echo "# Deployed resources @ $(date -u +%FT%TZ) (subscription redacted)"; echo "updates server: $UPDATES"; echo "dashboard: $DASH"; echo "supabase gateway: <vm-ip>:8000"; echo
  az resource list --subscription "$SUB" -g "$RG" --query "[].{name:name, type:type, location:location}" -o table
} | redact > "$OUT/resources.txt"
printf 'UPDATES_SERVER_URL=%s\nDASH_URL=%s\nSUPABASE_URL=%s\nUPDATES_ADMIN_TOKEN=%s\nSUPABASE_ANON_KEY=%s\n' "$UPDATES" "$DASH" "$SB" "$OTA_ADMIN_TOKEN" "$ANON_KEY" > .local/cloud.env
log "deployed: updates $UPDATES, dashboard $DASH"
