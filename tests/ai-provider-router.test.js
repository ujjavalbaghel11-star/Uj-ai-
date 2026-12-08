import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chooseProviderOrder, getProviderAvailability } from '../ai-provider-router.js';

test('uses the task-appropriate configured provider first', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Help me debug this JavaScript API error',
    available: { gemini: true, openai: true, meta: true }
  }), ['openai', 'meta', 'gemini']);
});

test('uses the available fallback when the preferred provider is not configured', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Write Python code',
    available: { gemini: true, openai: false, meta: true }
  }), ['meta', 'gemini']);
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
  assert.match(sw, /v9-avatar-background/);
});

test('recognizes only provider adapters with the required server credentials', () => {
  assert.deepEqual(getProviderAvailability({
    GEMINI_API_KEY: 'g',
    ANTHROPIC_API_KEY: 'a',
    ANTHROPIC_MODEL: 'claude-model',
    DEEPSEEK_API_KEY: 'd',
    GROQ_API_KEY: 'q',
    GROQ_MODEL: 'llama-model',
    MISTRAL_API_KEY: 'm',
    MISTRAL_MODEL: 'mistral-model',
    XAI_API_KEY: 'x',
    XAI_MODEL: 'grok-model',
    META_API_KEY: 'meta',
    META_BASE_URL: 'https://meta.example/v1',
    META_MODEL: 'meta-model'
  }), {
    gemini: true, openai: false, anthropic: true, deepseek: true,
    meta: true, groq: true, mistral: true, xai: true
  });
});

test('routes automatically across configured Claude and DeepSeek adapters', () => {
  assert.deepEqual(chooseProviderOrder({
    message: 'Help me debug this API error',
    available: { anthropic: true, deepseek: true, gemini: false, openai: false }
  }), ['deepseek', 'anthropic']);
});

test('UJ avatar and custom background assets are wired into the main chat shell', async () => {
  const [html, app, css, sw] = await Promise.all([
    readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../public/app.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/app.css', import.meta.url), 'utf8'),
    readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
  ]);
  assert.match(html, /welcome-orb|uj-avatar/);
  assert.match(app, /\/images\/uj-avatar\.jpg/);
  assert.match(css, /\/images\/uj-background\.svg/);
  assert.match(sw, /\/images\/uj-avatar\.jpg/);
  assert.match(sw, /\/images\/uj-background\.svg/);
});
