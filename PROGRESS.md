# PROGRESS

Started: 2026-12-19T18:58:41Z  (cloud window start is written below when the first cloud resource is created)

## Baseline (before any work)
- Free space on C: 46.91 GB
- Docker: 3 images, 10 volumes, 0 B build cache; containers roblox-trend-analytics-postgres-1, casebook-embeddings, casebook-vector-db (not ours); networks bridge, host, none, kind, casebook_default, roblox-trend-analytics_default; no kind clusters of ours
- Present at baseline: Node 24.12, pnpm 12.3.4, JDK 21, Terraform 1.17.2, Azure CLI; not present: Android SDK, Supabase CLI, EAS CLI, fastlane
- Caches: pnpm store C:\Users\ThinkPad\AppData\Local\pnpm\store\v11, npm cache AppData\Local\npm-cache, terraform plugin cache ~/.terraform.d/plugin-cache, ms-playwright browsers (chromium-1255 present)

## Coverage matrix (SPECS §2)
- [ ] DevOps for mobile and web platforms: `.github/workflows/*` -> `logs/actions-runs.txt`
- [ ] GitHub Actions: build, version, OTA, promote, rollback workflows -> `screenshots/05-actions.png`
- [ ] Expo and EAS: `app/`, `eas.json`, local build path -> `logs/android-build.txt`
- [ ] React Native code changes, UI updates: `app/` screens and tests -> `tests/jest-app.xml`
- [ ] Store releases: `fastlane/` lanes in validate mode -> `logs/fastlane-validate.txt`
- [ ] Versioning strategy: changesets, runtime version rule -> `logs/version-bump.txt`
- [ ] OTA updates: expo-updates server, signed manifests -> `logs/ota-manifest.json`
- [ ] A/B testing environments: channels and event counts -> `screenshots/03-dashboard-channels.png`
- [ ] Supabase: migrations, RLS, auth, storage -> `logs/supabase-migrate.txt`
- [ ] Next.js and React: `dashboard/` -> `screenshots/02-dashboard.png`
- [ ] Automated end-to-end and integration tests in CI: Playwright, manifest contract test -> `tests/playwright-report/`

## Phase 0: scaffold
- [x] repo layout, README, PROGRESS, DECISIONS, .gitignore, .gitattributes, .env.example, CI workflow

## Phase 1: local (SPECS §9)
- [ ] `tests/`: Jest, Playwright reports
- [ ] `logs/`: version-bump, android-build, fastlane-validate, ota-manifest.json, supabase-migrate, actions-runs
- [ ] `screenshots/01-app-production.png`, `02-dashboard.png`, `03-dashboard-channels.png`, `04-app-experiment.png`, `05-actions.png`
- [ ] `scripts/test-all.sh` green, CI green on main

## Phase 2: cloud (SPECS §10)
- [ ] `screenshots/cloud-01-app-production.png` ... (the five screenshots against the cloud endpoints; `cloud-02-dashboard.png`, `cloud-03-dashboard-channels.png`)
- [ ] `logs/cloud-ota.txt`, `resources.txt`

## Phase 3: destroy (SPECS §11)
- [ ] `destroy.sh` run, `verify-destroyed.sh` exit 0, output in `proof/phase3-destroy/verify-destroyed.txt`

## Phase 4: write-up
- [ ] `docs/PORTFOLIO.md`, `README.md`, `proof/README.md`, `docs/AI_USAGE.md`, pushed
