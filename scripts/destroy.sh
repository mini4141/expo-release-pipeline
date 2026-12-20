#!/usr/bin/env bash
# Phase 3: idempotent. Scales the apps away, empties ACR and the bundle container, then destroys everything Terraform
# created (falls back to deleting the resource group).
. "$(dirname "$0")/lib.sh"
. scripts/azure-env.sh
mkdir -p .local
if [ "$(az group exists --subscription "$SUB" -n "$RG")" != true ]; then log "resource group $RG does not exist: nothing to do"; exit 0; fi
export TF_VAR_jwt_secret=x TF_VAR_anon_key=x TF_VAR_service_key=x TF_VAR_ota_admin_token=x TF_VAR_ota_signing_key=x
tf init -input=false >/dev/null
log "remove the container apps first: terraform apply -var deploy_apps=false"
tf apply -input=false -auto-approve -var deploy_apps=false | tail -1 || true
ACR=$(az acr list --subscription "$SUB" -g "$RG" --query "[0].name" -o tsv 2>/dev/null || true)
if [ -n "$ACR" ]; then
  log "empty ACR $ACR"
  for r in $(az acr repository list --subscription "$SUB" -n "$ACR" -o tsv 2>/dev/null); do
    az acr repository delete --subscription "$SUB" -n "$ACR" --repository "$r" --yes -o none || true
  done
fi
SA=$(az storage account list --subscription "$SUB" -g "$RG" --query "[0].name" -o tsv 2>/dev/null || true)
if [ -n "$SA" ]; then
  log "empty the bundle container in $SA"
  KEY=$(az storage account keys list --subscription "$SUB" -n "$SA" --query "[0].value" -o tsv 2>/dev/null || true)
  [ -n "$KEY" ] && az storage blob delete-batch --account-name "$SA" --account-key "$KEY" -s bundles -o none 2>/dev/null || true
fi
log "terraform destroy"
if ! tf destroy -input=false -auto-approve -var deploy_apps=true | tail -3; then
  log "terraform destroy failed: deleting the resource group directly"
  az group delete --subscription "$SUB" -n "$RG" --yes
fi
date -u +%FT%TZ > .local/cloud-end.txt
log "destroy finished $(cat .local/cloud-end.txt)"
