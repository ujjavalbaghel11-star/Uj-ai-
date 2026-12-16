# UJ AI Cross-Platform Readiness

This document records what the current `main` source actually contains and what still needs device or infrastructure verification. A source file, preview, scaffold, or successful Android build is not proof that a feature works on every platform.

## Verified from the repository source (16 December 2026)

- The web client is served from `public/` and includes a web app manifest with `display: standalone`, a root scope, and 192/512 px icons.
- `public/index.html` includes a manifest link, viewport safe-area support, Apple standalone web-app metadata, and an Apple touch icon.
- `public/sw.js` precaches the app shell, avoids caching `/api/*` responses, and falls back to cached shell assets when a same-origin request is offline.
- The app uses a responsive CSS layout with a narrow-screen breakpoint.
- The project declares Capacitor 7 and Android dependencies. `capacitor.config.json` points Capacitor at `public/`.
- The Android workflow runs syntax checks and automated tests before building a debug APK.
- The backend uses Node's built-in SQLite database for users, PIN records, sessions, passkeys, chats, and messages.
- WebAuthn server code is present. Actual passkey/biometric behavior still depends on HTTPS, platform support, authenticator availability, and device testing.
- The optional native speech-recognition plugin is declared. This does not establish that microphone permission prompts, recognition, or speech output work on a particular phone.
- Google sign-in is explicitly unavailable in the current backend route; do not display it as a working provider.
- AI provider readiness is derived from server environment variables. API keys must remain server-side.

## Important storage limitation

The current backend imports `DatabaseSync` from `node:sqlite`. The current `package.json` does not declare a PostgreSQL driver. The repository therefore does not yet demonstrate a shared PostgreSQL-backed account/chat store.

A successful local SQLite test or a successful debug APK build does not prove durable cloud history after a host restart or across two independently deployed services. Do not set a storage-durability flag merely to make the health screen look green. Before claiming durable sync:

1. Provision and attach a persistent shared database.
2. Add schema migrations and a tested SQLite-to-PostgreSQL migration path.
3. Preserve user IDs, password hashes, PIN hashes, sessions, passkey credential IDs/public keys/counters, chats, and messages.
4. Verify per-user authorization and transaction/rollback behavior.
5. Perform a backup and restore into a separate database.
6. Test account sign-in and chat visibility from two different devices against the same backend.

## Platform readiness and remaining verification

| Platform | Current source preparation | Still required |
|---|---|---|
| Android browser/PWA | Manifest, service worker, responsive UI | Install, offline shell, microphone, speech, passkeys, login/chat on physical devices |
| Android APK | Capacitor Android project and CI workflow | Install latest artifact on target phone; verify remote API, cookies, login, chat send, voice, avatar and passkeys |
| iPhone browser/PWA | Apple web-app metadata and touch icon | Safari Add to Home Screen test; safe-area, keyboard, voice, passkey and session tests on real iPhone |
| iOS package | Capacitor configuration is present | Add/verify iOS native platform, configure permissions and entitlements, build/sign with Xcode on macOS, then test on device |
| Windows/macOS browser | Responsive web client and standard browser APIs | Browser matrix for layout, install prompt, keyboard, speech availability, passkeys and session persistence |

## Release gates

Do not call the app production-ready until all of the following are true:

- Shared persistent database and tested restore process are in place.
- A single account's chats are visible on two separate devices.
- API keys and provider credentials are only on the server.
- Login, logout, PIN and passkey flows are tested on supported devices.
- Voice input and output report unsupported browsers/permissions clearly.
- Android release build is signed and tested; debug APK alone is not a release.
- iOS build is signed and tested with Xcode on macOS.
- PWA offline behavior is tested without accidentally caching authenticated API data.

Last source audit: 2026-12-16. This is a readiness record, not a claim that the listed device or infrastructure tests have passed.
