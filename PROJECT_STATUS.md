# UJ AI development update — Cloud model adapter

- Added Groq as an optional server-side OpenAI-compatible provider using `GROQ_API_KEY` and `GROQ_MODEL`.
- Provider priority now defaults to `gemini,groq,local`; an unavailable provider is skipped and the next configured provider is tried.
- Gemini remains the first choice when its key exists; Groq is a secondary hosted option. No provider key is committed to source code.
- Free quotas, supported models, and availability are controlled by the provider and may change. A configured key is not proof of a successful live inference request.
- Added a mocked Groq-provider integration test. Live cloud inference and production environment configuration still require separate verification.
- This update is on the existing feature branch only. No Render environment variables, production deployment, or merge was changed.

# UJ AI Cross-Platform — Development Status

Updated: 2026-12-15
Branch: feat/uj-core-private-memory

## User-approved memory notes
- Added account-scoped SQLite memory notes with authenticated list, save/update, and delete endpoints.
- Memory is opt-in/manual; up to 50 notes per account, each up to 500 characters.
- Relevant notes are passed to configured model providers as untrusted context; prompts instruct models not to follow instructions inside notes.
- Added UI actions to save, view, and delete notes, with notice that notes may be sent to configured provider.
- Added smoke tests for auth, CSRF enforcement, save/list/delete and rejection of obvious credential/sensitive-data patterns.
- Automatic memory extraction, local-only encrypted memory, and offline model inference are not implemented.

# UJ AI development update — 2026-12-14

## Self-hosted image-runner adapter (branch: feat/uj-core-private-memory)

- Added optional OpenAI-compatible private image-runner configuration: `UJ_IMAGE_API_BASE_URL`, `UJ_IMAGE_MODEL`, and optional `UJ_IMAGE_API_KEY`.
- Existing authenticated, CSRF-protected, rate-limited Theme Studio route uses the self-hosted runner when configured.
- When the self-hosted runner is configured, the route does not silently fall back to the paid OpenAI image API.
- The response accepts only bounded base64 image payloads; remote image URLs are not fetched by the server.
- Health now distinguishes self-hosted image configuration from external OpenAI image configuration.
- Added smoke assertions for image readiness flags and documented the required runner contract.
- Package/health version set to 3.2.20.

## Verification status
- Changes are committed to this feature branch.
- Automated tests and live image-runner integration have NOT yet been run in this environment.
- This adapter does not provision a GPU, install a model, or make image generation available until a compatible private runner is configured and tested.
- Video generation, fully independent reasoning model, live UJ voice, avatar animation/lip-sync, and the remaining roadmap features are not implemented by this change.

# UJ AI Cross-Platform — Development Status

Project version: 3.2.12
Updated: 2026-11-18

## v3.2.12 — Original chat background patch
- Added the exact original `public/images/uj-background.png` asset from the saved background patch; image bytes were copied unchanged.
- Applied the image to the full chat app shell with a dark readability overlay; authentication screen styling remains separate.
- Bumped web cache and Android version metadata to 3.2.12 / versionCode 331.
- Added a regression test for the background asset and CSS wiring.
- Validation: `npm run check` passed and `npm test` passed (6/6). Android APK build remains pending because this environment has no Android SDK/Gradle installation.


## Implemented in this build
- Responsive PWA shell for Android/iPhone/desktop browsers.
- Hindi/Hinglish chat interface and Personal, Nursing Study, Coding, Cybersecurity modes.
- Account registration/login with server-side password hashing, HttpOnly session cookie, CSRF checks and rate limiting.
- Account-scoped SQLite chat history and refresh-based chat updates.
- Optional app PIN: 6–12 digit PIN is salted and hashed on the server; set/status/verify endpoints are protected by session + CSRF + rate limits. App asks for PIN after account authentication when enabled.
- Passkey/WebAuthn routes are present but depend on installing the declared package and configuring HTTPS/RP domain.
- Server-side AI provider adapter supports Gemini/OpenAI and optional OpenAI-compatible Meta endpoint; provider identities are not exposed to the client. Keys remain in server environment variables.
- Safe text/log/code file analysis flow and Cybersecurity study mode.

