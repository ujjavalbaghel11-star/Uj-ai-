# Capacitor migration decision — 2026-12-30

## Current verified baseline

- Existing branch: `fix/package-version-sync-20261224`
- Current package version: `3.2.19`
- Node engine: `>=22.13.0`
- Capacitor packages: `@capacitor/core`, `@capacitor/android`, and `@capacitor/cli` at `^7.4.3`.
- Android debug CI run #402 succeeded for commit `456e25f84fd1732816835ccd5fbf09c037b47b91`; the run executed dependency install, syntax checks, automated tests, Android SDK setup, Capacitor sync, debug APK build, and artifact upload.
- No iOS build or physical-device verification is established by that Android workflow.

## Support and migration decision

The official Capacitor support policy checked on 2026-12-30 lists v7 extended support as ending on 2026-12-08. Keeping v7 indefinitely is therefore not an acceptable long-term maintenance plan.

Capacitor v8 is the lower-risk bridge target for this repository's current Node 22 baseline:
- v8 minimum Node: 22
- v8 minimum Xcode: 26.0
- v8 minimum Android Studio: 2025.2.1
- v8 minimum iOS: 15.0
- v8 minimum Android: 7.0 / API 24

Capacitor v9 is not selected for the first migration because its published baseline requires Node 24, Xcode 27.0, and Android Studio 2026.1.4. Adopt v9 only after the CI runner, native toolchains, and plugin compatibility have been verified.

## Required migration gates

1. Create a separate migration branch; do not change the production/default branch directly.
2. Upgrade all Capacitor core, Android, CLI, and plugin packages as a compatible set; regenerate the lockfile with the chosen Node/npm toolchain.
3. Run `npm ci`, `npm run check`, and the complete `npm test` suite.
4. Run `npx cap sync android` and the Android debug build in CI.
5. Add an iOS runner job on macOS with Xcode 26; run `npx cap sync ios` and an unsigned simulator build.
6. Verify WebAuthn/passkey, speech-recognition plugin, native origin/CORS, deep links, and safe-area behavior on the target versions.
7. Review dependency advisories and release notes; do not force-fix or introduce major upgrades without resolving compatibility.
8. Keep this migration unmerged and undeployed until all required checks pass and the user approves the release.

## Infrastructure boundary

Render inventory on 2026-12-30 showed two existing web services, both on `main`, and no PostgreSQL instances. No deployment, database, service setting, environment variable, or production data was changed. Persistent shared storage and a tested backup/restore plan remain prerequisites for durable multi-device chat sync.

## References

- Capacitor support policy: https://capacitorjs.com/docs/main/reference/support-policy
- Capacitor 9 announcement: https://ionic.io/blog/capacitor-9-now-generally-available
- Render free service limits: https://render.com/docs/free
- Render Postgres backups: https://render.com/docs/postgresql-backups
