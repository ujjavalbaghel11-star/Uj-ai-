import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { openPostgres } from '../storage.js';

// Dependency order: parents before children. Explicit column allowlists preserve
// IDs, hashes, credentials, timestamps, and content without dynamic user SQL.
export const TABLES = Object.freeze({
  users: ['id','email','password_salt','password_hash','created_at'],
  user_pins: ['user_id','salt','pin_hash','updated_at'],
  sessions: ['token_hash','user_id','csrf_token','expires_at','created_at'],
  passkeys: ['credential_id','user_id','public_key','counter','transports','created_at'],
  chats: ['id','user_id','title','mode','created_at','updated_at'],
  messages: ['id','chat_id','user_id','role','content','mode','created_at'],
  projects: ['id','user_id','name','description','created_at','updated_at'],
  project_files: ['id','project_id','user_id','path','content','updated_at'],
});
const TARGET_TABLES = [...Object.keys(TABLES), 'webauthn_challenges'];

function checkedSource(filename) {
  if (!filename || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) throw new Error('SQLite source file is missing');
  return new DatabaseSync(filename, { readOnly: true });
}

export async function migrateSqlite({ sourcePath, target, confirm = false }) {
  if (!confirm) throw new Error('Migration requires explicit confirmation');
  if (target.engine !== 'postgresql') throw new Error('Migration target must be PostgreSQL');
  const source = checkedSource(sourcePath);
  try {
    source.exec('PRAGMA query_only = ON; BEGIN;');
    const integrity = source.prepare('PRAGMA integrity_check').all();
    if (integrity.length !== 1 || integrity[0].integrity_check !== 'ok') throw new Error('SQLite integrity check failed');
    if (source.prepare('PRAGMA foreign_key_check').all().length) throw new Error('SQLite foreign-key check failed');
    for (const [child, parent, foreignKey] of [['messages','chats','chat_id'], ['project_files','projects','project_id']]) {
      const wrongOwner = source.prepare(`SELECT 1 FROM ${child} c JOIN ${parent} p ON c.${foreignKey}=p.id WHERE c.user_id<>p.user_id LIMIT 1`).get();
      if (wrongOwner) throw new Error('SQLite ownership check failed');
    }
    return await target.transaction(async tx => {
      // Refuse an existing nonempty target; lock it until the copy commits.
      await tx.run(`LOCK TABLE ${TARGET_TABLES.join(', ')} IN ACCESS EXCLUSIVE MODE`);
      for (const table of TARGET_TABLES) {
        if (await tx.get(`SELECT 1 FROM ${table} LIMIT 1`)) throw new Error(`Target ${table} is not empty; nothing was imported`);
      }
      const counts = {};
      for (const [table, columns] of Object.entries(TABLES)) {
        const select = `SELECT ${columns.join(',')} FROM ${table}`;
        const insert = `INSERT INTO ${table}(${columns.join(',')}) VALUES(${columns.map(() => '?').join(',')})`;
        let count = 0;
        for (const row of source.prepare(select).iterate()) {
          await tx.run(insert, ...columns.map(column => row[column]));
          count++;
        }
        const actual = await tx.get(`SELECT COUNT(*) AS count FROM ${table}`);
        if (Number(actual.count) !== count) throw new Error(`Row-count verification failed for ${table}`);
        counts[table] = count;
      }
      // Outstanding WebAuthn challenges expire on cutover; credentials themselves
      // are preserved. Do not log any session token, hash, email or chat content.
      return counts;
    });
  } finally { source.close(); }
}

async function main() {
  if (!process.env.DATABASE_URL || !process.env.SQLITE_SOURCE_PATH || !process.argv.includes('--confirm-empty-target')) {
    console.error('Set DATABASE_URL and SQLITE_SOURCE_PATH on the server; use --confirm-empty-target only after a backup and maintenance window.');
    process.exitCode = 1;
    return;
  }
  let target;
  try {
    target = await openPostgres(process.env.DATABASE_URL);
    const counts = await migrateSqlite({ sourcePath: process.env.SQLITE_SOURCE_PATH, target, confirm: true });
    console.log('Migration committed. Verified row counts:', JSON.stringify(counts));
  } catch {
    console.error('Migration failed. Target transaction rolled back if started. Check source integrity, target emptiness and database connectivity; no secrets or records are logged.');
    process.exitCode = 1;
  } finally { await target?.close(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
