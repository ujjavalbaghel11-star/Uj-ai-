# PostgreSQL migration runbook

Status: design and release gate only. No PostgreSQL driver, database, migration, or deployment is included by this document.

## Current verified source baseline

The inspected `main` branch imports `DatabaseSync` from `node:sqlite`, initializes the schema at process startup, and defaults `DB_PATH` to a local SQLite file. The inspected `render.yaml` declares a Starter web service with a 1 GB disk mounted at `/var/data`; that declaration is not proof that the currently running Render services have that plan or disk attached.

The newer application feature branch `feat/uj-core-private-memory` adds account-scoped `user_memories` data and is still an unmerged PR. Reconcile its schema before preparing a migration from that branch. Do not assume that a migration based only on `main` includes those tables.

## Required target tables

Preserve the existing logical relationships and constraints:

- `users`: stable user IDs, unique normalized email, password salt/hash, creation time.
- `user_pins`: one row per user; retain the existing salt and hash without exposing either to clients.
- `sessions`: token hash (never raw cookie token), user ID, CSRF token, expiry and creation time.
- `passkeys`: credential ID, user ID, public key, signature counter, transports and creation time.
- `webauthn_challenges`: user-scoped challenge and expiry; expired challenges should be pruned, not resurrected.
- `chats`: stable chat ID, owner ID, title, mode and timestamps.
- `messages`: stable message ID, chat ID, owner ID, role, content, mode and timestamp.
- `projects` and `project_files`: preserve owner/project foreign keys and the unique (project, path) constraint.
- `user_memories` when migrating the feature branch: stable note ID, owner ID, key/value and timestamps. Treat note content as untrusted user data.

Use PostgreSQL `BIGINT` for counters where appropriate, `TEXT` for existing ISO timestamps initially, and explicit foreign keys, unique constraints and indexes. A later reviewed migration may convert timestamps to `TIMESTAMPTZ`; do not silently reinterpret existing timezone-less values.

## Safe rollout sequence

1. **Inventory and freeze schema:** choose the exact application commit to migrate; inspect its complete schema and every SQL statement. Do not combine an unmerged feature branch with a production migration by accident.
2. **Provision separately:** create a managed PostgreSQL database with TLS, least-privilege application credentials, network restrictions and automated backups. Keep its URL only in the hosting provider's secret environment. Never commit or paste credentials into source control or chat.
3. **Add a repository adapter:** define the persistence operations used by routes, then implement SQLite and PostgreSQL adapters behind the same interface. Convert positional placeholders and SQLite-only syntax deliberately; do not perform blind text replacement.
4. **Create versioned migrations:** use a schema-migrations table and transactional DDL where PostgreSQL supports it. Add indexes and constraints before switching reads/writes.
5. **Take a consistent SQLite backup:** stop writes or use SQLite's online backup API; do not copy only the main database file while WAL mode is active. Record file size, schema version and SHA-256. Protect the backup as sensitive production data.
6. **Import in dependency order:** users, PINs, sessions, passkeys, challenges, chats, messages, projects, project files, then feature-branch memory notes. Preserve IDs and password/passkey material byte-for-byte. Never log row contents or credential hashes.
7. **Validate before cutover:** compare per-table row counts; check orphan counts, uniqueness, representative account/chat ownership, message ordering, passkey credential lookup, and session expiry. Run an application-level login and chat round-trip against the candidate database using a test account.
8. **Cut over with writes paused:** enable PostgreSQL only after validation and a fresh backup. Do not dual-write unless an explicit idempotent reconciliation design and failure handling have been tested.
9. **Verify restore:** restore a backup into a separate database and run the same integrity and application checks. A successful backup job alone is not proof of recoverability.
10. **Retain rollback:** keep the original SQLite backup read-only. If PostgreSQL validation fails, pause writes and deliberately restore the previous application/database pair; never automatically fall back to an empty local SQLite file.

## Application and security changes required

- The current synchronous `DatabaseSync` call sites must be adapted to async PostgreSQL I/O; do not block the event loop or claim the adapter is complete after adding only the `pg` dependency.
- Use parameterized queries everywhere. Keep per-user ownership predicates in every chat, project, file and memory query.
- Keep cookie sessions HttpOnly, Secure in production, SameSite-appropriate, CSRF-protected, hashed at rest, and revocable. Do not move provider API keys or database credentials into browser code.
- Use a bounded connection pool and verified TLS. Handle pool shutdown and transient connection errors without leaking SQL, credentials or personal data into responses/logs.
- Run schema migrations as a controlled release step, not on every web worker startup.
- Health checks must distinguish configured, connected, migrated and restore-verified states. A boolean environment variable is not evidence that a disk, database, backup or restore works.
- Do not cache authenticated API responses in the service worker.

## Release acceptance gates

The migration is not complete until all of these are evidenced:

- [ ] Exact source commit and schema inventory recorded.
- [ ] PostgreSQL service and TLS connection verified without exposing its URL.
- [ ] Versioned migrations run successfully on an empty database and on a copy of the source schema.
- [ ] All expected tables, indexes, unique constraints and foreign keys verified.
- [ ] Row counts and orphan checks pass for every migrated table.
- [ ] Existing account login, PIN verification, passkey authentication and logout/revocation pass against PostgreSQL.
- [ ] Existing chats/messages load in order; a message created on device A appears after sign-in on device B.
- [ ] Project files and opt-in memory remain isolated by account.
- [ ] Backup restore into a separate database passes integrity and application smoke tests.
- [ ] Rollback procedure is rehearsed; no silent empty-SQLite fallback exists.
- [ ] CI, deployment health, and manual Android/iPhone/desktop browser checks pass.

Until these gates pass, describe cross-device chat sync as not yet verified.
