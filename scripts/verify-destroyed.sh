#!/usr/bin/env bash
# Exits non-zero if anything billable from this project is left. Direct calls are authoritative; the tag query can lag.
. "$(dirname "$0")/lib.sh"
. scripts/azure-env.sh
FAIL=0
check() { if [ -z "$2" ] || [ "$2" = 0 ] || [ "$2" = false ]; then echo "OK    $1"; else echo "FAIL  $1: $2"; FAIL=1; fi; }
echo "verify-destroyed @ $(date -u +%FT%TZ) (subscription redacted, region $LOCATION)"
check "resource group $RG exists" "$(az group exists --subscription "$SUB" -n "$RG")"
check "virtual machines vm-erp-supabase" "$(az vm list --subscription "$SUB" --query "length([?name=='vm-erp-supabase'])" -o tsv)"
check "managed disks of the VM" "$(az resource list --subscription "$SUB" --resource-type Microsoft.Compute/disks --query "length([?contains(name,'vm-erp-supabase')])" -o tsv)"
check "public IPs pip-erp-vm" "$(az network public-ip list --subscription "$SUB" --query "length([?name=='pip-erp-vm'])" -o tsv)"
check "storage accounts sterp*" "$(az storage account list --subscription "$SUB" --query "length([?starts_with(name,'sterp')])" -o tsv)"
check "container registries acrerp*" "$(az acr list --subscription "$SUB" --query "length([?starts_with(name,'acrerp')])" -o tsv)"
check "Container Apps environments cae-erp" "$(az resource list --subscription "$SUB" --resource-type Microsoft.App/managedEnvironments --query "length([?name=='cae-erp'])" -o tsv)"
check "Container Apps in $RG" "$(az resource list --subscription "$SUB" --resource-type Microsoft.App/containerApps --query "length([?resourceGroup=='$RG'])" -o tsv)"
check "Log Analytics workspaces law-erp-*" "$(az monitor log-analytics workspace list --subscription "$SUB" --query "length([?starts_with(name,'law-erp-')])" -o tsv)"
check "managed environment infrastructure groups ME_cae-erp*" "$(az group list --subscription "$SUB" --query "length([?starts_with(name,'ME_cae-erp')])" -o tsv)"
echo "--- tag query (Project=expo-release-pipeline)"
T=$(az resource list --subscription "$SUB" --tag Project=expo-release-pipeline --query "[].id" -o tsv | redact)
if [ -n "$T" ]; then echo "$T"; echo "NOTE  the tag index lags deletions; the direct checks above are authoritative"; else echo "OK    no tagged resources"; fi
[ $FAIL = 0 ] && echo "RESULT: nothing billable remains" || echo "RESULT: BILLABLE RESOURCES REMAIN"
exit $FAIL
