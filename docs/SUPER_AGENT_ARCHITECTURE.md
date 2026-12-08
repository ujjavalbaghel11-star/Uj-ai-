# UJ AI Super Agent Architecture

This document is the staged target plan for extending the existing UJ AI project. It is a roadmap, not a claim that every feature is already implemented.

## Product goal

Turn the existing UJ AI app from a basic chat interface into a user-controlled AI Agent Platform. One orchestrator understands requests, plans tasks, delegates bounded work to specialist agents, uses approved tools, verifies results, and clearly reports what it completed.

## Six main capability areas

### 1. AI Brain
- Connect configured AI providers such as Gemini and OpenAI where credentials, availability, and provider terms permit.
- Use health-aware fallback between configured providers; never pretend an unavailable provider is active.
- Understand and respond in Hindi, Hinglish, and other supported languages.
- Add language intelligence, a knowledge engine, and live web research with source citations and freshness indicators.

### 2. Voice Agent
- Add foreground voice input/output and natural Hindi/Hinglish conversation.
- Explore a “Hey UJ” wake word, including optional lock-screen/background operation only where Android permits it.
- Background microphone use must be opt-in, visibly indicated by Android's required foreground-service notification, stoppable by the user, and compliant with microphone foreground-service restrictions. Prefer on-device wake-word detection; never covertly record or upload ambient audio.
- Add a 3D avatar and optional lip-sync as a separate visual layer.

### 3. Photo and Video Studio
- Add image creation/editing and video creation/editing through configured services.
- Support captions, subtitles, narration, and user-directed edits where provider capabilities allow.
- Show provider availability, quotas, and possible costs before paid operations; prefer free/local options where practical.
- Run long media jobs asynchronously and show progress and errors.

### 4. Personal Agent
- Open supported apps and Android settings through approved intents.
- Provide web search, selected-file operations, reminders, task organization, and personal workflows.
- Prepare email and social posts; require explicit confirmation before sending or publishing.
- Add approved integrations through official APIs and OAuth; never bypass app or platform access controls.

### 5. Auto-Upgrade / Coding Agent
- Inspect the existing repository, identify issues, propose code changes, and prepare patches.
- Run syntax checks, automated tests, security/dependency checks, and Android builds.
- Use staged releases and rollback plans.
- The agent may prepare changes and builds, but pushing, merging, deploying, or changing production requires user approval.

### 6. Security and Cloud
- Secure login/session handling, server-side secrets, least-privilege permissions, backups, health checks, and update processes.
- Keep API keys out of the APK and redact secrets from logs.
- Add user-visible connection, provider, permission, and service status.

## Additional agreed agents and platform features

- **Super Agent / Orchestrator:** task planning, specialist-agent selection, progress tracking, retries, and result verification.
- **Multi-AI Brain:** provider routing, fallback, rate limits, and health monitoring.
- **User-controlled Memory:** user-approved preferences and project context with view, edit, export, and deletion controls. Do not store raw ambient microphone audio.
- **Smart Vision:** image/camera understanding only with clear permission and user control.
- **Personal Workflow Agent:** reminders, schedules, and workflows with run history and pause/stop controls.
- **Coding Agent:** repository analysis, code proposals, tests, and build preparation.
- **Smart Home / IoT Agent:** integrations only through supported and explicitly authorized vendor APIs.
- **Knowledge Engine:** retrieval from user-selected files and trusted sources with citations.
- **Cyber Security & Ethical Hacking Agent:** defensive security guidance, authorized asset checks, safe vulnerability assessment, security reports, security hardening, and remediation recommendations. Testing is limited to systems the user owns or has explicit permission to assess. No credential theft, phishing, stealth, persistence, evasion, or unauthorized access.
- **Authorized Account Rescue & Cyber Help:** guide the account owner through official recovery and security settings for services such as Google, Instagram, and Facebook; help review active sessions/devices, secure a compromised account, update recovery methods and multi-factor authentication, report impersonation/phishing, and organize evidence. The account owner must participate and explicitly consent. Never request passwords, one-time codes, or recovery codes; never bypass login or multi-factor authentication.

