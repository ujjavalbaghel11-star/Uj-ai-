import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'public/medical-books.json'), 'utf8'));
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'public/app.js'), 'utf8');
const serviceWorker = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

test('medical books catalogue has searchable, attributed entries with secure publisher links', () => {
  assert.ok(Array.isArray(catalogue.items) && catalogue.items.length >= 5);
  const ids = new Set();
  for (const item of catalogue.items) {
    assert.ok(item.id && !ids.has(item.id), 'each resource has a unique id');
    ids.add(item.id);
    for (const field of ['title', 'publisher', 'subject', 'level', 'license', 'description']) {
      assert.equal(typeof item[field], 'string', `${item.id} has ${field}`);
      assert.ok(item[field].trim(), `${item.id} has non-empty ${field}`);
    }
    assert.equal(new URL(item.url).protocol, 'https:');
  }
});

test('Medical Books Library screen and controls are wired into the app', () => {
  for (const id of ['openMedicalLibrary', 'medicalLibraryPanel', 'medicalBookSearch', 'medicalBookCategory', 'medicalBookGrid', 'closeMedicalLibrary']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(app, /loadMedicalBooks/);
  assert.match(app, /renderMedicalBooks/);
  assert.match(app, /sendMessage\(prompt\)/);
  assert.match(serviceWorker, /\/medical-books\.json/);
});
