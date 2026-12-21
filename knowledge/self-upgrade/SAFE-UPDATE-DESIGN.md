# UJ AI Safe Self-Update and Self-Healing Design

This document defines the intended safety model. It is a design specification, not a claim that autonomous updating or healing is already implemented.

## Update lifecycle

1. Check a signed or otherwise trusted release manifest over HTTPS.
2. Verify release identity, integrity hash, compatibility, and minimum supported version.
3. Download to a staging area; never overwrite the running release directly.
4. Create and verify a restorable backup of application data and configuration.
5. Run syntax checks, unit tests, dependency checks, and health checks in an isolated staging environment.
6. Present the change summary and request user approval before production installation.
7. Activate the new version using an atomic release switch.
8. Run post-update health checks; automatically roll back the application release if checks fail.
9. Keep an audit record of version, timestamp, checks, approval, and rollback result.

## Self-healing lifecycle

- Detect: monitor health endpoints, error rates, storage availability, and failed background tasks.
- Diagnose: classify symptoms and collect minimal redacted diagnostics.
- Propose: generate a bounded remediation plan with risk and expected impact.
- Validate: test the proposed change in staging or a disposable test environment.
- Approve: require explicit approval for data changes, permission changes, account actions, or production modifications.
- Apply: use a narrow allowlisted action, never arbitrary shell execution.
- Verify: rerun health checks and tests.
- Recover: roll back the code change and restore data from a verified backup when possible.

## Non-negotiable safeguards

- No self-modifying production code without a reviewed release artifact.
- No disabling authentication, security controls, logging, or update verification.
- No secret exposure in logs, prompts, browser code, or diagnostics.
- No destructive database migrations without backup and explicit approval.
- No changes to phone permissions or protected Android settings without the operating system's permission flow and user action.
- No automatic actions against third-party devices, accounts, or networks.
- Keep a manual recovery path if the updater itself fails.

## Independence and hardware

The updater can be part of UJ AI's own codebase and need not depend on another AI app. However, trusted release hosting, device storage, compute capacity, operating-system APIs, and optional model runtimes remain infrastructure dependencies. "Self-hosted" does not mean hardware- or infrastructure-free.