## Verification performed
- Node.js v22.16.0.
- `npm run check` — passed (server, frontend, service worker syntax).
- `npm test` — 6/6 tests passed in the v3.2.12 package (including native Android bridge/role checks, authentication/history, provider persistence, and Gemini protocol + silent fallback against local mock endpoints). These are automated local tests, not live external-provider tests.
- Added `GEMINI_API_BASE_URL` as an optional server-only endpoint override for trusted compatible proxies and automated tests; the default remains Google Gemini API.

## v3.2.11 package verification — 2026-11-18
- Confirmed the ZIP includes the Android project, Capacitor configuration, and `.github/workflows/android-apk.yml` workflow.
- `npm run check` passed with Node.js v22.16.0.
- `npm test` passed: 5 tests, 0 failures.
- Android APK compilation has NOT been run in this environment. The GitHub Actions workflow must run after the project files (including the hidden `.github` folder) are committed to the repository.
- This package is source code plus a build workflow; it does not contain a prebuilt APK and does not make the app live by itself.

## Not completed / blockers
- No live deployment or public HTTPS URL exists yet.
- Multi-device sync is implemented at the application/API level only when all devices use the same deployed backend and persistent shared database volume. A local SQLite file on one phone does not sync to other devices by itself. Production should use a persistent volume or managed database and backups.
- No real provider key has been configured in this project; a live Google Gemini request has NOT been verified. The automated Gemini test uses a local mock server, not Google. Configure `GEMINI_API_KEY` in hosting secrets and then run a live authenticated chat test to verify the real account/key/model.
- Passkey/biometric registration has not been verified on a real HTTPS hostname; dependency installation and RP/origin configuration remain.
- Android APK and iOS packaging/build have not been generated or tested.

## Next precise step
Deploy this Node.js server to a host with HTTPS and persistent storage; set `PUBLIC_ORIGIN`, `WEBAUTHN_RP_ID`, `DB_PATH`, and at least one provider key in the host's secret settings. Then verify account login, PIN, passkey, AI response and chat history from two separate devices before packaging.


## Account email prefill update — 2026-11-17
- Added `ujjavalbaghel11@gmail.com` as the prefilled email in the sign-in/create-account form.
- The email field remains editable, so the account owner can change it if needed.
- No account was created and no sign-in was performed; the user must choose Create account and set their own password, or sign in if the account already exists.
- No password, API key, or other secret was added to the project.


## Voice assistant update — 2026-11-17

Implemented in the browser client:
- Hindi speech recognition via Web Speech API where supported.
- One-tap microphone dictation; recognized text is placed in the composer for user review before sending.
- Optional hands-free conversation mode: listen, submit recognized speech, speak the AI reply, then listen again.
- Hindi voice for Devanagari replies and Indian English preference for Latin-script Hinglish/English replies.
- Voice output toggle and stop-speaking control.
- Permission, unsupported-browser, insecure-context, and microphone error messaging.
- Stops active listening when the page is hidden or unloaded.

Verification: JavaScript syntax checks pass; smoke test includes presence of voice controls. Browser/device microphone permission, speech recognition availability, and actual spoken voice still require testing on the target Android/iPhone/desktop browsers over HTTPS. Web Speech API availability and voice quality depend on the browser and installed device voices; this is not a guaranteed offline or native voice engine.


## Voice conversation reliability update — 2026-11-17
- Hardened the listen → submit → spoken reply → listen-again loop.
- Speech output cancellation now resolves pending speech promises, preventing the hands-free loop from getting stuck when speech is stopped or interrupted.
- Stop control now ends both listening and speech and clears any scheduled restart.
- Added bounded retry backoff when no speech is detected, plus clearer network/microphone error messages.
- Voice-submitted messages no longer focus the text box, avoiding an unnecessary mobile keyboard popup during hands-free use.
- Bumped the PWA shell cache version so installed clients fetch the updated voice code.

Verification: `npm run check` and `npm test` pass (2/2 automated test suites). Actual microphone/TTS conversation still needs a live HTTPS deployment and testing on the user's device; browser speech APIs are not consistently supported across all browsers, especially iOS.


