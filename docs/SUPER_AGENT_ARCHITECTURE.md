# UJ AI Super Agent Architecture

This document defines the target architecture for extending the existing UJ AI project. It is a staged implementation plan, not a claim that every capability is already implemented.

## Product goal

UJ AI is a single user-facing assistant that can understand a request, plan work, delegate bounded tasks to specialist agents, use approved tools, verify results, and report what it did.

## Core architecture

1. **Orchestrator / Super Agent** — classifies the request, creates a plan, selects specialist agents and tools, tracks progress, handles retries, and returns a concise result.
2. **Model gateway** — routes tasks to configured AI providers (for example Gemini and OpenAI when credentials and terms permit), applies timeouts, rate limits, fallback rules, and records provider health without logging secrets.
3. **Agent registry** — specialist agents for chat/research, coding, files, media, voice, scheduling, and integrations. Each agent has a narrow tool allowlist.
4. **Tool registry** — typed server-side tools with input validation, authorization checks, timeouts, audit events, and explicit confirmation for consequential actions.
5. **Memory service** — user-approved preferences and project context with view, edit, export, and delete controls. Do not store raw ambient microphone audio.
6. **Knowledge service** — retrieval over user-selected files and trusted sources, with citations and source freshness indicators.
7. **Automation engine** — user-created workflows, reminders, schedules, run history, pause/stop controls, and per-action permissions.
8. **Multimodal layer** — text, image, audio, and video understanding/generation through configured providers; show availability and costs/quotas before paid operations.
9. **Device integration layer** — Android intents and supported APIs first; optional smart-home/IoT integrations only through authorized vendor APIs.
10. **Observability and recovery** — structured redacted logs, health checks, tests, rollback-capable releases, and user-visible status.

## Specialist agents

- Research agent: web research, source comparison, summaries, and citations.
- Personal workflow agent: reminders, calendar/email drafts, and task organization.
- Coding agent: inspect repository, propose patches, run tests, and prepare builds.
- File/knowledge agent: search and summarize files the user has selected.
- Media studio agent: image/video creation and editing through configured services.
- Voice/vision agent: speech input/output and image/camera understanding with explicit permissions.
- Integration agent: supported app, social, and smart-device APIs.

## Permission and safety model

- Least privilege: each tool receives only the access it needs.
- Ask before sending, publishing, deleting, purchasing, changing account/security settings, or controlling consequential devices.
- Never bypass Android permissions, app security, provider limits, or platform policies.
- Background microphone operation must be opt-in, visibly indicated by Android's required foreground-service notification, stoppable by the user, and compliant with Android microphone foreground-service restrictions. Prefer on-device wake-word detection; never covertly record or upload background audio.
- Camera, files, contacts, location, and connected accounts require clear permission and user control.
- Keep API keys server-side; never bundle secrets in the APK or expose them in logs.
- AI-generated code must be reviewed, tested in isolation, and approved before production deployment.
- Paid provider calls must be clearly identified; use free/local alternatives where practical.

## Delivery phases

### Phase 0 — Stabilize the existing app
- Complete and device-test the native API/session connection work in PR #5.
- Verify login persistence, message sending, error handling, and Android build.
- Do not mark the PR complete until CI and real-device checks pass.

### Phase 1 — Agent foundation
- Add orchestrator contracts, agent/tool registries, provider gateway, task state, audit events, and permission/confirmation gates.
- Add unit and integration tests for routing, tool authorization, provider fallback, and failure recovery.

### Phase 2 — Memory and knowledge
- Add user-controlled memory settings and file retrieval with citations.
- Add retention, export, and deletion controls.

### Phase 3 — Personal tools and automation
- Add reminders and user-approved workflows.
- Add integrations incrementally using official APIs and OAuth; draft-only mode before enabling send/publish actions.

### Phase 4 — Voice, vision, and avatar
- Fix foreground voice interaction first.
- Evaluate on-device wake-word support and Android foreground microphone service separately.
- Add speech output, camera/image understanding, and optional avatar/lip-sync.

### Phase 5 — Media studio
- Add image/video creation and editing adapters with provider availability, quotas, and cost disclosures.
- Keep media processing asynchronous and report job progress.

### Phase 6 — Device and IoT integrations
- Add supported Android intents and explicitly authorized smart-home integrations.
- Respect OS permissions, device capabilities, and vendor API restrictions.

### Phase 7 — Self-maintenance
- Add dependency/security checks, automated tests, build verification, staged releases, and rollback.
- The agent may prepare changes and builds; production changes require user approval.

## Definition of done

A capability is complete only when its UI, backend/API, permissions, error states, tests, documentation, and (where relevant) real-device verification are complete. A roadmap entry or passing syntax check alone is not completion.
