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


## Ethical Hacking Learning Academy

This is a defensive cybersecurity learning track for beginners, taught in Hindi/Hinglish. It is a learning plan and does not mean the lessons or lab tools are already shipped in the app.

### Learning path
1. **Foundations:** internet and networking concepts, operating-system basics, Linux concepts, privacy, threat modelling, and security vocabulary.
2. **Web security:** how authentication, sessions, access control, input validation, encryption, and secure configuration work; recognize common weakness classes and learn their fixes.
3. **Android security:** app permissions, secure storage, app signing, update hygiene, privacy indicators, and safe mobile-app review.
4. **Network and cloud defence:** asset inventory, secure configuration, firewall concepts, patch management, logging, and incident-response basics.
5. **Responsible disclosure:** scope and permission, documenting observations, impact in plain language, remediation suggestions, and responsible reporting.
6. **Knowledge checks:** short quizzes, progress tracking, revision cards, and a completion summary. Do not represent an in-app completion summary as an accredited certificate.

### Safe practice lab
- Use intentionally vulnerable training exercises, toy examples, and isolated local labs designed for learning.
- Keep exercises offline or sandboxed by default; do not scan public IPs, real organisations, school/work networks, or third-party accounts.
- Every practical task must state its learning goal, safe environment, permitted scope, and defensive takeaway.
- Teach remediation and verification in the lab rather than exploitation of real targets.

## Defensive Cyber Security Toolkit

The toolkit is a proposed integration layer, not a claim that third-party tools are currently connected or bundled.

### Candidate tool categories
- **Web application review:** OWASP ZAP in a local training lab or against an explicitly authorized test deployment, with passive checks preferred by default.
- **Network inventory:** Nmap as a future, tightly scoped asset-inventory adapter; disabled unless the owner has explicitly authorized the exact lab/asset scope. No internet-wide or third-party scanning.
- **Source-code review:** static analysis and secret-detection checks on repositories the user owns or is authorized to review.
- **Dependency review:** dependency vulnerability and outdated-package reports with upgrade guidance.
- **Mobile app review:** manifest, permission, dependency, and secure-storage checks on the user's own app/build.
- **Security report generator:** summarize evidence, affected component, severity rationale, safe reproduction context, and prioritized fixes without exposing secrets.

### Mandatory integration controls
- Tool adapters must be disabled by default until configured and tested.
- Require an authenticated user, an explicit authorization statement, and a narrow allowlist of owned assets or training-lab targets before any active assessment.
- Display the exact target and assessment mode before starting; require a fresh confirmation for every active scan.
- Default to passive, non-destructive checks. No brute force, credential harvesting, phishing, malware, persistence, stealth, evasion, destructive testing, or attempts to bypass access controls.
- Enforce rate limits, timeouts, scope validation, audit logs, and a user-visible stop control.
- Never store passwords, OTPs, recovery codes, session cookies, or discovered secrets in reports. Redact sensitive values.
- Reports must prioritize fixes and safe validation; do not automatically exploit findings or change production systems.
- Before adding a third-party tool, review its license, maintenance status, platform compatibility, resource requirements, and whether it can run safely on the chosen hosting/device environment.
- Do not bundle command-line tools into the Android APK by default. Prefer a server-side or isolated lab runner with strict resource and network restrictions, subject to a separate security review.

### Academy and toolkit delivery stages
1. Publish Hindi/Hinglish beginner lessons, quizzes, and safe-lab guidance.
2. Add a read-only code and dependency review for the existing UJ AI repository.
3. Add report generation and remediation tracking.
4. Evaluate passive web/mobile review in a local sandbox.
5. Consider narrowly scoped active asset checks only after authorization controls, tests, audit logging, and a security review are complete.

A tool is not considered integrated merely because it appears in this roadmap. Integration is complete only after its adapter, scope enforcement, permissions, tests, error handling, documentation, and security review are implemented and verified.


## Medical & Health Knowledge Center

The Medical & Health Knowledge Center is a health-education and information feature. It is not a doctor, pharmacist, diagnostic service, or substitute for professional care. The goal is broad, well-sourced education—not a promise of a complete or always-current database of every medicine, disease, or medical device.

