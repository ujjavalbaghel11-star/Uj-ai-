import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../public/', import.meta.url);
const [catalogueText, html, app, sw] = await Promise.all([
  readFile(new URL('ai-tools.json', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('app.js', root), 'utf8'),
  readFile(new URL('sw.js', root), 'utf8')
]);
const catalogue = JSON.parse(catalogueText);

test('AI tools directory has a broad, categorized starter catalogue', () => {
  assert.ok(Array.isArray(catalogue.items));
  assert.ok(catalogue.items.length >= 40);
  for (const item of catalogue.items) {
    assert.equal(typeof item.name, 'string');
    assert.ok(item.name.length > 0);
    assert.ok(['chat','search','image','video','audio','code','open','work','health','security'].includes(item.category));
    assert.ok(item.url.startsWith('https://'));
    assert.ok(Array.isArray(item.tags));
  }
});

test('AI tools directory UI and search wiring are present', () => {
  for (const id of ['aiToolsPanel','openAiTools','closeAiTools','aiToolsSearch','aiToolsCategory','aiToolsGrid','aiToolsCount']) {
    assert.ok(html.includes(id), `missing UI element: ${id}`);
  }
  assert.match(app, /fetch\('\/ai-tools\.json'/);
  assert.match(app, /addEventListener\('input',renderAiTools\)/);
  assert.match(app, /addEventListener\('change',renderAiTools\)/);
});

test('service worker precaches the AI tools catalogue and refreshes its cache version', () => {
  assert.match(sw, /\/ai-tools\.json/);
  assert.match(sw, /v7-ai-tools/);
});
