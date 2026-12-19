# UJ — Personal AI Ecosystem

This document defines the evolution of the existing UJ AI application into **UJ — Personal AI Ecosystem**. The product name remains **UJ**; “Personal AI Ecosystem” describes its architecture and direction.

## Product principles

1. **One UJ identity:** one product across web, Android and future clients.
2. **User control first:** ask before consequential actions, external sharing, purchases, account changes, device actions or publishing.
3. **Private by design:** keep provider credentials server-side; isolate each account's memory and data; provide export and deletion paths.
4. **Provider-independent core:** UJ owns orchestration, memory interfaces, permissions, tools and user experience. External model providers are replaceable adapters, not the product's identity.
5. **Honest capability reporting:** a feature is “ready” only after automated tests and, where relevant, real-device or live-provider verification.
6. **Safe self-improvement:** UJ may inspect its code, propose patches and run tests in an isolated workflow; a human must approve production changes and deployments.

## Target architecture

- **UJ Core:** authenticated request handling, task routing, policy checks, tool registry and audit events.
- **Model Gateway:** provider adapters, timeouts, retries, fallback policy and capability/health reporting. No provider key in client code.
- **Personal Memory:** account-scoped conversation retrieval and user-approved durable facts, with controls to inspect, correct, export and delete.
- **Agent Runtime:** bounded specialist agents for research, study, coding, planning and content creation. Agents receive only the tools and data needed for their task.
- **Tool & Device Bridge:** explicit capability registry; read-only by default; confirmation before actions with external effects. Android capabilities remain subject to OS permissions.
- **Voice & Avatar:** speech input/output adapters, selectable voice, avatar state and accessible text fallback.
- **Creation Studio:** image/video provider adapters with clear availability, cost and usage disclosures.
- **Business Workspace:** business research and planning first; any financial/trading feature is analysis or simulation by default, never autonomous transactions.
- **Security & Observability:** session protections, rate limits, secret management, audit trail, health checks, backups and privacy controls.
- **Client Apps:** responsive PWA first; Capacitor Android build after web flows pass tests.

## Existing foundation observed in repository documentation

The current repository documents a Node.js server, responsive PWA, account login and server-side sessions, SQLite chat history, provider fallback (Gemini/OpenAI/optional compatible endpoint), browser speech features, optional passkeys, a Capacitor Android project and a basic account-scoped Developer Workspace.

These are documented implementation claims, not a fresh end-to-end verification. Live provider credentials, production deployment, Android APK/device behavior, passkeys and optional voice/image services must be tested before being marked ready. See the README and project status documents for current caveats.

## Delivery phases

### Phase 0 — Baseline and reliability
- Inventory routes, frontend modules, database schema, tests, environment variables and deployment configuration.
- Run syntax checks and the full test suite; record failures before changing behavior.
- Verify health endpoint and configured providers without exposing secrets.
- Reproduce the reported mobile chat, microphone, memory, avatar/background and update issues.
- Add a feature-status matrix distinguishing implemented, configured, tested and production-ready.

**Exit gate:** reproducible baseline, passing checks or documented blockers, and no secrets committed.

### Phase 1 — UJ Core foundation
- Introduce explicit service boundaries for model gateway, memory, tools, agent runtime and policy/approval.
- Normalize provider errors and health/capability reporting.
- Add request IDs, structured logs and audit events without logging private prompts or credentials.
- Keep current chat/login behavior backward-compatible.

**Exit gate:** existing chat and account flows pass regression tests.

### Phase 2 — Personal Memory
- Design account-scoped memory records with source, timestamp, confidence and user-control metadata.
- Retrieve only relevant memories; prevent cross-account access.
- Add inspect, correct, export and delete controls.
- Test retention, authorization and prompt-injection boundaries.

**Exit gate:** isolation and user-control tests pass.

### Phase 3 — Agent and tool ecosystem
- Register agents and tools through typed, allowlisted interfaces.
- Start with low-risk research, study, coding assistance and planning.
- Require explicit approval for external side effects; log approvals and outcomes.
- Add per-agent limits, timeouts and cancellation.

**Exit gate:** permission tests prove agents cannot call ungranted tools.

### Phase 4 — Voice, avatar and creation
- Stabilize mobile microphone permissions and voice turn lifecycle.
- Verify selected voice through the actual server TTS path; retain text fallback.
- Fix and test avatar/background layout at mobile screen sizes.
- Add image/video providers only with server-side credentials and usage disclosures.

**Exit gate:** target Android device test checklist passes.

### Phase 5 — Developer and self-improvement workflow
- Let UJ inspect an approved repository snapshot and propose code changes.
- Run lint, tests and security checks in an isolated build environment.
- Produce a reviewable diff and rollback plan.
- Require user approval before merge, deployment, permission escalation or secret changes.

**Exit gate:** no autonomous production write/deploy path.

### Phase 6 — Business workspace and release hardening
- Add business research, planning, budgeting and scenario analysis.
- Keep trading in paper/simulation mode unless a separately reviewed, age-appropriate and legally compliant workflow exists; never execute trades automatically.
- Complete backups, privacy/retention controls, recovery, monitoring and release checklist.
- Build and test Android APK from CI and on the target phone.

**Exit gate:** security review, release checklist and real-device verification completed.

## Definition of done

A feature is not complete merely because a button or route exists. It must have:
- a clear user-facing status;
- server-side authorization and input validation where applicable;
- automated tests for success, failure and permission boundaries;
- documented external dependencies and costs;
- device/live verification when the feature depends on a real provider or phone capability.

## Immediate next action

Complete Phase 0 against the current `main` branch before broad refactoring. Do not overwrite the existing app or claim that this roadmap means the ecosystem is already implemented.


## Phase 1 — UJ Cyber Defense foundation (feature branch)
- Added an authenticated, rate-limited `GET /api/security/status` self-check endpoint.
- The endpoint reports application-level protections (HttpOnly sessions, CSRF, origin checks, route rate limits, browser security headers), whether HTTPS was detected, and whether the configured SQLite path points at the expected persistent mount.
- It explicitly labels the persistent mount as unverified until the hosting provider's disk attachment is checked.
- It does not scan third-party accounts/devices, exploit targets, retaliate, or claim the system is unhackable.
- Regression coverage verifies the endpoint is account-protected and returns its defensive-only scope/limitations.