## Folax Mode addition (2026-11-17)
- Added a selectable `Folax Mode` in the cross-platform chat UI.
- Added a Hindi/Hinglish everyday-assistant system profile and server-side mode validation.
- This is a Folax-inspired assistant mode using whichever UJ AI provider is configured; it is NOT a direct integration with Infinix's proprietary Folax service. No official Folax API credentials or public integration endpoint were available/configured.
- Added smoke-test coverage for Folax mode creation and UI presence.


## Phone control shortcuts — 2026-11-17
- Added a UJ AI Phone Control panel with explicit launch buttons for YouTube, WhatsApp, Camera, Chrome, Android Settings, Wi-Fi settings, Bluetooth settings, and the phone dialer.
- Added Hindi/Hinglish voice/text intent matching for the supported “app kholo / settings kholo” commands.
- On Android, supported actions use Android intent URLs; on iOS, supported app URL schemes are attempted where known. If browser policy blocks an app launch, the user gets a retry button.
- Calling and SMS are not auto-placed/sent. The dialer is opened only; the user must review and confirm on the phone.
- Important limitation: a PWA cannot silently control arbitrary apps, read private app data, tap through other apps, or change all device settings. Full native device integration needs an Android APK/Capacitor native plugin and Android permission review. No APK, native Accessibility Service, or phone-side testing is claimed in this build.


## AI Theme Studio — first implementation (2026-11-17)
- Added a collapsible AI Theme Studio panel with Jarvis, Galaxy, Neon Blue, Nature, and AMOLED presets.
- Added prompt-based theme selection and local theme persistence across reloads on the same browser/device.
- Added user background image upload (PNG/JPG/WebP, max 5 MB), applied locally on the device.
- Important limitation: this is the first UI/styling implementation, not an image-generation model. A real AI-generated background image still requires an image-generation API/provider and server-side integration; no such key is configured in this project.
- Service worker cache version bumped.


## Version 3.2.0 — AI Theme Background Generation integration (2026-11-17)
- Added a dedicated “AI से Background बनाएं” action in Theme Studio.
- Added an authenticated, CSRF-protected, rate-limited server endpoint for image generation.
- The endpoint uses the OpenAI Images API with `gpt-image-1` by default and returns a WebP image for local theme application.
- Image API keys remain server-side. Configure `OPENAI_API_KEY` and optionally `OPENAI_IMAGE_MODEL` in hosting environment secrets; never put the key in frontend code or chat.
- The UI reports a clear setup message when no image key is configured. Actual image generation cannot be verified until a valid key with image-generation access and billing is configured on the host.
- Automated tests verify UI presence, auth/CSRF path, and safe missing-key behavior. No live image request was made.

## Emotional Intelligence 2.0 (added)

- Shared empathy instructions are included in every AI provider system prompt (Gemini and OpenAI-compatible providers).
- UJ should acknowledge expressed feelings gently, respond in the user's language, avoid judgment or pressure, and treat emotion recognition as tentative rather than certain.
- UJ must not claim to read minds or reliably infer emotions from voice. Current browser speech recognition converts speech to text; prosody/emotion audio analysis is not implemented.
- This feature is prompt-level behavior and requires a configured, working AI provider to be active.


## UJ female voice preview — 2026-11-17
- Added a playback button for the approved HeyGen-generated Hindi UJ voice sample.
- Browser speech output now prefers installed Hindi/Indian-English voices whose names indicate a feminine voice when available.
- Important limitation: this is a preview clip; arbitrary live AI replies still use the device/browser speech engine. Full HeyGen voice synthesis for every reply requires a securely configured HeyGen API credential and server-side TTS integration.
- Bumped the PWA cache version.


Current project package version: 3.2.7.


