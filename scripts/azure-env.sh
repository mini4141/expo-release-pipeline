#!/usr/bin/env bash
# Azure context for deploy/destroy/verify: subscription from `az account show`, passed explicitly everywhere.
SUB=$(az account show --query id -o tsv 2>/dev/null) || true
if [ -z "${SUB:-}" ]; then echo "az account show failed: run 'az login' first" >&2; exit 1; fi
export SUB RG=rg-expo-release-pipeline LOCATION=southeastasia
export TF_IN_AUTOMATION=1 TF_VAR_subscription_id="$SUB" TF_PLUGIN_CACHE_DIR="$(cygpath -m "$HOME" 2>/dev/null || echo "$HOME")/.terraform.d/plugin-cache"
tf() { terraform -chdir=infra "$@"; }
out() { tf output -raw "$1"; }
redact() { sed -E "s/$SUB/<subscription>/g; s#/subscriptions/[0-9a-f-]{36}#/subscriptions/<subscription>#g; s/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/<id>/g; s/[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}/<ip>/g"; }
