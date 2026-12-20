# Proof index

Every artifact on one line, with what it proves. Screenshots are produced by `scripts/capture-proof.sh`, tests by `scripts/test-all.sh` and `scripts/cloud-test.sh`.

## Phase 1: local (Docker, Supabase CLI stack, Azurite, host tooling)

| File | Proves |
|---|---|
| `phase1-local/tests/summary.txt` | `scripts/test-all.sh`: lint/types, Jest, updates-server contract, fastlane validate and Playwright all PASS |
| `phase1-local/tests/jest-app.xml` | Jest and React Native Testing Library: drill form, quick sprint preset, channel badge, channel check, versioning rule (JUnit) |
| `phase1-local/tests/updates-server.xml` | expo-updates protocol contract (signed manifest verifies with the public key), headline OTA channel test, runtime-version isolation, admin auth |
| `phase1-local/tests/playwright.xml`, `playwright-report/` | Playwright end to end on both Expo web builds and the dashboard: experiment gets `1.4.1-exp`, production keeps `1.4.0`, events per channel, promote and rollback |
| `phase1-local/logs/version-bump.txt` | A GitHub Actions run (`release`) runs changesets and commits 1.4.0 -> 1.4.1 |
| `phase1-local/logs/android-build.txt` | The Android release APK built by Expo prebuild and Gradle carries version 1.4.1 and versionCode 10401001 (version and CI build number) |
| `phase1-local/logs/fastlane-validate.txt` | Both fastlane lanes pass in validate mode (metadata, version code); upload is skipped without store credentials |
| `phase1-local/logs/ota-manifest.json` | The signed manifest a device on `experiment` receives: headers, launch asset hash, runtime version, release label |
| `phase1-local/logs/supabase-migrate.txt` | Supabase CLI applies the migration (tables, RLS, storage bucket) and the seed |
| `phase1-local/logs/actions-runs.txt`, `actions-ota.txt` | Actions runs: ci, release, ota-publish, promote, rollback; `actions-ota.txt` shows what each channel serves before and after every OTA run |
| `phase1-local/screenshots/01-app-production.png` | Expo web build on the `production` channel showing release 1.4.0 and a logged drill |
| `phase1-local/screenshots/04-app-experiment.png` | Expo web build on the `experiment` channel showing release 1.4.1-exp |
| `phase1-local/screenshots/02-dashboard.png` | Next.js coach dashboard (signed-in coach, RLS applies) |
| `phase1-local/screenshots/03-dashboard-channels.png` | Engagement events counted per channel |
| `phase1-local/screenshots/05-actions.png` | The Actions runs, rendered from `gh run list` |
