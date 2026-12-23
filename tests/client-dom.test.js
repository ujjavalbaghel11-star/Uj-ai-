import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import net from 'node:net';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
async function until(predicate, label) {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error('UI did not reach ' + label);
}

test('client registers, sends a chat, then loads saved history in a separate signed-in DOM', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'uj-dom-'));
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = 'http://127.0.0.1:' + port;
  const proc = spawn(process.execPath, ['server.js'], { env: { PATH: process.env.PATH, PORT: String(port), DB_PATH: join(temp,'ui.sqlite'), NODE_ENV: 'test', PUBLIC_ORIGIN: origin }, stdio:'ignore' });
  t.after(async () => { proc.kill(); await new Promise(resolve => setTimeout(resolve,100)); rmSync(temp,{recursive:true,force:true}); });
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(origin + '/api/health')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.equal(ready,true);
  function makeClient() {
    const dom = new JSDOM(read('index.html'), { url: origin, runScripts: 'outside-only', pretendToBeVisual:true });
    t.after(() => dom.window.close());
    let cookie = '';
    dom.window.fetch = async (route, options={}) => {
      const headers = new Headers(options.headers);
      if (cookie) headers.set('Cookie',cookie);
      const response = await fetch(new URL(route, origin),{...options, headers});
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      return response;
    };
    dom.window.eval(read('app-config.js'));
    dom.window.eval(read('app.js'));
    return dom.window.document;
  }
  const phone = makeClient();
  const desktop = makeClient();
  function submit(doc, register) {
    if(register) doc.querySelector('#signUpTab').click();
    doc.querySelector('#email').value='dom-tester@example.test';
    doc.querySelector('#password').value='Local-test-password-123';
    doc.querySelector('#authForm').dispatchEvent(new doc.defaultView.Event('submit',{bubbles:true,cancelable:true}));
  }
  await until(()=>!phone.querySelector('#authScreen').hidden,'sign-in');
  submit(phone,true);
  await until(()=>!phone.querySelector('#appShell').hidden && phone.querySelector('.chat-item'),'registered chat');
  phone.querySelector('#voiceToggle').click();
  phone.querySelector('#messageInput').value='Namaste';
  phone.querySelector('#composer').dispatchEvent(new phone.defaultView.Event('submit',{bubbles:true,cancelable:true}));
  await until(()=>phone.querySelector('#chatMessages').textContent.includes('built-in core'),'local reply');
  submit(desktop,false);
  await until(()=>desktop.querySelector('#chatMessages').textContent.includes('built-in core'),'second session history');
  assert.equal(desktop.querySelector('#authScreen').hidden,true);
  assert.equal(desktop.querySelector('#appShell').hidden,false);
  // Foreground refresh must discover a chat created by another session.
  phone.querySelector('#newChat').click();
  await until(()=>phone.querySelectorAll('.chat-item').length === 2,'new chat');
  desktop.dispatchEvent(new desktop.defaultView.Event('visibilitychange'));
  await until(()=>desktop.querySelectorAll('.chat-item').length === 2,'synced sidebar');
});
