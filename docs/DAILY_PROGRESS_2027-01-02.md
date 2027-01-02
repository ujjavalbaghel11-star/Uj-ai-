# UJ AI engineering update — 2027-01-02

## Work completed
- Continued on the existing `fix/package-version-sync-20261224` branch; no new project was created.
- Added a Service Worker regression test asserting that successful online navigation responses (including account routes) are never written to Cache Storage.
- Existing policy remains: only exact same-origin static app-shell assets without query strings are cache-write eligible; API and cross-origin requests bypass interception; navigation may use offline shell fallback but is not cached.
- Re-read the existing Service Worker and test source before making the change.

## Verification
- The previous commit `218f47318279f9ee84a0665a2915c5a0d66e6863` has a successful Vercel status check.
- The new test commit is `ed0f542879fa6642bf1d45b7783d20e856450da5`.
- GitHub currently reports no workflow run and no status checks for the new commit. The new test has therefore not been claimed as executed or passed in CI.
- No local repository checkout/runtime was available in this run to execute Node tests.

## Connected infrastructure check
- Render workspace inventory returned two existing web services: `Uj-ai--1` and `Uj-ai-`.
- Render Postgres inventory returned no database instances.
- No service settings, environment variables, deployment, database, or production data were changed.
- No secrets were read or modified.

## Current technical decisions
- Official Capacitor support policy currently lists v9 as active, v8 as maintenance, and v7 as end-of-support. Capacitor 9 requires Node 24, Xcode 27, and Android Studio 2026.1.4; v8 requires Node 22, Xcode 26, and Android Studio 2025.2.1. Keep the existing Capacitor 7 dependency unchanged until native plugin and CI compatibility can be checked in a dedicated migration branch.
- Render Free Postgres is unsuitable for durable production chat history: 1 GB, 30-day expiry, and no managed backups.

## Next steps
1. Confirm GitHub Actions runs for commit `ed0f542879fa6642bf1d45b7783d20e856450da5`; if no workflow is triggered, inspect PR #24 workflow triggers and permissions.
2. Execute full test suite and Android debug build on the updated branch; do not reuse an older APK as evidence for this commit.
3. Review package-lock audit findings before changing dependencies.
4. Continue staging database and backup/restore planning without provisioning paid resources or touching production.
5. Keep preview and integrations scaffold clearly labelled until provider and real-device behavior is verified.
