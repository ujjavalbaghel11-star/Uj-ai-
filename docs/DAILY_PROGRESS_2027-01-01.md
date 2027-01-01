# UJ AI daily engineering update — 2027-01-01

## Work completed
- Hardened `public/sw.js` with a static app-shell allowlist.
- Service-worker caching is now limited to exact same-origin app-shell assets without query strings.
- API routes and third-party requests are not intercepted.
- Navigation requests may still use the cached app shell offline, but navigation responses are never written to Cache Storage.
- Added regression coverage for API, account-route, query-string and cross-origin bypass behavior.
- Rotated the cache name to `uj-ai-shell-v7-static-allowlist` so older broader cache entries are discarded during activation.

## Verification
- Re-read both changed files from the GitHub feature branch after the commits.
- Ran the service-worker test file locally with Node.js v22.16.0: 4 tests passed, 0 failed.
- The first local run exposed that the initial allowlist edit had disabled offline route fallback. The implementation was corrected to intercept navigation for fallback only while keeping navigation responses uncached; the test file then passed 4/4.
- No GitHub Actions workflow run was returned for the latest test commit at the time of this check. Full repository CI and Android APK verification for this change remain pending.

## Infrastructure and release gates
- The two existing Render web services remain on `main`; no deployment or service configuration was changed.
- No Render PostgreSQL instance is present in the connected workspace.
- PR #23 remains a draft; its PostgreSQL adapter and CI integration test do not prove a production cloud database or real multi-device sync.
- Capacitor dependencies on this feature branch remain at 7.4.3. No major-version migration was attempted.
- No secrets were read, copied, or changed. No paid resource was created.

## Next steps
1. Get GitHub Actions to run against this branch and verify the full test suite plus Android debug build.
2. Review dependency audit findings and patch only after identifying the affected packages and compatibility constraints.
3. Provision a persistent staging database only after the user explicitly approves any cost; test migration, backup/restore and two-instance synchronization before production.
4. Plan Capacitor 8/9 compatibility work separately, including native plugin and iOS/macOS CI requirements.
5. Keep preview and integration scaffolds clearly labelled until real provider/device behavior is verified.