### Knowledge areas
- **Medicines and drug classes:** generic and brand names where verified, common uses, how a medicine generally works, common and serious warnings, known interactions, allergy precautions, storage guidance, and when to ask a doctor or pharmacist. Clearly distinguish approved uses from off-label or uncertain claims.
- **Diseases and conditions:** plain-language overviews, common signs and symptoms, risk factors, prevention, usual diagnostic pathways, treatment categories, and questions a patient can ask a clinician.
- **Tests and investigations:** what common laboratory tests and imaging studies are for, what preparation may be required, what results can and cannot indicate, and why a clinician must interpret results in context.
- **Medical equipment and machines:** educational descriptions of equipment such as thermometers, BP monitors, pulse oximeters, glucometers, ECG and ultrasound systems, X-ray/CT/MRI equipment, oxygen delivery devices, ventilators, infusion pumps, dialysis systems, and laboratory analyzers. Explain purpose, basic components, measurement limitations, patient-safety principles, and which tasks require trained operators.
- **Health literacy and prevention:** first-aid awareness, vaccination information, hygiene, nutrition basics, preventive screening concepts, and how to prepare for appointments.

### Medical device knowledge and safety
- Separate patient-friendly explanations from professional/technical training content.
- Do not provide step-by-step instructions for invasive procedures, medication administration, ventilator settings, infusion rates, dialysis parameters, imaging exposure settings, device calibration, or other high-risk clinical operation.
- For clinical operation, troubleshooting, calibration, servicing, and interpretation, direct users to the manufacturer's current instructions, institutional protocols, and appropriately trained/licensed professionals.
- Never encourage users to alter device settings, disable alarms, ignore warnings, or use equipment beyond its intended purpose.
- Explain that consumer devices can be inaccurate and that symptoms and clinical context matter more than a single home measurement.

### Medication and clinical safety rules
- Do not diagnose a person or prescribe, start, stop, substitute, or change a medicine or its dose.
- Do not calculate individualized doses, including for children, pregnancy, older adults, or people with kidney/liver conditions. Direct these decisions to a licensed clinician or pharmacist.
- Do not recommend obtaining prescription-only medicines without a valid prescription, or encourage sharing medicines.
- For possible overdose, poisoning, severe allergic reaction, breathing difficulty, chest pain, stroke symptoms, severe bleeding, or another emergency, tell the user to seek immediate local emergency medical help; do not delay care to continue chatting.
- Ask users not to share unnecessary identifying details, prescription labels with personal information, or medical record identifiers.
- Clearly label uncertainty, contraindications, interactions, source dates, and when information may vary by country or product formulation.

### Trusted information and updates
- Prefer current official sources and recognized clinical references, such as India's Ministry of Health and Family Welfare, CDSCO, ICMR, national health programmes, WHO, and relevant device manufacturers' official instructions for use.
- Store source title, publisher, jurisdiction, publication/update date, retrieval date, and link with each knowledge item.
- Do not fabricate citations or claim a medicine/device is approved in India unless an authoritative source confirms it.
- Flag stale or conflicting information for review; do not silently present old guidance as current.
- Respect database licenses, copyright, privacy, and applicable health-data rules. Keep health information private and user-controlled.

### User experience
- Offer clear explanations in Hindi/Hinglish and other supported languages, with technical terms explained simply.
- Separate general education from personal medical advice and show a concise safety notice in health-related answers.
- Provide appointment-preparation questions and summaries users can share with their clinician, with user review before sharing.
- Keep a visible emergency-care reminder and encourage professional review for personal treatment decisions.

### Definition of done for this feature
The feature is not complete when a page or static list is added. Completion requires vetted source ingestion, source dates and citations, medication/device safety rules, privacy controls, clinical review appropriate to the content, tests for high-risk prompts, and clear escalation to professional or emergency care.


### Medical Books Library

