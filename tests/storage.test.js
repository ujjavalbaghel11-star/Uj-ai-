import test from 'node:test';
import assert from 'node:assert/strict';
import { openStorage, postgresOptions, postgresSql } from '../storage.js';
import { migrateSqlite } from '../scripts/migrate-sqlite-to-postgres.mjs';

const userSql = 'INSERT INTO users(id,email,password_salt,password_hash,created_at) VALUES(?,?,?,?,?)';
const user = id => [id, `${id}@example.invalid`, 'test-salt', 'test-hash', '2026-12-22T00:00:00.000Z'];

test('storage adapter preserves parameter binding and rolls back failed SQLite transactions', async t => {
  const db = await openStorage({ sqlitePath: ':memory:' });
  t.after(() => db.close());
  await db.run(userSql, ...user('existing'));
  await assert.rejects(db.transaction(async tx => {
    await tx.run(userSql, ...user('new'));
    await tx.run(userSql, ...user('existing'));
  }));
  assert.equal(await db.get('SELECT id FROM users WHERE id=?', 'new'), undefined);
  assert.equal((await db.get('SELECT id FROM users WHERE id=?', 'existing')).id, 'existing');
  assert.equal(await db.get('SELECT id FROM users WHERE email=?', "x' OR '1'='1"), undefined);
});

test('independent SQLite requests cannot observe or enter a transaction that rolls back', async t => {
  const db = await openStorage({ sqlitePath: ':memory:' });
  t.after(() => db.close());
  let release, entered;
  const wait = new Promise(resolve => { release = resolve; });
  const ready = new Promise(resolve => { entered = resolve; });
  const transaction = db.transaction(async tx => {
    await tx.run(userSql, ...user('uncommitted'));
    entered();
    await wait;
    throw new Error('intentional rollback');
  });
  const failure = assert.rejects(transaction, /intentional rollback/);
  await ready;
  const independent = db.run(userSql, ...user('independent'));
  release();
  await failure;
  await independent;
  assert.equal(await db.get('SELECT id FROM users WHERE id=?', 'uncommitted'), undefined);
  assert.equal((await db.get('SELECT id FROM users WHERE id=?', 'independent')).id, 'independent');
});

test('PostgreSQL connection configuration enforces certificate verification outside loopback development', () => {
  const fake = 'postgresql://demo:fake@db.example.invalid/test?sslmode=disable';
  const production = postgresOptions(fake, { NODE_ENV: 'production' });
  assert.equal(production.ssl.rejectUnauthorized, true);
  assert.equal(new URL(production.connectionString).searchParams.has('sslmode'), false);
  assert.equal(postgresOptions('postgres://demo:fake@127.0.0.1/test?sslmode=disable', { NODE_ENV: 'test' }).ssl, false);
  assert.equal(postgresOptions('postgres://demo:fake@127.0.0.1/test?sslmode=disable', { NODE_ENV: 'production' }).ssl.rejectUnauthorized, true);
  assert.throws(() => postgresOptions('https://example.invalid', {}), /PostgreSQL/);
  assert.equal(postgresSql('SELECT * FROM users WHERE email=? AND id=?'), 'SELECT * FROM users WHERE email=$1 AND id=$2');
});

test('migration rejects unconfirmed or non-Postgres targets without touching files', async () => {
  await assert.rejects(migrateSqlite({ sourcePath: '/nonexistent', target: { engine: 'postgresql' } }), /confirmation/);
  await assert.rejects(migrateSqlite({ sourcePath: '/nonexistent', target: { engine: 'sqlite' }, confirm: true }), /PostgreSQL/);
});
