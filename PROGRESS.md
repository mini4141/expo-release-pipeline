# PROGRESS

Started: 2026-12-19T18:58:41Z  (cloud window start is written below when the first cloud resource is created)

## Baseline (before any work)
- Free space on C: 46.91 GB
- Docker: 3 images, 10 volumes, 0 B build cache; containers roblox-trend-analytics-postgres-1, casebook-embeddings, casebook-vector-db (not ours); networks bridge, host, none, kind, casebook_default, roblox-trend-analytics_default; no kind clusters of ours
- Present at baseline: Node 24.12, pnpm 12.3.4, JDK 21, Terraform 1.17.2, Azure CLI; not present: Android SDK, Supabase CLI, EAS CLI, fastlane
- Caches: pnpm store C:\Users\ThinkPad\AppData\Local\pnpm\store\v11, npm cache AppData\Local\npm-cache, terraform plugin cache ~/.terraform.d/plugin-cache, ms-playwright browsers (chromium-1255 present)

## Coverage matrix (SPECS §2)
- [x] DevOps for mobile and web platforms: `.github/workflows/*` -> `logs/actions-runs.txt`
- [x] GitHub Actions: build, version, OTA, promote, rollback workflows -> `screenshots/05-actions.png`
- [x] Expo and EAS: `app/`, `eas.json`, local build path -> `logs/android-build.txt`
- [x] React Native code changes, UI updates: `app/` screens and tests -> `tests/jest-app.xml`
- [x] Store releases: `fastlane/` lanes in validate mode -> `logs/fastlane-validate.txt`
- [x] Versioning strategy: changesets, runtime version rule -> `logs/version-bump.txt`
- [x] OTA updates: expo-updates server, signed manifests -> `logs/ota-manifest.json`
- [x] A/B testing environments: channels and event counts -> `screenshots/03-dashboard-channels.png`
- [x] Supabase: migrations, RLS, auth, storage -> `logs/supabase-migrate.txt`
- [x] Next.js and React: `dashboard/` -> `screenshots/02-dashboard.png`
- [x] Automated end-to-end and integration tests in CI: Playwright, manifest contract test -> `tests/playwright-report/`

## Phase 0: scaffold
- [x] repo layout, README, PROGRESS, DECISIONS, .gitignore, .gitattributes, .env.example, CI workflow

## Phase 1: local (SPECS §9)
- [x] `tests/`: Jest, Playwright reports
- [x] `logs/`: version-bump, android-build, fastlane-validate, ota-manifest.json, supabase-migrate, actions-runs
- [x] `screenshots/01-app-production.png`, `02-dashboard.png`, `03-dashboard-channels.png`, `04-app-experiment.png`, `05-actions.png`
- [x] `scripts/test-all.sh` green, CI green on main

## Phase 2: cloud (SPECS §10)
- [x] `screenshots/cloud-01-app-production.png` ... (the five screenshots against the cloud endpoints; `cloud-02-dashboard.png`, `cloud-03-dashboard-channels.png`)
- [x] `logs/cloud-ota.txt`, `resources.txt`

## Phase 3: destroy (SPECS §11)
- [x] `destroy.sh` run, `verify-destroyed.sh` exit 0, output in `proof/phase3-destroy/verify-destroyed.txt`

## Phase 4: write-up
- [x] `docs/PORTFOLIO.md`, `README.md`, `proof/README.md`, `docs/AI_USAGE.md`, pushed

## Notes
- Phase 1 done 2026-12-20: test-all 5/5 PASS, CI green on main (ci run 50579374026), proof in `proof/phase1-local/`.
- Android: a Windows host build fails on the 260-character path limit in CMake object paths (also at `C:\b`); the APK is built by `scripts/android-build-docker.sh` in a Linux container (same Gradle build). CI builds it on ubuntu.
- Phase 2 done 2026-12-20: cloud window 04:23Z to 05:07Z (about 1 h 45 min), cloud Playwright 4/4. Issue found in the cloud: GoTrue needs GOTRUE_JWT_AUD=authenticated (fixed in infra compose). deploy.sh was started twice by mistake (second run hit the state lock, harmless).
- Phase 3 done 2026-12-20: destroy.sh then verify-destroyed.sh exit 0.
