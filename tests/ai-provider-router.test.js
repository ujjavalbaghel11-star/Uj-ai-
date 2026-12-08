import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chooseProviderOrder } from '../ai-provider-router.js';

test('uses the task-appropriate configured provider first', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Help me debug this JavaScript API error',
    available: { gemini: true, openai: true, meta: true }
  }), ['openai', 'gemini', 'meta']);
});

test('uses the available fallback when the preferred provider is not configured', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Write Python code',
    available: { gemini: true, openai: false, meta: true }
  }), ['gemini', 'meta']);
});

test('research requests prefer Gemini and then fall back automatically', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Research this topic and provide sources',
    available: { gemini: false, openai: true, meta: true }
  }), ['openai', 'meta']);
});

test('configured order can add providers without exposing a provider picker', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Hello',
    available: { gemini: false, openai: false, meta: true },
    configuredOrder: 'meta,gemini'
  }), ['meta']);
});

test('does not return unavailable or unknown providers', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Hello',
    available: { gemini: true, openai: false, unknown: true },
    configuredOrder: 'unknown,openai'
  }), ['gemini']);
});

test('AI providers are not exposed as a separate option in the chat UI', async () => {
  const [html, app, sw] = await Promise.all([
    readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../public/app.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
  ]);
  assert.doesNotMatch(html, /openAiTools|aiToolsPanel|All AI Tools/);
  assert.doesNotMatch(app, /loadAiTools|renderAiTools|aiToolsItems/);
  assert.doesNotMatch(sw, /ai-tools\.json/);
  assert.match(sw, /v8-autonomous-chat/);
});
