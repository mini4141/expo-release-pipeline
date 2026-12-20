# AI usage

Claude Code wrote most of the first draft of this repository from `SPECS.md` and `CLAUDE.md`: the updates server, the Expo app, the dashboard, the workflows, the Terraform and the scripts.

How the output was reviewed and tested:

- Every layer has a test that fails if the code is wrong: Jest and React Native Testing Library for the app, a versioning unit test, a protocol contract test and the OTA channel test for the updates server, Playwright for the web builds and the dashboard.
- Behaviour was checked against running systems, not only against the code: the local Supabase stack with RLS (an anonymous client can insert but not read; a coach reads only their own athletes), the Gradle build, then the same suite against Azure.
- Failures found along the way are recorded in `PROGRESS.md` and `docs/DECISIONS.md` instead of being edited out.
- Secrets never leave `.local/`: keys, certificates, Terraform state and cloud secrets are generated per run and gitignored. Proof files are redacted before they are saved.
