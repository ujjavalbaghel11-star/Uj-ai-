import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function createWorker({ networkFetch, cached = {} }) {
  const listeners = new Map();
  const cacheWrites = [];
  const cache = {
    put: async (request, response) => { cacheWrites.push({ request, response }); },
    addAll: async () => {}
  };
  const context = {
    URL,
    Response: { error: () => ({ kind: 'network-error' }) },
    fetch: networkFetch,
    caches: {
      open: async () => cache,
      keys: async () => ['old-cache'],
      delete: async () => true,
      match: async key => cached[typeof key === 'string' ? key : new URL(key.url).pathname] || null
    },
    self: {
      location: { origin: 'https://uj.example' },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
      addEventListener: (name, handler) => listeners.set(name, handler)
    }
  };
  vm.runInNewContext(source, context, { filename: 'public/sw.js' });
  return { listeners, cacheWrites };
}

test('offline navigation falls back to the cached app shell', async () => {
  const shell = { kind: 'cached-shell' };
  const worker = createWorker({
    networkFetch: async () => { throw new Error('offline'); },
    cached: { '/index.html': shell }
  });
  let responsePromise;
  const waits = [];
  worker.listeners.get('fetch')({
    request: { method: 'GET', url: 'https://uj.example/study/nursing', mode: 'navigate' },
    respondWith: promise => { responsePromise = promise; },
    waitUntil: promise => waits.push(promise)
  });
  assert.equal(await responsePromise, shell);
  assert.equal(waits.length, 0);
});

test('missing offline assets do not receive the HTML app shell', async () => {
  const worker = createWorker({
    networkFetch: async () => { throw new Error('offline'); },
    cached: { '/index.html': { kind: 'cached-shell' } }
  });
  let responsePromise;
  worker.listeners.get('fetch')({
    request: { method: 'GET', url: 'https://uj.example/app.js', mode: 'cors' },
    respondWith: promise => { responsePromise = promise; },
    waitUntil: () => {}
  });
  assert.deepEqual(await responsePromise, { kind: 'network-error' });
});

test('successful app-shell asset responses schedule a cache write', async () => {
  const worker = createWorker({
    networkFetch: async () => ({ ok: true, type: 'basic', clone: () => ({ kind: 'copy' }) })
  });
  let responsePromise;
  const waits = [];
  worker.listeners.get('fetch')({
    request: { method: 'GET', url: 'https://uj.example/app.js', mode: 'cors' },
    respondWith: promise => { responsePromise = promise; },
    waitUntil: promise => waits.push(promise)
  });
  const response = await responsePromise;
  assert.equal(response.ok, true);
  assert.equal(waits.length, 1);
  await Promise.all(waits);
  assert.equal(worker.cacheWrites.length, 1);
});

test('authenticated API, account routes, query URLs and cross-origin requests bypass cache', async () => {
  const urls = [
    'https://uj.example/api/chats',
    'https://uj.example/account/profile',
    'https://uj.example/index.html?session=private',
    'https://external.example/assets/app.js'
  ];
  for (const url of urls) {
    const worker = createWorker({
      networkFetch: async () => { throw new Error('network should not be intercepted'); }
    });
    let intercepted = false;
    worker.listeners.get('fetch')({
      request: { method: 'GET', url, mode: 'cors' },
      respondWith: () => { intercepted = true; },
      waitUntil: () => {}
    });
    assert.equal(intercepted, false, `${url} must bypass the service worker`);
    assert.equal(worker.cacheWrites.length, 0);
  }
});


test('online navigation responses are never written to Cache Storage', async () => {
  const networkResponse = { ok: true, type: 'basic', clone: () => ({ kind: 'navigation-copy' }) };
  const worker = createWorker({ networkFetch: async () => networkResponse });
  let responsePromise;
  const waits = [];
  worker.listeners.get('fetch')({
    request: { method: 'GET', url: 'https://uj.example/account/settings', mode: 'navigate' },
    respondWith: promise => { responsePromise = promise; },
    waitUntil: promise => waits.push(promise)
  });
  assert.equal(await responsePromise, networkResponse);
  assert.equal(worker.cacheWrites.length, 0);
  assert.equal(waits.length, 0);
});
