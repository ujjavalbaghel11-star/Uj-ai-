import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './storage-schema.js';

// Only trusted, static SQL is passed to this adapter; values are always parameters.
export function postgresSql(sql) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

export function postgresOptions(databaseUrl, env = process.env) {
  const url = new URL(databaseUrl);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URL');
  }
  const localTest = env.NODE_ENV !== 'production' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    url.searchParams.get('sslmode') === 'disable';
  // The connection string must not override the explicitly verified TLS policy.
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith('ssl')) url.searchParams.delete(key);
  }
  return {
    connectionString: url.toString(),
    ssl: localTest ? false : { rejectUnauthorized: true, ...(env.DATABASE_SSL_CA ? { ca: env.DATABASE_SSL_CA } : {}) },
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    max: 5,
  };
}

function sqliteConnection(database) {
  return {
    get: async (sql, ...args) => database.prepare(sql).get(...args),
    all: async (sql, ...args) => database.prepare(sql).all(...args),
    run: async (sql, ...args) => database.prepare(sql).run(...args),
  };
}

function openSqlite(filename) {
  if (filename !== ':memory:') fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(filename);
  try {
    if (filename !== ':memory:') {
      fs.chmodSync(filename, 0o600);
      database.exec('PRAGMA journal_mode = WAL;');
    }
    database.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    database.exec(SCHEMA_SQL);
  } catch (error) { database.close(); throw error; }
  const connection = sqliteConnection(database);
  // A transaction awaits multiple operations. Serialize unrelated requests to
  // prevent them from entering the same SQLite transaction during those awaits.
  let tail = Promise.resolve();
  function exclusive(operation) {
    const result = tail.then(operation);
    tail = result.catch(() => {});
    return result;
  }
  return {
    engine: 'sqlite',
    get: (...args) => exclusive(() => connection.get(...args)),
    all: (...args) => exclusive(() => connection.all(...args)),
    run: (...args) => exclusive(() => connection.run(...args)),
    transaction: operation => exclusive(async () => {
      database.exec('BEGIN IMMEDIATE');
      try {
        const value = await operation(connection);
        database.exec('COMMIT');
        return value;
      } catch (error) {
        try { database.exec('ROLLBACK'); } catch {}
        throw error;
      }
    }),
    close: () => exclusive(() => database.close()),
  };
}

function postgresConnection(client) {
  const query = (sql, args) => client.query(postgresSql(sql), args);
  return {
    get: async (sql, ...args) => (await query(sql, args)).rows[0],
    all: async (sql, ...args) => (await query(sql, args)).rows,
    run: async (sql, ...args) => ({ changes: (await query(sql, args)).rowCount }),
  };
}

export async function openPostgres(databaseUrl, env = process.env) {
  const { Pool } = await import('pg');
  const pool = new Pool(postgresOptions(databaseUrl, env));
  pool.on('error', () => console.error('[UJ AI storage] Idle PostgreSQL connection failed'));
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Two app instances starting concurrently must not race schema creation.
      await client.query("SELECT pg_advisory_xact_lock(hashtext('ujai-schema-v1'))");
      await client.query(SCHEMA_SQL);
      await client.query('COMMIT');
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch {}
      throw error;
    } finally { client.release(); }
  } catch (error) { await pool.end(); throw error; }
  return {
    engine: 'postgresql',
    ...postgresConnection(pool),
    transaction: async operation => {
      const client = await pool.connect();
      let broken = false;
      try {
        await client.query('BEGIN');
        const value = await operation(postgresConnection(client));
        await client.query('COMMIT');
        return value;
      } catch (error) {
        try { await client.query('ROLLBACK'); } catch { broken = true; }
        throw error;
      } finally { client.release(broken); }
    },
    close: () => pool.end(),
  };
}

export async function openStorage({ sqlitePath, databaseUrl = '', env = process.env }) {
  // A configured but unavailable PostgreSQL DB must fail startup. Never silently
  // switch to SQLite: that would create a divergent account/history store.
  return databaseUrl ? openPostgres(databaseUrl, env) : openSqlite(sqlitePath);
}
