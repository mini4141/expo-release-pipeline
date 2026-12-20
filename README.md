# Expo Release Pipeline

[![ci](https://github.com/mini4141/expo-release-pipeline/actions/workflows/ci.yml/badge.svg)](https://github.com/mini4141/expo-release-pipeline/actions/workflows/ci.yml)

A release pipeline for a React Native (Expo) training app and its Next.js coach dashboard, both on Supabase. GitHub Actions owns versioning (changesets), Android and web builds, store release lanes (fastlane, validate mode) and over-the-air updates published to a **self-hosted expo-updates server** with `production` and `experiment` channels and signed manifests. The app reports its channel and one engagement event, so an experiment can be measured before it is promoted, or rolled back, by one workflow.

```mermaid
flowchart LR
  DEV[changeset merged] --> GA[GitHub Actions]
  GA -->|version + build| AR[Android release artifact]
  GA -->|validate| FL[fastlane lanes]
  GA -->|publish bundle| US[expo-updates server]
  US --> BL[(Blob storage bundles)]
  APP[Expo app production] -->|check update| US
  APPX[Expo app experiment] -->|check update| US
  APP & APPX --> SB[(Supabase)]
  DB[Next.js dashboard] --> SB
```

## Quickstart (Windows, Git Bash, Docker Desktop)

```bash
pnpm install
scripts/dev-up.sh          # Supabase CLI stack, updates server + Azurite, dashboard, two web builds
scripts/test-all.sh        # every test layer, reports in proof/phase1-local/tests/
scripts/ota-publish.sh experiment 1.4.1-exp   # publish an OTA update to one channel
scripts/ota-promote.sh                        # experiment -> production
scripts/ota-promote.sh rollback               # production back to the previous update
scripts/dev-down.sh
```

Android release build: `scripts/android-build.sh` (Expo prebuild and Gradle, needs the Android SDK). Store lanes: `scripts/fastlane-validate.sh`.

## Cloud (Azure, ephemeral)

`scripts/deploy.sh` creates everything with Terraform in `rg-expo-release-pipeline` (Container Apps for the updates server and dashboard, Blob Storage for bundles, ACR, Log Analytics and one Linux VM running self-hosted Supabase), `scripts/cloud-test.sh` runs the suite against it and `scripts/destroy.sh` plus `scripts/verify-destroyed.sh` tear it down. Store uploads need store accounts that do not exist here: the fastlane lanes validate and stop before upload.

## More

- Proof of everything above: [`proof/README.md`](proof/README.md)
- Write-up: [`docs/PORTFOLIO.md`](docs/PORTFOLIO.md)
- Decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md), progress: [`PROGRESS.md`](PROGRESS.md)
