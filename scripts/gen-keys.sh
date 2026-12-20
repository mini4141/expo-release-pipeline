#!/usr/bin/env bash
# Generates the OTA code-signing key pair and a self-signed certificate into .local/keys (gitignored).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .local/keys
if [ ! -f .local/keys/private-key.pem ]; then
  export MSYS_NO_PATHCONV=1
  openssl genrsa -out .local/keys/private-key.pem 2048 2>/dev/null
  openssl req -new -x509 -key .local/keys/private-key.pem -out .local/keys/certificate.pem -days 30 \
    -subj "/CN=expo-release-pipeline OTA signing (demo)"
  openssl rsa -in .local/keys/private-key.pem -pubout -out .local/keys/public-key.pem 2>/dev/null
  chmod 644 .local/keys/*.pem  # demo key, read by the non-root container user
  echo "generated OTA signing key pair in .local/keys"
else
  echo "OTA signing key pair already present"
fi
