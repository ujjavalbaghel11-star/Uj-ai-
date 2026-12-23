import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('browser uses its own API origin, not a hardcoded deployment', () => {
  const window = {};
  runInNewContext(read('public/app-config.js'), { window });
  assert.equal(window.UJ_API_BASE, '');
});

test('native configuration generator writes the config consumed by the app', t => {
  const temp = mkdtempSync(join(tmpdir(), 'uj-native-config-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const output = join(temp, 'app-config.js');
  const env = { ...process.env, UJ_API_CONFIG_OUTPUT: output, UJ_API_BASE_URL: 'https://api.example.com' };
  const result = spawnSync(process.execPath, ['configure-native-api.mjs'], { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const window = {};
  runInNewContext(readFileSync(output, 'utf8'), { window });
  assert.equal(window.UJ_API_BASE, 'https://api.example.com');
  const invalid = spawnSync(process.execPath, ['configure-native-api.mjs'], { env: { ...env, UJ_API_BASE_URL: 'http://api.example.com' }, encoding: 'utf8' });
  assert.notEqual(invalid.status, 0);
});

test('service worker preloads app configuration for offline startup and never intercepts API requests', () => {
  const handlers = {};
  const precache = [];
  const cache = { addAll: items => { precache.push(...items); } };
  const self = { location: { origin: 'https://app.example.com' }, addEventListener: (name, cb) => { handlers[name] = cb; }, skipWaiting() {} };
  runInNewContext(read('public/sw.js'), { self, caches: { open: async () => cache }, URL });
  let install; handlers.install({ waitUntil: promise => { install = promise; } });
  return install.then(() => {
    assert.ok(precache.includes('/app-config.js'));
    let intercepted = false;
    handlers.fetch({ request: {method: 'GET', url: 'https://app.example.com/api/chats'}, respondWith: () => { intercepted = true; } });
    assert.equal(intercepted, false);
  });
});

test('iOS scaffold declares microphone and speech permissions and matches the release version', () => {
  const plist = read('ios/App/App/Info.plist');
  assert.match(plist, /<key>NSMicrophoneUsageDescription<\/key>\s*<string>[^<]+<\/string>/);
  assert.match(plist, /<key>NSSpeechRecognitionUsageDescription<\/key>\s*<string>[^<]+<\/string>/);
  const version = JSON.parse(read('package.json')).version;
  assert.ok(read('ios/App/App.xcodeproj/project.pbxproj').includes('MARKETING_VERSION = ' + version + ';'));
  assert.ok(read('android/app/build.gradle').includes('versionName "' + version + '"'));
});
