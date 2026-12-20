# UJ AI Cross-Platform — release gates (2026-12-20)

This document separates source-code scaffolding from verified product capabilities. A checked-in implementation is not proof of a successful production deployment or real-device behavior.

## Current source facts

- The project is a Node.js 22.13+ application. The package manifest declares Capacitor 7.4.3 and `@simplewebauthn/server` 14.1.0.
- The web client has a PWA manifest, service worker, responsive app shell, browser speech recognition/output paths, and chat modes including Personal, Nursing, Coding and Cybersecurity.
- The backend uses Node's built-in SQLite database. Account, session, passkey, chat and message tables are created by the server. Database persistence depends on `DB_PATH` pointing to durable storage on the host.
- The service worker deliberately bypasses `/api/` requests. It caches the app shell and successful same-origin GET resources; it is not an offline chat database.
- The service worker currently uses cache key `uj-ai-shell-v5-avatar-assets-1` and includes the avatar/background asset paths listed in `public/sw.js`.
- The browser client and backend contain optional provider/TTS adapters. Provider readiness is configuration-dependent and must not be inferred from the presence of adapter code.

## Release gates

| Area | Source-level status | Required evidence before calling it complete |
|---|---|---|
| Responsive PWA | Implemented in source | Install and layout checks on current Android Chrome, iOS Safari and desktop browsers |
| Account sign-in and sessions | Backend routes and SQLite schema present | Automated auth/CSRF/security tests plus production HTTPS verification |
| Same-account chat history | Backend data model and account-scoped routes present | Durable production database, then cross-device test using the same account |
| SQLite durability | Local file-backed implementation | Confirm host volume is mounted at `DB_PATH`, restart/redeploy test on that host, and verified backups |
| Passkeys / biometrics | WebAuthn integration declared | Real HTTPS registration/authentication on supported Android and iOS devices; unsupported platforms must retain password fallback |
| Voice input/output | Browser and optional server TTS paths present | Permission, interruption, language, voice identity and long-session tests on target phones |
| AI providers | Server-side adapters and environment-variable configuration | Authenticated end-to-end requests against each configured provider; no key in browser bundles or logs |
| Android APK | Capacitor project and workflow are present | Successful current workflow run, artifact inspection, install and phone smoke test |
| iOS package | Capacitor configuration is a starting point | macOS/Xcode build, signing, install and iPhone smoke test |
| Security | Security controls exist in source | Independent review, dependency audit, rate-limit review, recovery/retention policy and production configuration checks |

## Important limitations

- A successful process-restart test against the same local SQLite file proves only that the file can be reopened by a new process. It does not prove that a cloud host preserves that file across redeployments or that two devices reach the same database.
- A phone preview or local visual demo is not the authenticated PWA. Do not describe the older `UJ_AI_phone_preview.html` as a finished or secure app.
- Provider cards, SDK dependencies, environment-variable names, and adapter routes do not prove that a provider account is connected or that a live request succeeds.
- A browser PWA cannot provide unrestricted background wake-word listening or arbitrary control of other apps.
- A Capacitor project is not an APK or IPA. Build and device verification are separate release gates.

## Safe next implementation order

1. Run the complete repository test and syntax-check commands on the current default branch and resolve failures.
2. Verify the latest SQLite process-restart test in CI, then separately inspect the live host's volume and `DB_PATH` configuration.
3. Add a repeatable cross-device acceptance test against a staging deployment backed by durable storage.
4. Verify each provider and TTS adapter with redacted, server-side health checks and live end-to-end tests.
5. Run Android CI, inspect the APK, and test it on a physical Android phone.
6. Build and sign the iOS target on macOS/Xcode, then test on an iPhone.
7. Complete a security/privacy review before production launch.

## Secret handling

Keep all provider credentials in the hosting platform's secret/environment settings. Never commit `.env`, expose credentials in `public/`, put them in client-side JavaScript, or ask a user to paste them into chat. Health endpoints should return booleans/status labels only, never secret values.
