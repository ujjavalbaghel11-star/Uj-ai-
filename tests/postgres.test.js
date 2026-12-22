import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openStorage, postgresOptions } from '../storage.js';
import { migrateSqlite } from '../scripts/migrate-sqlite-to-postgres.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testUrl = process.env.UJAI_TEST_DATABASE_URL;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function startApp(storageConfig, t) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const env = { PATH: process.env.PATH, NODE_ENV: 'test', PORT: String(port), PUBLIC_ORIGIN: base, ...storageConfig };
  const child = spawn(process.execPath, ['server.js'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = '';
  child.stdout.on('data', chunk => { logs += chunk; });
  child.stderr.on('data', chunk => { logs += chunk; });
  async function stop() {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exit = new Promise(resolve => child.once('exit', resolve));
    child.kill('SIGTERM');
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
    try { await exit; } finally { clearTimeout(timer); }
    assert.equal(child.exitCode, 0, 'server should stop gracefully');
  }
  t.after(stop);
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${base}/api/health`)).ok) return { base, stop }; } catch {}
    if (child.exitCode !== null) break;
    await sleep(100);
  }
  assert.fail(`test server did not start: ${logs}`);
}
function client(base) {
  let cookie = '', csrf = '';
  return async (route, method = 'GET', body) => {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (csrf) headers['X-CSRF-Token'] = csrf;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${base}${route}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await response.json();
    const nextCookie = response.headers.get('set-cookie');
    if (nextCookie) cookie = nextCookie.split(';')[0];
    if (data.csrfToken) csrf = data.csrfToken;
    return { status: response.status, data };
  };
}

test('PostgreSQL migration, two app instances, account isolation and database rollback', { skip: !testUrl, timeout: 120000 }, async t => {
  // This test is intentionally restricted to a disposable loopback PostgreSQL.
  const rawUrl = new URL(testUrl);
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(rawUrl.hostname), 'use a local disposable database, never production');
  const { Pool } = await import('pg');
  const admin = new Pool(postgresOptions(testUrl, { NODE_ENV: 'test' }));
  const schema = `ujai_test_${crypto.randomBytes(8).toString('hex')}`;
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ujai-pg-'));
  const sqlitePath = path.join(temp, 'source.sqlite');
  let pg;
  const servers = [];
  t.after(async () => {
    // Stop servers before dropping their isolated temporary schema.
    for (const server of servers.reverse()) await server.stop();
    await pg?.close();
    try { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); }
    finally { await admin.end(); fs.rmSync(temp, { recursive: true, force: true }); }
  });
  await admin.query(`CREATE SCHEMA ${schema}`);
  rawUrl.searchParams.set('options', `-c search_path=${schema}`);
  const targetUrl = rawUrl.toString();

  const local = await startApp({ DB_PATH: sqlitePath }, t);
  servers.push(local);
  const a = client(local.base);
  const account = { email: 'migration@example.invalid', password: 'Synthetic-test-password-2026' };
  assert.equal((await a('/api/auth/register', 'POST', account)).status, 201);
  assert.equal((await a('/api/auth/pin/set', 'POST', { pin: '462819' })).status, 200);
  const created = await a('/api/chats', 'POST', { mode: 'personal' });
  assert.equal(created.status, 201);
  const chatId = created.data.chat.id;
  const posted = await a('/api/chat', 'POST', { mode: 'personal', chatId, message: 'Namaste' });
  assert.equal(posted.status, 200);
  const original = (await a(`/api/chats/${chatId}/messages`)).data.messages;
  const project = await a('/api/projects', 'POST', { name: 'Synthetic project' });
  assert.equal(project.status, 201);
  const projectId = project.data.project.id;
  assert.equal((await a(`/api/projects/${projectId}/files`, 'PUT', { path: 'notes.txt', content: 'synthetic' })).status, 200);
  await local.stop();

  // Add a synthetic credential row, not a real biometric or private key.
  const source = await openStorage({ sqlitePath });
  const user = await source.get('SELECT id FROM users WHERE email=?', account.email);
  await source.run('INSERT INTO passkeys(credential_id,user_id,public_key,counter,transports,created_at) VALUES(?,?,?,?,?,?)', 'synthetic-credential', user.id, 'synthetic-public-key', 7, '[]', '2026-12-22T00:00:00.000Z');
  await source.close();

  pg = await openStorage({ sqlitePath: path.join(temp, 'must-not-exist.sqlite'), databaseUrl: targetUrl, env: { NODE_ENV: 'test' } });
  const counts = await migrateSqlite({ sourcePath: sqlitePath, target: pg, confirm: true });
  assert.equal(counts.users, 1);
  assert.equal(counts.user_pins, 1);
  assert.equal(counts.messages, 2);
  assert.equal(counts.passkeys, 1);
  assert.equal(counts.project_files, 1);
  assert.equal(Number((await pg.get('SELECT counter FROM passkeys WHERE credential_id=?', 'synthetic-credential')).counter), 7);
  await assert.rejects(migrateSqlite({ sourcePath: sqlitePath, target: pg, confirm: true }), /not empty/);
  assert.equal(Number((await pg.get('SELECT COUNT(*) AS count FROM users')).count), 1);
  assert.equal(fs.existsSync(path.join(temp, 'must-not-exist.sqlite')), false);
  await assert.rejects(pg.transaction(async tx => {
    await tx.run('DELETE FROM messages WHERE chat_id=?', chatId);
    throw new Error('rollback synthetic test');
  }), /rollback/);
  assert.equal(Number((await pg.get('SELECT COUNT(*) AS count FROM messages WHERE chat_id=?', chatId)).count), 2);

  const first = await startApp({ DATABASE_URL: targetUrl }, t);
  const second = await startApp({ DATABASE_URL: targetUrl }, t);
  servers.push(first, second);
  const device1 = client(first.base), device2 = client(second.base), outsider = client(second.base);
  const health = await device1('/api/health');
  assert.equal(health.data.storage.engine, 'postgresql');
  assert.equal(health.data.storage.durabilityVerified, false);
  assert.equal((await device1('/api/auth/login','POST',account)).status, 200);
  assert.equal((await device2('/api/auth/login','POST',account)).status, 200);
  assert.deepEqual((await device2(`/api/chats/${chatId}/messages`)).data.messages, original);
  assert.equal((await device2('/api/auth/pin/verify','POST',{ pin: '462819' })).status, 200);
  assert.equal((await device2(`/api/projects/${projectId}/files`)).data.files[0].content, 'synthetic');
  assert.equal((await device1('/api/chat','POST',{ mode:'personal', chatId, message:'Hello' })).status, 200);
  assert.equal((await device2(`/api/chats/${chatId}/messages`)).data.messages.length, 4);
  assert.equal((await outsider('/api/auth/register','POST',{ email:'outsider@example.invalid',password:'Synthetic-other-password' })).status,201);
  assert.equal((await outsider(`/api/chats/${chatId}/messages`)).status,404);
  await first.stop();
  await second.stop();
  const restarted = await startApp({ DATABASE_URL: targetUrl }, t);
  servers.push(restarted);
  const fresh = client(restarted.base);
  assert.equal((await fresh('/api/auth/login','POST',account)).status,200);
  assert.equal((await fresh(`/api/chats/${chatId}/messages`)).data.messages.length,4);
});