## Core architecture

1. **Orchestrator / Super Agent** — classifies requests, plans work, selects specialist agents and tools, tracks progress, handles retries, and reports results.
2. **Model gateway** — routes tasks to configured AI providers with timeouts, rate limits, fallback rules, and secret-safe health reporting.
3. **Agent registry** — specialist agents with narrow tool allowlists.
4. **Tool registry** — typed tools with input validation, authorization checks, timeouts, audit events, and confirmation gates.
5. **Memory service** — user-controlled memory and privacy controls.
6. **Knowledge service** — retrieval over user-selected files and trusted sources with citations.
7. **Automation engine** — workflows, schedules, run history, pause/stop controls, and per-action permissions.
8. **Multimodal layer** — text, image, audio, and video adapters.
9. **Device integration layer** — supported Android intents and authorized vendor APIs.
10. **Observability and recovery** — redacted logs, health checks, tests, staged releases, and rollback.

## Permission and safety model

- Apply least privilege: each tool receives only the access it needs.
- Ask before sending, publishing, deleting, purchasing, changing account/security settings, or controlling consequential devices.
- Never bypass Android permissions, account protections, app security, provider limits, or platform policies.
- Require the affected account owner's consent for account-recovery assistance or security testing of their assets.
- Do not collect passwords, OTPs, recovery codes, or raw ambient microphone recordings.
- Camera, files, contacts, location, microphone, and connected accounts require clear permission and user control.
- Keep API keys server-side; never bundle secrets in the APK or expose them in logs.
- AI-generated code must be reviewed, tested in isolation, and approved before production deployment.
- Identify paid provider calls and potential costs before they happen.

## Delivery phases

### Phase 0 — Stabilize the existing app
- Complete and device-test the native API/session connection work in PR #5.
- Verify login persistence, message sending, error handling, and Android build.
- Do not mark the PR complete until CI and real-device checks pass.

### Phase 1 — Agent foundation and AI Brain
- Add orchestrator contracts, agent/tool registries, provider gateway, task state, audit events, and permission/confirmation gates.
- Add Hindi/Hinglish language handling and provider fallback.
- Test routing, authorization, provider failure, and recovery.

### Phase 2 — Memory, knowledge, and cyber safety foundation
- Add user-controlled memory settings and file retrieval with citations.
- Add retention, export, and deletion controls.
- Establish authorized-scope checks, safe security reporting, and official account-recovery guidance before enabling cyber tools.

### Phase 3 — Personal tools, account rescue, and automation
- Add reminders and user-approved workflows.
- Add official-API integrations incrementally; draft-only mode before enabling send/publish actions.
- Add account-rescue guidance that keeps the account owner in control and uses official recovery interfaces.

### Phase 4 — Voice, vision, and avatar
- Fix foreground voice interaction first.
- Evaluate on-device wake-word support and Android foreground microphone service separately.
- Add speech output, permission-gated camera/image understanding, and optional avatar/lip-sync.

### Phase 5 — Media studio
- Add image/video creation and editing adapters with provider availability, quotas, and cost disclosures.
- Keep media processing asynchronous and report job progress.

### Phase 6 — Device and IoT integrations
- Add supported Android intents and explicitly authorized smart-home integrations.
- Respect OS permissions, device capabilities, and vendor API restrictions.

### Phase 7 — Coding agent and self-maintenance
- Add dependency/security checks, automated tests, build verification, staged releases, and rollback.
- The agent may prepare changes and builds; production changes require user approval.

## Definition of done

A capability is complete only when its UI, backend/API, permissions, error states, tests, documentation, and (where relevant) real-device verification are complete. A roadmap entry, mockup, or passing syntax check alone is not completion.
