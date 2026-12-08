import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('Capacitor Android shell is configured for the UJ AI app', () => {
  const manifest = read('../android/app/src/main/AndroidManifest.xml');
  const activity = read('../android/app/src/main/java/com/ujai/app/MainActivity.java');
  const gradle = read('../android/app/build.gradle');
  const config = read('../public/app-config.js');
  const html = read('../public/index.html');
  assert.match(manifest, /android\.permission\.INTERNET/);
  assert.match(manifest, /android\.permission\.RECORD_AUDIO/);
  assert.match(manifest, /android\.intent\.action\.MAIN/);
  assert.match(activity, /extends BridgeActivity/);
  assert.match(activity, /setAcceptThirdPartyCookies/);
  assert.match(activity, /registerPlugin\\(UJVoicePlugin\\.class\\)/);
  const voicePlugin = read('../android/app/src/main/java/com/ujai/app/UJVoicePlugin.java');
  assert.match(voicePlugin, /RecognizerIntent\\.ACTION_RECOGNIZE_SPEECH/);
  assert.match(voicePlugin, /requestPermissionForAlias\\('microphone'/);
  assert.match(voicePlugin, /@ActivityCallback/);
  assert.match(gradle, /applicationId "com\.ujai\.app"/);
  assert.match(config, /https:\/\/uj-ai-1\.onrender\.com/);
  assert.match(html, /app-config\.js/);
});

test('voice implementation is currently browser foreground speech, not a background wake-word service', () => {
  const app = read('../public/app.js');
  const manifest = read('../android/app/src/main/AndroidManifest.xml');
  assert.match(app, /window\.SpeechRecognition \|\| window\.webkitSpeechRecognition/);
  assert.match(app, /document\.hidden && voiceConversationActive/);
  assert.match(app, /stopListening\(\)/);
  assert.match(app, /fetch\(apiUrl\(path\)/);
  assert.match(app, /credentials: 'include'/);
  assert.doesNotMatch(manifest, /FOREGROUND_SERVICE_MICROPHONE/);
  assert.doesNotMatch(manifest, /foregroundServiceType="microphone"/);
});

test('phone actions are explicit supported shortcuts in the UI', () => {
  const html = read('../public/index.html');
  const app = read('../public/app.js');
  for (const action of ['youtube', 'whatsapp', 'camera', 'chrome', 'settings', 'wifi', 'bluetooth', 'dialer']) {
    assert.match(html, new RegExp('data-phone-action="' + action + '"'));
    assert.match(app, new RegExp(action + ': \\{ label:'));
  }
});