- Organize a searchable medical-book catalogue by subject and learner level: anatomy, physiology, biochemistry, pathology, microbiology, pharmacology, medicine, surgery, pediatrics, obstetrics and gynecology, nursing, first aid, public health, medical terminology, diagnostics, and biomedical equipment/technology.
- Prioritize books that are openly licensed, public domain, or specifically licensed for UJ AI distribution. Link to the publisher, author, library, or legitimate open-access source; record the licence and permitted uses.
- For copyrighted textbooks that are not licensed for redistribution, provide bibliographic details, edition/year, publisher, ISBN where available, lawful purchase/library links, and brief original summaries or study guides. Do not scrape, reproduce, or distribute full books or unauthorized PDFs.
- Allow users to upload their own book files for private, personal study only where they have the right to use them. Keep uploads private, respect copyright, and do not make user files available to other users.
- Provide chapter/topic search, glossary, concept explanations, revision notes, flashcards, and quizzes generated from permitted source material. Clearly identify the book/edition and page or chapter references when available; distinguish generated explanations from verbatim source text.
- Prefer current editions for clinical subjects, show publication/edition dates, and flag older editions or content that may have changed. A textbook is a learning reference, not a substitute for current clinical guidelines, manufacturer instructions, or professional judgement.
- Never claim the catalogue contains every medical book. Show coverage and source limitations honestly, and provide a way to report outdated, incorrect, or rights-related content.
- Before launch, verify source licences, copyright compliance, privacy and file-security controls, citation quality, and clinical review for high-impact study content.

## Permission-Based AI Calling

This is a planned capability for the existing UJ AI Android app. It is not yet implemented or verified on a real phone.

### Intended user flow
- The user can ask UJ AI to call a contact by name or number.
- Before placing any call, UJ AI must show the resolved contact/number and ask for a clear, one-time confirmation.
- Only after confirmation may it launch a supported Android calling flow. If the device, Android version, default dialer role, or permissions do not support direct call control, fall back to opening the dialer with the number filled in and let the user tap Call.
- Never place repeat, premium-rate, emergency, or international calls automatically; require the user to review the number and confirm each call.
- Provide a clear cancel action before dialing and a visible way for the user to end or take over the call.

### AI-assisted conversation
- Treat live call audio access as a separate, optional capability. Do not assume an ordinary Android app can capture both sides of a cellular call; Android/OEM restrictions and app roles vary.
- Prefer supported, user-visible call integrations or an explicitly enabled speakerphone/companion workflow where lawful and technically supported. Do not bypass Android privacy controls or use hidden recording.
- Before an AI speaks to another person, it must clearly identify itself as UJ AI, explain that it is an AI assistant, and not pretend to be the user.
- The user may choose a clearly disclosed synthetic voice. A voice resembling the user's voice may only be used with the user's explicit informed consent, and must still identify itself as AI; do not use voice cloning to deceive callers or impersonate the user.
- Do not record, store, transcribe, or share call audio by default. If a future feature offers recording/transcription, require separate informed consent, visible indicators, secure storage controls, retention/deletion settings, and compliance with applicable law and the other participant's privacy.
- Keep a human takeover/stop control available. If consent, audio routing, identity, or connection state is uncertain, stop AI speech and return control to the user.

### Permissions, privacy, and safeguards
- Request only the Android permissions and roles actually needed, at the point of use; explain why each is needed.
- Never call a contact, send DTMF tones, disclose personal information, make commitments, or take consequential actions without explicit user confirmation for that action.
- Do not make emergency calls on the user's behalf through an AI flow; direct the user to the device's native emergency calling interface.
- Keep a redacted audit entry for the user's call request and confirmation, not call content.
- Respect contact permissions, Android call/dialer restrictions, carrier rules, local law, and platform policies. Do not promise universal support across devices.

### Definition of done
- UI for contact/number review, one-time confirmation, cancel, call status, and human takeover.
- Android capability/permission checks and safe dialer fallback.
- Tests proving no call starts without explicit confirmation and that cancel/stop works.
- Clear AI identity disclosure and consent/privacy handling for any supported audio path.
- Verification on the target Android device and documentation of unsupported call scenarios.