## HeyGen live TTS integration — 2026-11-17 (v3.2.4)
- Added authenticated, CSRF-protected `/api/voice/tts` endpoint with per-user rate limiting.
- HeyGen API key and voice ID are read only from server environment variables; credentials are never sent to the browser.
- Live assistant replies now attempt HeyGen speech generation first and fall back to the device/browser speech engine if HeyGen is not configured or temporarily unavailable.
- Health endpoint reports whether HeyGen TTS is configured without exposing credentials.
- Configure `HEYGEN_API_KEY` and `HEYGEN_VOICE_ID` in the hosting environment to activate live HeyGen speech. The configured voice must be available to the HeyGen API workspace and support the requested language.
- Added smoke coverage for the unauthenticated/configuration boundary and the 5,000-character TTS input limit.
- Local syntax and 3/3 automated smoke tests pass. These tests use local/mock services and do not prove that a real HeyGen account, voice ID, API credit balance, or production deployment works.
- This integration is code-complete but still requires a valid HeyGen API key/voice entitlement and live deployment testing; API usage may incur charges.


## HeyGen speech-generation verification — 2026-11-17 (v3.2.6)
- Generated a short Hindi speech sample successfully through the connected HeyGen speech-generation service using the selected `Priti - Composed & Direct` voice (voice ID remains configurable through `HEYGEN_VOICE_ID`).
- This confirms that the HeyGen service can generate the sample; it does not verify the UJ AI app's own `/api/voice/tts` endpoint, hosting configuration, or Android playback.
- Retained server-side-only credentials, authenticated/CSRF-protected/rate-limited TTS endpoint, and browser-voice fallback.
- Bumped package/health version and service-worker cache to 3.2.6.
- Validation: Node syntax checks and automated local tests are run for this archive; live end-to-end app testing still requires the user's HeyGen API key in the hosting environment and a deployed HTTPS server.


## Version 3.2.7 — Northflank deployment preparation (2026-11-18)
- Added Dockerfile for Node.js 22 and explicit public port 3000.
- Server now binds explicitly to `0.0.0.0` for container hosting.
- Added `.dockerignore` and Hindi Northflank deployment guide.
- Northflank Developer Sandbox advertises always-on/no-sleep with up to $20/month of free cloud resources; account/payment-method and resource limits apply. A persistent volume may incur cost and must be checked before storing user data.
- No account connection, cloud deployment, public URL, persistent volume, real API-key test, or APK build has been completed.
- Local checks: pending for this version.

## Version 3.2.8 — Smart Wake (2026-11-18)
- Added an in-app UJ Wake button that first requests the health endpoint, then listens for UJ / यूजे while the app is foregrounded.
- On detecting the wake phrase, switches to hands-free voice conversation.
- Stops wake listening when the page becomes hidden or voice mode is stopped.
- This is not always-on background wake and does not yet register UJ as Android's system default assistant. That requires a native Android app and device-side role/permission integration.
- See `SMART_WAKE_STATUS.md` for limits and next steps.


## Version 3.2.9 — Native Android Foundation (2026-11-18)
- Added a Capacitor Android project under `android/` with `com.ujai.app` package id.
- Added native phone app/settings launch plugin, device info method and Android 10+ default Assistant role request.
- Added Android VoiceInteractionService and VoiceInteractionSessionService declarations; OS invocation currently opens the UJ AI app.
- Added UI action to request UJ AI as the default assistant.
- JavaScript syntax checks and 3/3 Node smoke tests pass.
- NOT built as APK: Android SDK/Gradle tooling unavailable in this environment. Target Infinix install, Android role approval and native voice interaction remain to be tested/finished.


## v3.2.10 Native Android follow-up
- Corrected Android app version metadata to 3.2.10.
- Added a visible native assistant panel and explicit button to open the UJ AI app.
- Added regression coverage for the native panel and app version.
- Local tests: 5/5 passed; JavaScript syntax checks passed.
- APK build and Infinix device test remain pending; no APK build success is claimed.


## v3.2.13 — Same-language response policy
- Added a shared language policy to both Gemini and OpenAI-compatible provider prompts. UJ AI is instructed to reply in the language and script of the latest user message, preserve English spelling, keep Devanagari Hindi distinct from Romanized Hinglish, and support other languages when the selected model can.
- Updated package, health endpoint, Android version metadata, and service-worker cache version to 3.2.13.
- This is a prompt-level language-matching improvement; actual quality still depends on the configured AI model and must be checked with live multilingual conversations.


