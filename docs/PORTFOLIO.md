# Expo release pipeline: versioned builds, store lanes and self-hosted OTA with A/B channels

## Problem

Mobile teams ship slowly when builds, versions and updates are manual. This project automates one slice end to end for an Expo training app: GitHub Actions versions and builds the app, fastlane validates store releases, a self-hosted expo-updates server publishes over-the-air updates to a `production` and an `experiment` channel, and a Next.js coach dashboard on Supabase measures engagement per channel. The one provable behaviour: an update reaches only the experiment channel, is measured, and is promoted or rolled back by one workflow.

## Architecture

```mermaid
flowchart LR
  CS[changeset] --> GA[GitHub Actions]
  GA -->|version + run number| BUILD[Expo prebuild + Gradle APK]
  GA -->|validate| FL[fastlane supply / pilot]
  GA -->|publish / promote / rollback| US[Updates server on Container Apps]
  US --> BL[(Blob Storage bundles)]
  APP[App on production] -->|manifest check| US
  APPX[App on experiment] -->|manifest check| US
  APP & APPX -->|channel + engagement event| SB[(Supabase on Linux VM)]
  DASH[Next.js dashboard on Container Apps] --> SB
  US -.logs.-> LA[Log Analytics]
  ACR[ACR] --> US
```

## Stack and requirements

| Requirement | Where |
|---|---|
| TypeScript, Bash | app, server, dashboard; `scripts/` |
| Expo SDK, expo-router, expo-updates, runtime version, channels | `app/`, `app/app.config.ts`, `app/versioning.js` |
| EAS build config, local build path | `app/eas.json`, `scripts/android-build.sh` (prebuild + Gradle) |
| fastlane `supply` and `pilot` in validate mode | `fastlane/`, `scripts/fastlane-validate.sh` |
| changesets for version, CI run number for build number | `.changeset/`, `release.yml`, `app/versioning.js` |
| Self-hosted expo-updates server, signed manifests, two channels | `updates-server/` |
| Supabase: PostgreSQL, Auth, Storage, RLS, CLI | `supabase/`, `infra/supabase/` |
| Next.js 15, App Router, React 19 | `dashboard/` |
| Jest, RNTL, Playwright | `app/__tests__`, `updates-server/test`, `e2e/` |
| GitHub Actions: build matrix, versioning, OTA publish, promote, rollback | `.github/workflows/` |
| Azure Container Apps, Blob, Linux VM, ACR, Log Analytics | `infra/` |
| Terraform (azurerm) | `infra/` |
| Markdown, Mermaid | `docs/`, `README.md` |

## Proof

| | |
|---|---|
| Production channel keeps 1.4.0 | ![production](../proof/phase1-local/screenshots/01-app-production.png) |
| Experiment channel gets 1.4.1-exp | ![experiment](../proof/phase1-local/screenshots/04-app-experiment.png) |
| Dashboard events per channel | ![channels](../proof/phase1-local/screenshots/03-dashboard-channels.png) |
| Actions runs: publish, promote, rollback | ![actions](../proof/phase1-local/screenshots/05-actions.png) |
| Same flow in Azure | ![cloud experiment](../proof/phase2-cloud/screenshots/cloud-04-app-experiment.png) |
| Cloud dashboard | ![cloud channels](../proof/phase2-cloud/screenshots/cloud-03-dashboard-channels.png) |

Tests: `proof/phase1-local/tests/summary.txt` (5/5 layers), cloud run in `proof/phase2-cloud/tests/`. Teardown: `proof/phase3-destroy/verify-destroyed.txt`. Full index: `proof/README.md`.

## Scope note

Store uploads need store accounts that do not exist here. The fastlane lanes validate metadata and the version code and stop before upload. The Android build uses a generated debug keystore; no signing keys or tokens are committed.

## What was hard

- The Windows 260-character path limit breaks the React Native CMake build even at a short path, so the APK is built in a Linux container; CI builds on ubuntu.
- pnpm 12 ignores `.npmrc`; `nodeLinker` and build allow-lists live in `pnpm-workspace.yaml`.
- Changesets skip private workspace packages unless `privatePackages.version` is enabled.
- Self-hosted GoTrue rejected logins until `GOTRUE_JWT_AUD=authenticated` was set.
- Actions cannot create pull requests by default, so the release workflow commits the version bump directly.
- The expo-updates protocol had to be implemented (multipart manifests, RSA signatures) rather than using a hosted service.

## Cloud cost

Roughly USD 1 for a window of about 1 h 45 min (one FX2ms v2 VM, Container Apps consumption, ACR Basic, Standard LRS, Log Analytics). Everything was destroyed afterwards.

## Reproduce

1. `pnpm install`, then `scripts/dev-up.sh` and `scripts/test-all.sh` for the local stack and every test layer.
2. Push a changeset to trigger the release, then run the ota-publish, promote and rollback workflows.
3. `az login`, then `scripts/deploy.sh`, `scripts/cloud-test.sh`, `scripts/destroy.sh`, `scripts/verify-destroyed.sh`.
