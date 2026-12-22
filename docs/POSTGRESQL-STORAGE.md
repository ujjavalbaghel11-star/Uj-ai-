# Shared PostgreSQL storage (staging first)

UJ AI uses SQLite unless a server-only `DATABASE_URL` is configured. PostgreSQL shares accounts, chats, PIN hashes, sessions, passkey credentials and projects across app instances. A configured PostgreSQL connection that fails will prevent startup instead of silently creating an isolated SQLite store. The health endpoint reports database engine, reachability and shared-database configuration; it deliberately does not claim verified durability.

## Deployment prerequisites

- Use one canonical HTTPS backend URL for all browsers/native clients. Keep the existing WebAuthn relying-party origin/ID stable to preserve usable passkeys.
- Use a dedicated PostgreSQL database and restricted application role with schema access. Do not place these private tables in an API-exposed schema or grant browser clients access. Set `DATABASE_URL` only in the hosting service's private environment settings (never in JavaScript, APK, GitHub, or chat). The connection verifies TLS certificates; a private CA can be supplied in `DATABASE_SSL_CA`. Only non-production loopback connections explicitly requesting `sslmode=disable` omit TLS.
- Do not create or upgrade a paid resource or redeploy until billing and data retention/backups have been checked. A free/ephemeral SQLite filesystem does not guarantee history survives a redeploy.
- Database hosting, backups, restore verification, and real device/voice/biometric testing are separate release gates. In-memory HTTP rate limits are per process; a multi-replica production release will need distributed rate limits.

## Migration (do not run against an active production service)

1. Choose the canonical existing service; verify which SQLite file actually owns the account data. Do not combine two divergent live databases automatically.
2. Stop account/chat writes during the cutover. Create a consistent SQLite backup (including any WAL data, preferably SQLite's backup API) and verify a separate restore. Keep the original service and database unchanged and private.
3. Configure an **empty, dedicated staging** PostgreSQL database using server-side `DATABASE_URL`. Set `SQLITE_SOURCE_PATH` to the verified read-only backup. Run `npm run migrate:postgres -- --confirm-empty-target` on a secured server with the backup available. The schema is created if absent; the data copy runs in a transaction, refuses nonempty targets, checks SQLite integrity/foreign keys/ownership and verifies each table's row count. WebAuthn challenges (not credentials) are intentionally discarded. The script does not log account records, hashes or credentials.
4. In staging, verify logins, PIN, existing history, passkey availability, projects and two independent sessions; perform a separate backup/restore drill and a real service restart/redeploy. Do not expose the staging DB or copy actual private account data into a public environment.
5. Only after verified staging and backup/restore, make the production database change in a planned maintenance window. If cutover fails, stop new writes and return to the untouched original service/database; do not assume new PostgreSQL writes have been copied back. Preserve the new database for reconciliation instead of discarding data.

## Tests

`npm test` runs SQLite, API, native CORS and adapter tests. A dedicated PostgreSQL integration test is skipped unless `UJAI_TEST_DATABASE_URL` points to a disposable **loopback** test database (never the production URL). It creates and removes an isolated temporary schema; verifies migration, rollback, PIN and project persistence, independent account isolation, and two app instances sharing history. CI provides an isolated PostgreSQL service for this test.

Actual hosted migration and synchronized device sessions must still be verified before release.