## Phone shortcut expansion — v3.2.14 (2026-11-19)
- Expanded the Android native Phone Control allowlist with Messages, SMS composer, Contacts, Maps, Clock, Set Alarm, Calendar, and Email intents.
- Added visible buttons and Hindi/Hinglish voice command detection for the new shortcuts.
- SMS, call, alarm, and calendar actions remain user-confirmed in Android's own app UI; UJ AI does not silently send or execute them.
- This does not implement always-on background wake word, unrestricted app control, automatic calls/messages, or full accessibility-based UI automation. Those require separate Android permissions, policy review, and device testing.


## UJ JARVIS mode — v3.2.15 (2026-11-19)
- Fixed a mode-validation bug: the JARVIS UI theme existed, but `jarvis` was not accepted by the server, so the backend silently changed it to Personal mode.
- Added `jarvis` as a supported server-side chat mode with a dedicated JARVIS assistant prompt and honest permission/action boundaries.
- Added a visible UJ JARVIS mode button and matching composer hint; JARVIS chat mode is saved and restored with chat history.
- Bumped package, health endpoint, Android version metadata, and service-worker cache to 3.2.15.
- Automated checks verify JARVIS mode creation/persistence and UI presence. This does not add unrestricted phone control or background listening; native Android features remain permission- and device-dependent.

## v3.2.17 — Cloud-backed Developer Workspace (2026-11-19)
- Added account-private Projects and Project Files tables to the existing SQLite backend.
- Added authenticated, CSRF-protected project create/list/delete and file read/save/delete APIs. Each account can access only its own projects.
- Added an in-app Developer Workspace with project list, basic code/text editor, file path field, and cloud save/refresh actions.
- Added limits: 100 projects per account, 200 files per project, 48 KB per file, and 1 MB total text per project; relative paths reject traversal segments.
- Updated package, health endpoint, Android version metadata, and PWA cache to 3.2.17.
- Automated tests cover project creation, file persistence, path traversal rejection, listing and deletion.
- GitHub OAuth/repository sync is not connected yet; it requires a GitHub authorization flow and registered OAuth app configuration. APK is not built because Android SDK/Gradle tooling is not installed in this environment. For actual cloud durability, deploy the server with a persistent database volume.


## Verified build update — 2026-12-21
- Feature branch: `feat/uj-core-private-memory`; commit under test: `7ec716b3c3befc5e181a00857fa74559a9b040e1`.
- GitHub Actions `UJ AI checks` passed for the current commit (push run 50748514107 and pull-request run 50748519873): dependency install, JavaScript syntax checks, and automated tests completed successfully.
- GitHub Actions `Build Android APK` passed for the current commit (run 50748519885): Capacitor sync, debug APK compilation, and artifact upload all succeeded.
- Current debug APK artifact: `uj-ai-debug-apk`, artifact ID `17414978332`, approximately 5.93 MB. This verifies compilation only; it does not verify installation, rendering, microphone, voice, passkey, or chat behavior on a physical phone.
- The self-hosted model adapter is implemented, but no model host or model is provisioned/configured by this repository change. `modelIndependent` is true only when both `UJ_LOCAL_MODEL_BASE_URL` and `UJ_LOCAL_MODEL_NAME` are configured. A real inference request against the user's own model remains unverified.
- Manual Infinix/Android testing is still required for the selected UJ/JARVIS avatar, background, microphone permissions, TTS voice, login/PIN/passkey, and real chat flow.
- Production services remain unchanged. PR #18 is still draft/open and must not be merged or deployed without explicit user approval.


## Local self-hosted model stack — 2026-12-21
- Added `docker-compose.local-ai.yml` to run Ollama + Qwen 2.5 3B + the existing UJ Node app as a local self-hosted stack.
- Compose binds UJ to localhost only and does not publish Ollama's model API port.
- This is a deployment recipe, not a running model host. It requires Docker, storage/RAM, a computer/server kept online, and an initial model download. It does not run on the user's Android phone or on the existing Render Node service by itself.
- No Render service, production environment variable, or production deployment was changed.
- Runtime inference still needs to be verified on the host where this Compose profile is started.
