# SPECS.md: Expo Release Pipeline

## 1. Summary

A release pipeline for a sports skills-training product: a **React Native (Expo)** app where athletes log drills, and a **Next.js coach dashboard**, both on **Supabase**. GitHub Actions owns every release step: versioning with changesets, Android and web builds, store release lanes with fastlane, and over-the-air updates published to a **self-hosted expo-updates server** with `production` and `experiment` channels. The app reports which channel it runs and one engagement event, so an experiment can be measured before promotion.

**Demo story:**
1. Merge a changeset; CI bumps the version and builds the Android release artifact and the web build.
2. Run the release lane in validate mode; metadata and version codes pass.
3. Publish an OTA update to `experiment`; only the experiment build receives it.
4. The dashboard shows drill events per channel.
5. Promote the update to `production`, then roll it back with one workflow.
6. Repeat 3 to 5 against the Azure updates server.

## 2. Requirement coverage matrix

Each row is a requirement found in the mapped jobs, in generic words (no company names). `Covered by` points to code or config. `Proof` points to a file in `proof/`.

| Requirement | Covered by | Proof |
|---|---|---|
| DevOps for mobile and web platforms | `.github/workflows/*` | `logs/actions-runs.txt` |
| GitHub Actions | build, version, OTA, promote, rollback workflows | `screenshots/05-actions.png` |
| Expo and EAS | `app/`, `eas.json`, local build path | `logs/android-build.txt` |
| React Native code changes, bug fixes, UI updates | `app/` screens and tests | `tests/jest-app.xml` |
| Store releases (App Store Connect, Google Play) | `fastlane/` lanes in validate mode | `logs/fastlane-validate.txt` |
| Versioning strategy | changesets, runtime version rule | `logs/version-bump.txt` |
| OTA updates | expo-updates server, signed manifests | `logs/ota-manifest.json` |
| A/B testing environments | channels and event counts | `screenshots/03-dashboard-channels.png` |
| Supabase | `supabase/` migrations, RLS, auth | `logs/supabase-migrate.txt` |
| Next.js and React | `dashboard/` | `screenshots/02-dashboard.png` |
| Automated end-to-end and integration tests in CI | Playwright, manifest contract test | `tests/playwright-report/` |

Mapped jobs (internal, kept out of the repo): 40. Headline items: GitHub Actions, Expo, React Native, OTA, store release lanes, Supabase, Next.js.

## 3. Architecture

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

## 4. Repository layout

```
app/          Expo app (expo-router, screens, tests)
dashboard/    Next.js coach dashboard
updates-server/  expo-updates protocol server (Node)
supabase/     migrations, seed, RLS policies
fastlane/     Fastfile, metadata
.changeset/  .github/workflows/  infra/  scripts/  docs/  proof/
```

## 5. Features (end-to-end)

### F1: Versioning and builds
- Changesets set the marketing version; CI run number sets the build number; `runtimeVersion` follows the native fingerprint. Android release build by local EAS build or `expo prebuild` with Gradle; web build with `expo export`.
- **Accept:** the artifact carries the expected version and build number.

### F2: Store release lanes
- `fastlane android release_validate` and `ios release_validate` check metadata, version codes and changelog; upload steps are present but skipped without credentials.
- **Accept:** both lanes pass in validate mode.

### F3: OTA updates with channels
- Updates server implements the expo-updates protocol (manifest, assets, code signing); `scripts/ota-publish.sh <channel>` uploads a bundle.
- **Accept:** the experiment build loads the new bundle; the production build does not.

### F4: Promote and rollback
- `promote.yml` points `production` at the experiment update id; `rollback.yml` points it back.
- **Accept:** both runs succeed and the production build follows each change.

### F5: Supabase and dashboard
- Tables for athletes, drills and events with RLS; email-password auth for coaches (local only); dashboard lists drills and events per channel.
- **Accept:** events from both channels appear in the dashboard.

## 6. Data model

- `athletes(id, name, coach_id)`, `drills(id, athlete_id, kind, reps, ts)`
- `app_events(id, athlete_id, channel, update_id, event, ts)`
- updates server: `updates(id, channel, runtime_version, created_at, bundle_path)`

## 7. Interfaces

- **expo-updates:** `GET /api/manifest` (headers `expo-channel-name`, `expo-runtime-version`), `GET /api/assets`
- **Supabase:** REST through supabase-js; RLS per coach
- **Workflows:** `ci.yml`, `release.yml`, `ota-publish.yml`, `promote.yml`, `rollback.yml`

## 8. Test plan

| Layer | Test |
|---|---|
| Unit | Jest and React Native Testing Library: drill form, channel badge |
| Versioning | unit test for the runtime version rule |
| Contract | manifest response matches the expo-updates protocol fields |
| End-to-end | Playwright: Expo web build on both channels, dashboard events |
| Release | fastlane validate lanes |

## 9. Phase 1: Local

Supabase CLI runs the local stack; the updates server and the dashboard run in Docker Compose; two Expo web builds point at the two channels; Android build runs on the host with the Android SDK.

- [ ] `tests/`: Jest, Playwright reports
- [ ] `logs/`: version-bump, android-build, fastlane-validate, ota-manifest.json, supabase-migrate, actions-runs
- [ ] `screenshots/01-app-production.png`, `02-dashboard.png`, `03-dashboard-channels.png`, `04-app-experiment.png`, `05-actions.png`

## 10. Phase 2: Cloud (Azure)

| Local | Azure |
|---|---|
| updates server container | Container Apps |
| local bundle folder | Blob Storage |
| Supabase CLI stack | Supabase self-hosted Compose on one Linux VM |
| dashboard container | Container Apps |
| local registry | ACR |

`scripts/deploy.sh`:
1. `terraform apply` creates the group, Container Apps environment, ACR, storage account, VM and Log Analytics.
2. Start Supabase on the VM with cloud-init; run migrations.
3. Build and push the updates server and dashboard; create the apps.
4. Run the OTA publish, promote and rollback against the cloud server, then the Playwright suite.

- [ ] `screenshots/01-cloud-dashboard-channels.png`
- [ ] `logs/cloud-ota.txt`, `resources.txt`

## 11. Phase 3: Destroy

`destroy.sh` scales apps to 0, empties ACR and the bundle container, then deletes the resource group. `verify-destroyed.sh` checks for no resource group, VM, disk, public IP, storage account or ACR.

## 12. Out of scope

No real store uploads, no iOS device build (no macOS host), no push notifications, no 3D or sensor features.
