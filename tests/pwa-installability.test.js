import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

test('PWA entry point declares the web manifest and iOS home-screen icon', () => {
  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  assert.match(html, /<html\\s+lang=["']hi["']/i);
  assert.match(html, /<link\\s+rel=["']manifest["']\\s+href=["']\\/manifest\\.webmanifest["']/i);
  assert.match(html, /<link\\s+rel=["']apple-touch-icon["']\\s+href=["']\\/icon-192\\.png["']/i);
});

test('PWA manifest has install identity, standalone display and real required PNG icons', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.lang, 'hi-IN');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');

  for (const size of [192, 512]) {
    const icon = manifest.icons.find(item => item.sizes === `${size}x${size}` && item.type === 'image/png');
    assert.ok(icon, `manifest must declare a ${size}px PNG icon`);
    const filename = path.join(publicDir, icon.src.replace(/^\\//, ''));
    const bytes = fs.readFileSync(filename);
    assert.ok(bytes.length >= 24, `${icon.src} must contain a PNG image`);
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `${icon.src} must have a PNG signature`);
    assert.equal(bytes.readUInt32BE(16), size, `${icon.src} width must be ${size}px`);
    assert.equal(bytes.readUInt32BE(20), size, `${icon.src} height must be ${size}px`);
  }
});

test('service worker app shell precaches the manifest and declared home-screen icons', () => {
  const worker = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');
  for (const asset of ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png']) {
    assert.ok(worker.includes(`'${asset}'`) || worker.includes(`"${asset}"`), `service worker must precache ${asset}`);
  }
});
