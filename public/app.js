const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const API_BASE = String(window.UJ_API_BASE || '').replace(/\/+$/, '');
const apiUrl = path => API_BASE ? `${API_BASE}${path}` : path;
let csrfToken = '';
let authMode = 'login';
let currentChatId = null;
let currentMode = 'personal';
let voiceOutput = true;
let voiceConversationActive = false;
let activeRecognition = null;
let speechQueueToken = 0;
let pendingSpeechResolve = null;
let voiceRestartTimer = null;
let voiceRetryDelay = 500;
let installPrompt = null;
let refreshTimer = null;
let voiceServerReady = false;
let voiceFallbackActive = false;
let activeVoiceAudio = null;

function setStatus(message, kind = 'muted') {
  const el = $('#composerStatus');
  if (el) { el.textContent = message; el.dataset.kind = kind; }
}
function setAuthStatus(message) { $('#authStatus').textContent = message; }
async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD'].includes(method) && csrfToken) headers['X-CSRF-Token'] = csrfToken;
  const send = async () => {
    const response = await fetch(apiUrl(path), {
      method, headers, credentials: API_BASE ? 'include' : 'same-origin',
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const data = options.responseType === 'blob' && response.ok ? await response.blob() : await response.json().catch(() => ({}));
    return { response, data };
  };
  let { response, data } = await send();
  if (response.status === 403 && data.error === 'Security token expired. Refresh and try again.' && !['GET', 'HEAD'].includes(method)) {
    const sessionResponse = await fetch(apiUrl('/api/auth/session'), { credentials: API_BASE ? 'include' : 'same-origin', cache: 'no-store' });
    const session = await sessionResponse.json().catch(() => ({}));
    if (!sessionResponse.ok || !session.authenticated || typeof session.csrfToken !== 'string') {
      csrfToken = '';
      throw new Error('Session expired. Sign in again and retry.');
    }
    csrfToken = session.csrfToken;
    headers['X-CSRF-Token'] = csrfToken;
    ({ response, data } = await send());
  }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function showAuth() {
  $('#authScreen').hidden = false;
  $('#appShell').hidden = true;
  clearInterval(refreshTimer);
}
function showApp(user) {
  $('#authScreen').hidden = true;
  $('#appShell').hidden = false;
  $('#accountEmail').textContent = user.email;
  $('#sidebar').classList.remove('open');
  $('#sidebarScrim').hidden = true;
}
function setAuthMode(mode) {
  authMode = mode;
  const register = mode === 'register';
  $('#authForm').hidden = false;
  $('#forgotForm').hidden = true;
  $('#resetForm').hidden = true;
  $('.auth-tabs').hidden = false;
  $('.or-divider').hidden = false;
  $('#googleLogin').hidden = $('#googleLogin').dataset.restoreHidden === 'true';
  $('#passkeyLogin').hidden = $('#passkeyLogin').dataset.restoreHidden === 'true';
  $('#signInTab').classList.toggle('active', !register);
  $('#signUpTab').classList.toggle('active', register);
  $('#authTitle').textContent = register ? 'अपना UJ AI account बनाएं' : 'UJ AI में स्वागत है';
  $('#authSubmit').textContent = register ? 'Create account' : 'Sign in';
  $('#password').autocomplete = register ? 'new-password' : 'current-password';
  $('#passwordHint').textContent = register ? 'कम से कम 10 characters का मजबूत password चुनें।' : 'अपना account password डालें।';
  setAuthStatus('');
}
function messageElement(message, fallbackMode = currentMode) {
  const wrapper = document.createElement('article');
  wrapper.className = `message ${message.role}`;
  const heading = document.createElement('div');
  heading.className = 'message-heading';
  if (message.role === 'assistant') {
    const avatar = document.createElement('img');
    const messageMode = message.mode || fallbackMode;
    const isJarvisReply = messageMode === 'jarvis';
    avatar.className = isJarvisReply ? 'uj-avatar jarvis-message-avatar' : 'uj-avatar';
    avatar.src = isJarvisReply ? '/jarvis-avatar.webp' : (window.UJ_AI_AVATAR || '');
    avatar.alt = isJarvisReply ? 'UJ JARVIS' : 'UJ AI';
    avatar.loading = 'lazy';
    if (isJarvisReply) {
      const frame = document.createElement('div');
      frame.className = 'jarvis-message-frame';
      frame.append(avatar);
      heading.append(frame);
    } else {
      heading.append(avatar);
    }
  }
  const role = document.createElement('div');
  role.className = 'message-role';
  role.textContent = message.role === 'user' ? 'आप' : ((message.mode || fallbackMode) === 'jarvis' ? 'UJ JARVIS' : 'UJ AI');
  heading.append(role);
  const body = document.createElement('div');
  body.textContent = message.content;
  wrapper.append(heading, body);
  return wrapper;
}
function renderMessages(messages) {
  const area = $('#chatMessages');
  const wasNearBottom = area.scrollHeight - area.scrollTop - area.clientHeight < 100;
  area.replaceChildren();
  if (!messages.length) {
    const welcome = document.createElement('section');
    welcome.id = 'welcome';
    welcome.className = 'welcome-panel';
    welcome.innerHTML = '<div class="welcome-orb">UJ</div><p class="eyebrow">NAMASTE</p><h1>आज क्या सीखें या बनाएं?</h1><p class="muted">Hindi या Hinglish में पूछें। आपकी chat history account के साथ sync होती है।</p><div class="suggestion-grid"><button class="suggestion" data-prompt="Mujhe aaj ke din ka simple plan banane mein help karo.">आज का plan बनाओ</button><button class="suggestion" data-prompt="Nursing study ke liye vital signs ko simple Hindi mein samjhao.">Nursing topic समझाओ</button><button class="suggestion" data-prompt="Mujhe JavaScript ka ek beginner-friendly example samjhao.">Coding शुरू करें</button><button class="suggestion" data-prompt="Cybersecurity ke basic defensive principles Hindi mein samjhao.">Cybersecurity सीखें</button></div>';
    area.append(welcome);
  } else {
    for (const item of messages) area.append(messageElement(item, item.mode || currentMode));
  }
  if (wasNearBottom || !messages.length) area.scrollTop = area.scrollHeight;
}
async function loadChats(preferredId = currentChatId) {
  const data = await api('/api/chats');
  const list = $('#chatList');
  list.replaceChildren();
  for (const chat of data.chats) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `chat-item${chat.id === preferredId ? ' active' : ''}`;
    button.textContent = chat.title;
    button.title = chat.title;
    button.addEventListener('click', () => openChat(chat.id, chat.mode));
    list.append(button);
  }
  return data.chats;
}
async function createChat(mode = currentMode) {
  const data = await api('/api/chats', { method: 'POST', body: { mode } });
  currentChatId = data.chat.id;
  currentMode = data.chat.mode;
  await loadChats(currentChatId);
  await loadMessages();
  return data.chat;
}
async function openChat(id, mode = 'personal') {
  currentChatId = id;
  currentMode = mode;
  updateModeButtons();
  const chatStatus = $('#dashboardChatStatus');
  if (chatStatus) chatStatus.textContent = 'Active';
  await loadChats(id);
  await loadMessages();
  $('#sidebar').classList.remove('open');
  $('#sidebarScrim').hidden = true;
}
async function loadMessages() {
  if (!currentChatId) return;
  const data = await api(`/api/chats/${encodeURIComponent(currentChatId)}/messages`);
  renderMessages(data.messages);
}
function updateModeButtons() {
  $$('[data-mode]').forEach(button => button.classList.toggle('active', button.dataset.mode === currentMode));
  const hints = { personal: 'UJ AI से कुछ भी पूछें…', nursing: 'Nursing Study के बारे में पूछें…', coding: 'Code या programming के बारे में पूछें…', cybersecurity: 'Cybersecurity, networking या logs के बारे में पूछें…', folax: 'Folax Mode में कुछ भी पूछें…', jarvis: 'UJ JARVIS से बात करें…' };
  $('#messageInput').placeholder = hints[currentMode] || hints.personal;
  const isJarvis = currentMode === 'jarvis';
  const avatar = $('#dashboardAvatar');
  const jarvisFallback = $('#jarvisAvatarFallback');
  if (avatar) {
    avatar.onerror = () => {
      avatar.onerror = null;
      avatar.hidden = true;
    };
    avatar.src = window.UJ_AI_AVATAR || '/jarvis-avatar.webp';
    avatar.hidden = isJarvis;
  }
  if (jarvisFallback) jarvisFallback.hidden = !isJarvis;
  const name = $('#dashboardAssistantName');
  const description = $('#dashboardAssistantDescription');
  const greeting = $('#dashboardGreeting');
  if (name) name.textContent = isJarvis ? 'UJ JARVIS' : 'UJ AI';
  if (description) description.textContent = isJarvis ? 'Male-style voice · Hindi · Hinglish' : 'Female-style voice · Hindi · Hinglish';
  if (greeting) greeting.textContent = isJarvis ? 'JARVIS ONLINE' : 'Namaste, UJ!';
}
async function enterApp(user) {
  const pinState = await api('/api/auth/pin/status');
  if (pinState.enabled) {
    let unlocked = false;
    for (let attempt = 0; attempt < 5 && !unlocked; attempt++) {
      const entered = window.prompt('UJ AI App PIN डालें (6–12 digits):');
      if (entered === null) { await api('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {}); csrfToken = ''; showAuth(); setAuthStatus('PIN lock के कारण sign out किया गया।'); return; }
      try { await api('/api/auth/pin/verify', { method: 'POST', body: { pin: entered } }); unlocked = true; }
      catch (error) { if (attempt === 4) { await api('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {}); csrfToken = ''; showAuth(); setAuthStatus('कई गलत PIN प्रयासों के बाद sign out किया गया।'); return; } window.alert(error.message); }
    }
  }
  showApp(user);
  const health = await api('/api/health');
  voiceServerReady = Boolean(health.heygenTtsReady || health.kokoroTtsReady || health.voiceTtsReady);
  const providerStatus = `UJ Core: ${health.coreReady ? 'Online' : 'Unavailable'} · Gemini: ${health.geminiReady ? 'Ready' : 'Optional'} · ChatGPT: ${health.openaiReady ? 'Ready' : 'Optional'} · Google Search: ${health.googleSearchReady ? 'Ready' : 'Unavailable'}`;
  $('#connectionStatus').textContent = health.coreReady ? providerStatus : 'UJ Core unavailable';
  const dashboardAi = $('#dashboardAiStatus');
  const dashboardVoice = $('#dashboardVoiceStatus');
  if (dashboardAi) dashboardAi.textContent = health.coreReady ? `UJ Core${health.geminiReady ? ' + Gemini' : ''}${health.openaiReady ? ' + OpenAI' : ''}` : 'Needs setup';
  if (dashboardVoice) dashboardVoice.textContent = voiceServerReady ? 'Custom voice configured' : 'Phone voice fallback';
  const setAgentStatus = (id, ready, label) => {
    const node = document.getElementById(id);
    if (node) node.textContent = ready ? '● Connected' : label;
  };
  setAgentStatus('agentGeminiStatus', health.geminiReady, '○ Not configured');
  setAgentStatus('agentOpenAIStatus', health.openaiReady, '○ Not configured');
  setAgentStatus('agentMetaStatus', false, '○ Not connected');
  setAgentStatus('agentClaudeStatus', false, '○ Not connected');
  setAgentStatus('agentDeepSeekStatus', health.deepseekReady, '○ Not configured');
  setAgentStatus('agentGrokStatus', false, '○ Not connected');
  setAgentStatus('agentQwenStatus', health.qwenReady, '○ Not configured');
  setAgentStatus('agentKimiStatus', health.kimiReady, '○ Not configured');
  setAgentStatus('agentPerplexityStatus', health.perplexityReady, '○ Not configured');
  const dashboardSystem = $('#dashboardSystemStatus');
  if (dashboardSystem) dashboardSystem.textContent = health.coreReady ? 'CORE ONLINE' : 'CORE OFFLINE';
  $('#googleLogin').hidden = !health.googleSignInAvailable;
  $('#passkeyLogin').hidden = !health.passkeysAvailable || !window.PublicKeyCredential;
  $('#addPasskey').hidden = !health.passkeysAvailable || !window.PublicKeyCredential;
  const chats = await loadChats(null);
  if (chats.length) await openChat(chats[0].id, chats[0].mode);
  else await createChat('personal');
  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    if (!document.hidden && currentChatId) loadMessages().catch(() => {});
  }, 60000);
}

$('#signInTab').addEventListener('click', () => setAuthMode('login'));
$('#signUpTab').addEventListener('click', () => setAuthMode('register'));
$('#authForm').addEventListener('submit', async event => {
  event.preventDefault();
  const email = $('#email').value.trim();
  const password = $('#password').value;
  const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
  $('#authSubmit').disabled = true;
  setAuthStatus('Account verify ho raha hai…');
  try {
    const data = await api(endpoint, { method: 'POST', body: { email, password } });
    csrfToken = data.csrfToken;
    $('#password').value = '';
    await enterApp(data.user);
  } catch (error) { setAuthStatus(error.message); }
  finally { $('#authSubmit').disabled = false; }
});
$('#forgotPassword').addEventListener('click', () => {
  $('#authForm').hidden = true;
  $('#forgotForm').hidden = false;
  $('.auth-tabs').hidden = true;
  $('.or-divider').hidden = true;
  $('#googleLogin').dataset.restoreHidden = String($('#googleLogin').hidden);
  $('#passkeyLogin').dataset.restoreHidden = String($('#passkeyLogin').hidden);
  $('#googleLogin').hidden = true;
  $('#passkeyLogin').hidden = true;
  $('#authTitle').textContent = 'Password reset करें';
  $('#forgotEmail').value = $('#email').value.trim();
  setAuthStatus('');
  $('#forgotEmail').focus();
});
$('#backToSignIn').addEventListener('click', () => setAuthMode('login'));
$('#forgotForm').addEventListener('submit', async event => {
  event.preventDefault();
  $('#forgotSubmit').disabled = true;
  setAuthStatus('Reset request process ho raha hai…');
  try {
    const data = await api('/api/auth/password/forgot', {
      method: 'POST',
      body: { email: $('#forgotEmail').value.trim() }
    });
    setAuthStatus(data.message);
  } catch (error) { setAuthStatus(error.message); }
  finally { $('#forgotSubmit').disabled = false; }
});
$('#resetBackToSignIn').addEventListener('click', () => {
  history.replaceState(null, '', '/');
  location.reload();
});
$('#resetForm').addEventListener('submit', async event => {
  event.preventDefault();
  const token = new URLSearchParams(location.search).get('token') || '';
  $('#resetSubmit').disabled = true;
  setAuthStatus('Password reset ho raha hai…');
  try {
    const data = await api('/api/auth/password/reset', {
      method: 'POST',
      body: { token, password: $('#newPassword').value }
    });
    $('#newPassword').value = '';
    history.replaceState(null, '', '/');
    location.reload();
  } catch (error) { setAuthStatus(error.message); }
  finally { $('#resetSubmit').disabled = false; }
});
$('#passkeyLogin').addEventListener('click', async () => {
  if (!window.PublicKeyCredential || !navigator.credentials) { setAuthStatus('Is browser mein passkey supported nahi hai. Password se sign in karein.'); return; }
  const email = $('#email').value.trim();
  if (!email) { setAuthStatus('Pehle apna email enter karein.'); return; }
  $('#passkeyLogin').disabled = true;
  setAuthStatus('Device verification shuru ho raha hai…');
  try {
    const start = await api('/api/auth/passkey/login/options', { method: 'POST', body: { email } });
    const credential = await navigator.credentials.get({ publicKey: decodeRequestOptions(start.options) });
    const data = await api('/api/auth/passkey/login/verify', { method: 'POST', body: { flowId: start.flowId, credential: serializeAssertion(credential) } });
    csrfToken = data.csrfToken;
    await enterApp(data.user);
  } catch (error) { setAuthStatus(error.message || 'Passkey sign in complete nahi hua.'); }
  finally { $('#passkeyLogin').disabled = false; }
});
$('#googleLogin').addEventListener('click', () => { window.location.assign('/api/auth/google'); });
$('#setPin').addEventListener('click', async () => {
  const first = window.prompt('नया App PIN डालें (6–12 digits):');
  if (first === null) return;
  const second = window.prompt('PIN दोबारा डालें:');
  if (second === null) return;
  if (first !== second) { setStatus('दोनों PIN match नहीं हुए।', 'error'); return; }
  try {
    await api('/api/auth/pin/set', { method: 'POST', body: { pin: first } });
    setStatus('App PIN सुरक्षित रूप से सेट हो गया। अगली बार sign in पर PIN माँगा जाएगा।', 'success');
  } catch (error) { setStatus(error.message, 'error'); }
});

$('#addPasskey').addEventListener('click', async () => {
  if (!window.PublicKeyCredential || !navigator.credentials) { setStatus('Is browser mein passkey supported nahi hai.'); return; }
  $('#addPasskey').disabled = true;
  try {
    const start = await api('/api/auth/passkey/register/options', { method: 'POST', body: {} });
    const credential = await navigator.credentials.create({ publicKey: decodeCreationOptions(start.options) });
    await api('/api/auth/passkey/register/verify', { method: 'POST', body: { flowId: start.flowId, credential: serializeAttestation(credential) } });
    setStatus('Passkey add ho gayi. Agli baar supported device par biometrics use kar sakte hain.', 'success');
  } catch (error) { setStatus(error.message); }
  finally { $('#addPasskey').disabled = false; }
});
$('#logout').addEventListener('click', async () => {
  try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch {}
  csrfToken = '';
  currentChatId = null;
  showAuth();
  setAuthStatus('Aap sign out ho gaye.');
});
$('#newChat').addEventListener('click', () => createChat(currentMode).catch(error => setStatus(error.message)));

$$$('[data-mode]').forEach(button => button.addEventListener('click', () => {
  currentMode = button.dataset.mode;
  updateModeButtons();
  setStatus(`${button.textContent} mode selected.`);
}));

function addTemporaryMessage(role, content, mode = currentMode) {
  const area = $('#chatMessages');
  $('#welcome')?.remove();
  const element = messageElement({ role, content, mode }, mode);
  area.append(element);
  area.scrollTop = area.scrollHeight;
  return element.lastElementChild;
}
async function sendMessage(text, { fromVoice = false } = {}) {
  const message = String(text || '').trim();
  if (!message) return;
  const phoneAction = detectPhoneCommand(message);
  if (phoneAction) {
    $('#messageInput').value = '';
    addTemporaryMessage('user', message);
    const result = addTemporaryMessage('assistant', `फोन action: ${phoneAction.label}. Android पर browser अनुमति दे तो app/settings खुलेगा; नहीं तो नीचे button दबाएँ।`);
    const retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'phone-open-button'; retry.textContent = `अब ${phoneAction.label} खोलें`;
    retry.addEventListener('click', () => launchPhoneAction(phoneAction.key));
    result.append(document.createElement('br'), retry);
    launchPhoneAction(phoneAction.key);
    return;
  }

  const input = $('#messageInput');
  const sendButton = $('#sendButton');
  const dashboardChatStatus = $('#dashboardChatStatus');
  sendButton.disabled = true;
  if (dashboardChatStatus) dashboardChatStatus.textContent = 'Sending…';
  let userBubble = null;
  let answerBubble = null;
  try {
    if (!currentChatId) {
      setStatus('Chat तैयार हो रही है…');
      await createChat(currentMode);
    }
    if (!currentChatId) throw new Error('Chat शुरू नहीं हो पाई। नया chat बनाकर फिर कोशिश करें।');

    userBubble = addTemporaryMessage('user', message);
    answerBubble = addTemporaryMessage('assistant', 'जवाब आ रहा है…');
    const data = await api('/api/chat', { method: 'POST', body: { chatId: currentChatId, message, mode: currentMode } });
    if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('AI server ने खाली जवाब दिया। दोबारा कोशिश करें।');
    answerBubble.textContent = data.reply;
    if (dashboardChatStatus) dashboardChatStatus.textContent = 'Active';
    const messageArea = $('#chatMessages');
    if (messageArea) messageArea.scrollTop = messageArea.scrollHeight;
    if (input.value.trim() === message) {
      input.value = '';
      input.style.height = '42px';
    }
    loadChats(currentChatId).catch(() => {});
    if (voiceOutput) {
      try {
        await speak(data.reply);
        if (fromVoice && voiceConversationActive) setStatus('जवाब पूरा हुआ। अब आप बोल सकते हैं।');
      } catch (voiceError) {
        const reason = String(voiceError?.message || 'Voice playback unavailable').slice(0, 180);
        setStatus(`जवाब मिल गया, लेकिन आवाज़ नहीं चल पाई: ${reason}`, 'error');
      }
    }
  } catch (error) {
    // Keep the user's message visible when the server/provider fails. Removing it
    // made a failed send look as if the message had vanished without being sent.
    answerBubble?.closest('.message')?.remove();
    if (!userBubble) userBubble = addTemporaryMessage('user', message);
    if (!fromVoice && !input.value.trim()) input.value = message;
    const reason = error.message || 'Message send नहीं हो पाया। फिर कोशिश करें।';
    addTemporaryMessage('assistant', `यह message अभी process नहीं हो पाया: ${reason}\nआपका message input में सुरक्षित रखा गया है—service ठीक होने पर फिर Send कर सकते हैं।`);
    setStatus(reason, 'error');
  } finally {
    sendButton.disabled = false;
    if (dashboardChatStatus) dashboardChatStatus.textContent = 'Active';
    if (!fromVoice) input.focus();
  }
}
const PHONE_ACTIONS = {
  youtube: { label: 'YouTube', android: 'intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;end', ios: 'youtube://' },
  whatsapp: { label: 'WhatsApp', android: 'intent://send/#Intent;scheme=whatsapp;package=com.whatsapp;end', ios: 'whatsapp://' },
  camera: { label: 'Camera', android: 'intent://#Intent;action=android.media.action.IMAGE_CAPTURE;end', ios: 'camera://' },
  chrome: { label: 'Chrome', android: 'intent://www.google.com/#Intent;scheme=https;package=com.android.chrome;end', ios: 'googlechrome://' },
  settings: { label: 'Settings', android: 'intent://#Intent;action=android.settings.SETTINGS;end' },
  wifi: { label: 'Wi-Fi settings', android: 'intent://#Intent;action=android.settings.WIFI_SETTINGS;end' },
  bluetooth: { label: 'Bluetooth settings', android: 'intent://#Intent;action=android.settings.BLUETOOTH_SETTINGS;end' },
  dialer: { label: 'Phone dialer', android: 'tel:', ios: 'tel:' }
};
function detectPhoneCommand(text) {
  const value = text.toLocaleLowerCase('en-IN').replace(/[.,!?।]/g, ' ').replace(/\s+/g, ' ').trim();
  const patterns = [
    ['youtube', /(?:youtube|यूट्यूब).*(?:kholo|khol do|open|chalao|खोलो|खोल दो|चलाओ|चला दो|चालू करो)|(?:kholo|open|खोलो|खोल दो|चलाओ|चालू करो).*(?:youtube|यूट्यूब)/],
    ['whatsapp', /(?:whatsapp|व्हाट्सएप).*(?:kholo|khol do|open|खोलो|खोल दो|चालू करो)|(?:kholo|open|खोलो|खोल दो|चालू करो).*(?:whatsapp|व्हाट्सएप)/],
    ['camera', /(?:camera|कैमरा).*(?:kholo|khol do|open|खोलो|खोल दो|चालू करो)|(?:kholo|open|खोलो|खोल दो|चालू करो).*(?:camera|कैमरा)/],
    ['chrome', /(?:chrome|क्रोम|browser|ब्राउज़र).*(?:kholo|khol do|open|खोलो|खोल दो|चालू करो)|(?:kholo|open|खोलो|खोल दो|चालू करो).*(?:chrome|क्रोम|browser|ब्राउज़र)/],
    ['wifi', /(?:wifi|wi fi|वाई.?फाई).*(?:setting|सेटिंग).*(?:kholo|open|खोलो|खोल दो)|(?:wifi|wi fi|वाई.?फाई).*(?:kholo|open|खोलो|खोल दो)/],
    ['bluetooth', /(?:bluetooth|ब्लूटूथ).*(?:setting|सेटिंग)?.*(?:kholo|open|खोलो|खोल दो|चालू करो)/],
    ['settings', /(?:phone )?(?:settings|setting|सेटिंग).*(?:kholo|khol do|open|खोलो|खोल दो)|(?:kholo|open|खोलो|खोल दो).*(?:settings|setting|सेटिंग)/],
    ['dialer', /(?:phone|dialer|call screen|डायलर|फोन).*(?:kholo|khol do|open|खोलो|खोल दो)|(?:kholo|open|खोलो|खोल दो).*(?:phone|dialer|डायलर|फोन)/]
  ];
  for (const [key, pattern] of patterns) if (pattern.test(value)) return { key, label: PHONE_ACTIONS[key].label };
  return null;
}
function launchPhoneAction(key) {
  const action = PHONE_ACTIONS[key];
  if (!action) return;
  const android = /Android/i.test(navigator.userAgent);
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const target = android ? action.android : (ios ? action.ios : null);
  if (!target) { setStatus(`${action.label}: यह shortcut Android/iOS phone पर उपलब्ध है।`, 'error'); return; }
  if (key === 'dialer') { window.location.href = target; return; }
  setStatus(`${action.label} खोलने की कोशिश…`);
  window.location.href = target;
  window.setTimeout(() => setStatus(`अगर ${action.label} नहीं खुला, ऊपर का “अब ${action.label} खोलें” button दबाएँ।`), 900);
}
$$$('[data-phone-action]').forEach(button => button.addEventListener('click', () => launchPhoneAction(button.dataset.phoneAction)));
$('#composer').addEventListener('submit', event => { event.preventDefault(); sendMessage($('#messageInput').value); });
$('#messageInput').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(event.currentTarget.value); }
});
$('#messageInput').addEventListener('input', event => {
  event.currentTarget.style.height = '42px';
  event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 150)}px`;
});
document.addEventListener('click', event => {
  const suggestion = event.target.closest('[data-prompt]');
  if (suggestion) sendMessage(suggestion.dataset.prompt);
});
async function saveUserMemory() {
  const key = String(window.prompt('Memory key (example: reply_style, project_name):') || '').trim().toLowerCase();
  if (!key) return;
  if (!/^[a-z0-9._-]{1,64}$/.test(key)) { setStatus('Memory key में केवल letters, numbers, dot, underscore और hyphen रखें।', 'error'); return; }
  const value = String(window.prompt('कौन-सी सामान्य preference या project detail याद रखनी है?') || '').trim();
  if (!value) return;
  try {
    await api(`/api/memory/${encodeURIComponent(key)}`, { method: 'PUT', body: { value } });
    setStatus('Memory note सुरक्षित हो गया। यह note जवाब देते समय configured AI provider को context के रूप में भेजा जा सकता है।', 'success');
  } catch (error) { setStatus(error.message, 'error'); }
}
async function viewUserMemory() {
  try {
    const data = await api('/api/memory');
    const rows = data.memories || [];
    window.alert(rows.length ? rows.map(item => `${item.memory_key}: ${item.memory_value}`).join('\\n\\n') : 'अभी कोई memory note save नहीं है।');
  } catch (error) { setStatus(error.message, 'error'); }
}
async function deleteUserMemory() {
  const key = String(window.prompt('जिस memory key को delete करना है, वह लिखें:') || '').trim().toLowerCase();
  if (!key) return;
  try {
    await api(`/api/memory/${encodeURIComponent(key)}`, { method: 'DELETE', body: {} });
    setStatus('Memory note delete हो गया।', 'success');
  } catch (error) { setStatus(error.message, 'error'); }
}
$$('[data-memory-action]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.memoryAction === 'save') saveUserMemory();
  if (button.dataset.memoryAction === 'view') viewUserMemory();
  if (button.dataset.memoryAction === 'delete') deleteUserMemory();
}));
const SAFE_TEXT_EXTENSIONS = new Set(['txt','log','csv','json','html','css','js','py','md','xml','yaml','yml','conf','ini']);
$('#attachButton').addEventListener('click', () => $('#fileInput').click());
$('#fileInput').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!SAFE_TEXT_EXTENSIONS.has(extension)) { setStatus('Abhi sirf text, log, config aur source-code files supported hain.', 'error'); return; }
  if (file.size > 12 * 1024) { setStatus('File 12 KB se chhoti honi chahiye. Sensitive files upload na karein.', 'error'); return; }
  try {
    const content = await file.text();
    if (content.includes('\u0000')) { setStatus('Binary file supported nahi hai.', 'error'); return; }
    const input = $('#messageInput');
    const attachment = `

[Attached text file: ${file.name}]\n--- FILE CONTENT START ---\n${content}\n--- FILE CONTENT END ---`;
    if ((input.value + attachment).length > 20000) { setStatus('File content aur message milakar 20,000 characters se zyada hai.', 'error'); return; }
    input.value += attachment;
    input.focus();
    input.dispatchEvent(new Event('input'));
    setStatus(`${file.name} ka text message mein attach hua. Send dabane par AI analyze karega. API keys/passwords wali files attach na karein.`, 'success');
  } catch { setStatus('File read nahi ho payi.', 'error'); }
});

function detectSpeechLanguage(value) {
  // Prefer Hindi voice for Devanagari; use Indian English for Roman Hinglish/English.
  return /[\u0900-\u097F]/.test(value) ? 'hi-IN' : 'en-IN';
}
function chooseSpeechVoice(lang) {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices();
  const base = lang.toLowerCase().split('-')[0];
  const matching = voices.filter(voice => voice.lang.toLowerCase() === lang.toLowerCase() || voice.lang.toLowerCase().startsWith(`${base}-`));
  const feminine = matching.find(voice => /female|woman|samantha|ava|susan|zira|lekha|kalpana|aditi|priya|neerja/i.test(voice.name));
  return feminine || matching[0] || voices.find(voice => voice.lang.toLowerCase().startsWith('en-in')) || null;
}
function nativeSpeechPlugin() {
  return window.Capacitor?.isNativePlatform?.() ? window.Capacitor?.Plugins?.UJTextToSpeech : null;
}
function hasSpeechOutput() {
  return Boolean(nativeSpeechPlugin()?.speak || (('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window)));
}
async function speak(value) {
  if (!voiceOutput) return;
  stopVoiceOutput();
  const token = ++speechQueueToken;
  const text = String(value).slice(0, 12000);
  const nativeTts = nativeSpeechPlugin();
  document.querySelectorAll('.uj-avatar, #dashboardAvatar, #jarvisAvatarFallback').forEach(avatar => avatar.classList.add('speaking'));
  try {
    // Try configured server-side voice providers (HeyGen first for UJ, Kokoro fallback).
    // If all providers fail, fall through to the phone's own TTS.
    if (voiceServerReady) {
      try {
        const blob = await api('/api/voice/tts', {
          method: 'POST',
          body: { text: text.slice(0, 5000), profile: currentMode === 'jarvis' ? 'male' : 'female' },
          responseType: 'blob'
        });
        if (token !== speechQueueToken) return;
        voiceFallbackActive = false;
        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        activeVoiceAudio = audio;
        await new Promise((resolve, reject) => {
          audio.onended = resolve;
          audio.onerror = () => reject(new Error('Kokoro audio playback failed'));
          audio.play().catch(reject);
        });
        URL.revokeObjectURL(audioUrl);
        activeVoiceAudio = null;
        return;
      } catch (error) {
        if (token !== speechQueueToken) return;
        console.warn('[UJ AI] Server TTS unavailable; using device voice fallback.', error?.message || error);
        voiceFallbackActive = true;
        const dashboardVoice = $('#dashboardVoiceStatus');
        if (dashboardVoice) dashboardVoice.textContent = 'Phone fallback';
        setStatus('Custom UJ voice service unavailable; phone voice fallback is active.', 'muted');
      }
    }
    let nativeVoiceError = null;
    if (nativeTts?.speak) {
      const options = { text, lang: detectSpeechLanguage(text), profile: currentMode === 'jarvis' ? 'male' : 'female', rate: currentMode === 'jarvis' ? 0.92 : 0.96, pitch: currentMode === 'jarvis' ? 0.72 : 1.12 };
      for (let attempt = 0; attempt < 8; attempt++) {
        try {
          await nativeTts.speak(options);
          return;
        } catch (error) {
          nativeVoiceError = error;
          if (!/not ready|initializ/i.test(String(error?.message || error)) || attempt === 7) break;
          await new Promise(resolve => window.setTimeout(resolve, 300));
        }
      }
    }
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      throw nativeVoiceError || new Error('इस browser में voice output उपलब्ध नहीं है। Chrome या UJ AI Android app इस्तेमाल करें।');
    }
    await new Promise((resolve, reject) => {
      let settled = false;
      const finish = error => {
        if (settled) return;
        settled = true;
        if (pendingSpeechResolve === finish) pendingSpeechResolve = null;
        error ? reject(error) : resolve();
      };
      pendingSpeechResolve = finish;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = detectSpeechLanguage(text);
      utterance.rate = currentMode === 'jarvis' ? 0.92 : 0.96;
      utterance.pitch = currentMode === 'jarvis' ? 0.72 : 1.12;
      const voice = chooseSpeechVoice(utterance.lang);
      if (voice) utterance.voice = voice;
      utterance.onend = () => { if (token === speechQueueToken) finish(); };
      utterance.onerror = event => { if (token === speechQueueToken) finish(new Error(event.error || 'Browser voice output failed.')); };
      try { speechSynthesis.speak(utterance); } catch (error) { finish(error); }
    });
  } finally {
    if (token === speechQueueToken) {
      pendingSpeechResolve = null;
      activeVoiceAudio = null;
      document.querySelectorAll('.uj-avatar, #dashboardAvatar, #jarvisAvatarFallback').forEach(avatar => avatar.classList.remove('speaking'));
    }
  }
}
function stopVoiceOutput() {
  speechQueueToken++;
  if (activeVoiceAudio) {
    activeVoiceAudio.pause();
    activeVoiceAudio.currentTime = 0;
    activeVoiceAudio = null;
  }
  const finish = pendingSpeechResolve;
  pendingSpeechResolve = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const nativeTts = nativeSpeechPlugin();
  if (nativeTts?.stop) nativeTts.stop().catch(() => {});
  if (finish) finish();
  document.querySelectorAll('.uj-avatar, #dashboardAvatar, #jarvisAvatarFallback').forEach(avatar => avatar.classList.remove('speaking'));
}
function updateVoiceControls() {
  $('#voiceToggle').textContent = voiceOutput ? '🔊 जवाब बोलें: On' : '🔇 जवाब बोलें: Off';
  $('#voiceToggle').setAttribute('aria-pressed', String(voiceOutput));
  $('#voiceConversation').textContent = voiceConversationActive ? '🎧 बातचीत मोड: On' : '🎧 बातचीत मोड: Off';
  $('#voiceConversation').setAttribute('aria-pressed', String(voiceConversationActive));
  const wakeButton = $('#wakeButton');
  if (wakeButton) {
    wakeButton.textContent = voiceConversationActive ? '🎙 UJ Wake: On' : '🎙 UJ Wake';
    wakeButton.setAttribute('aria-pressed', String(voiceConversationActive));
  }
  $('#micButton').classList.toggle('voice-active', Boolean(activeRecognition) || voiceConversationActive);
  const dashboardVoice = $('#dashboardVoiceStatus');
  if (dashboardVoice) dashboardVoice.textContent = voiceConversationActive ? 'Listening' : (!voiceOutput ? 'Muted' : (voiceFallbackActive ? 'Phone fallback' : 'Enabled'));
}
function stopListening() {
  voiceConversationActive = false;
  if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
  stopVoiceOutput();
  if (activeRecognition) {
    const current = activeRecognition;
    activeRecognition = null;
    try { current.stop(); } catch {}
  }
  updateVoiceControls();
  setStatus('Voice बातचीत बंद है।');
}
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
function getNativeSpeechRecognition() {
  // Resolve lazily because the Capacitor bridge may initialize after this script begins.
  try { return window.Capacitor?.Plugins?.SpeechRecognition || window.Capacitor?.registerPlugin?.('SpeechRecognition') || null; }
  catch { return null; }
}

async function startNativeListening({ autoSend = false } = {}) {
  const plugin = getNativeSpeechRecognition();
  if (!plugin) return false;
  let handle = null;
  try {
    let permission = await plugin.checkPermissions();
    if (permission.speechRecognition !== 'granted') permission = await plugin.requestPermissions();
    if (permission.speechRecognition !== 'granted') {
      throw new Error('Android ने UJ AI को speech recognition की अनुमति नहीं दी। App permissions में Microphone को Allow रखें।');
    }
    const availability = await plugin.available();
    if (!availability.available) {
      throw new Error('इस फोन में system speech recognition service उपलब्ध नहीं है। फोन की speech service और internet connection जाँचें।');
    }

    handle = { stop: () => plugin.stop().catch(() => {}) };
    activeRecognition = handle;
    updateVoiceControls();
    setStatus('🎙 फोन की voice service शुरू हो रही है…');
    const result = await plugin.start({
      language: 'hi-IN',
      maxResults: 1,
      prompt: 'UJ AI से बात करें',
      popup: false,
      partialResults: false
    });
    const transcript = String(result.matches?.[0] || '').trim();
    if (activeRecognition === handle) activeRecognition = null;
    updateVoiceControls();

    if (transcript && autoSend && voiceConversationActive) {
      setStatus('आपका सवाल भेज रहा हूँ…');
      await sendMessage(transcript, { fromVoice: true });
    } else if (transcript) {
      const input = $('#messageInput');
      input.value = `${input.value}${input.value ? ' ' : ''}${transcript}`;
      input.focus();
      setStatus('Voice text तैयार है। Send दबाएँ।', 'success');
    } else if (!voiceConversationActive) {
      setStatus('आवाज़ समझ नहीं आई। Mic दबाकर फिर कोशिश करें।', 'error');
    }

    if (voiceConversationActive && autoSend && !document.hidden) {
      if (voiceRestartTimer) clearTimeout(voiceRestartTimer);
      voiceRestartTimer = window.setTimeout(() => {
        voiceRestartTimer = null;
        if (voiceConversationActive && !activeRecognition && !document.hidden) startListening({ autoSend: true });
      }, transcript ? 700 : 1200);
    }
    return true;
  } catch (error) {
    if (handle && activeRecognition === handle) activeRecognition = null;
    updateVoiceControls();
    setStatus(error.message || 'फोन की speech recognition शुरू नहीं हो पाई।', 'error');
    if (voiceConversationActive) voiceConversationActive = false;
    // The native plugin already handled this tap. Do not fall through to the
    // browser API, which overwrote the useful Android permission/service error.
    return true;
  }
}

async function startListening({ autoSend = false } = {}) {
  const nativeSpeechRecognition = getNativeSpeechRecognition();
  if (nativeSpeechRecognition && window.Capacitor?.isNativePlatform?.()) {
    const handled = await startNativeListening({ autoSend });
    if (handled) return;
  }
  if (!SpeechRecognition) {
    setStatus('इस WebView में speech recognition उपलब्ध नहीं है। Android APK में native voice service भी उपलब्ध नहीं हुई; keyboard से लिखें।', 'error');
    if (voiceConversationActive) stopListening();
    return;
  }
  if (!window.isSecureContext && location.hostname !== 'localhost') {
    setStatus('Microphone के लिए secure HTTPS website जरूरी है।', 'error');
    if (voiceConversationActive) stopListening();
    return;
  }
  if (activeRecognition) return;
  const recognition = new SpeechRecognition();
  activeRecognition = recognition;
  recognition.lang = 'hi-IN';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  let finalTranscript = '';
  recognition.onstart = () => { setStatus('🎙 सुन रहा हूँ… अब बोलें।'); updateVoiceControls(); };
  recognition.onresult = event => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) finalTranscript += transcript;
      else interim += transcript;
    }
    setStatus(interim ? `सुन रहा हूँ: ${interim}` : 'आवाज़ समझ रहा हूँ…');
  };
  recognition.onerror = event => {
    const messages = {
      'not-allowed': 'Speech recognition service ने request reject की। App की Microphone permission ON होने पर भी WebView या phone speech service इसे रोक सकती है।',
      'service-not-allowed': 'फोन की speech recognition service ने request reject की।',
      'no-speech': 'आवाज़ सुनाई नहीं दी। फिर से कोशिश करें।',
      'audio-capture': 'फोन का microphone audio capture नहीं कर पाया।',
      'network': 'Speech recognition network उपलब्ध नहीं है। Internet जाँचें।',
      'aborted': 'Voice listening रोकी गई।'
    };
    setStatus(messages[event.error] || `Voice recognition error: ${event.error || 'unknown'}`, 'error');
    if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) voiceConversationActive = false;
  };
  recognition.onend = async () => {
    if (activeRecognition === recognition) activeRecognition = null;
    updateVoiceControls();
    const transcript = finalTranscript.trim();
    if (transcript && autoSend && voiceConversationActive) {
      setStatus('आपका सवाल भेज रहा हूँ…');
      await sendMessage(transcript, { fromVoice: true });
    } else if (transcript && !autoSend) {
      const input = $('#messageInput');
      input.value = `${input.value}${input.value ? ' ' : ''}${transcript}`;
      input.focus();
      setStatus('Voice text तैयार है। Send दबाएँ।', 'success');
    }
    if (voiceConversationActive && autoSend && !document.hidden) {
      if (transcript) voiceRetryDelay = 500;
      else voiceRetryDelay = Math.min(Math.max(voiceRetryDelay * 1.7, 900), 5000);
      if (voiceRestartTimer) clearTimeout(voiceRestartTimer);
      voiceRestartTimer = window.setTimeout(() => {
        voiceRestartTimer = null;
        if (voiceConversationActive && !activeRecognition && !document.hidden) startListening({ autoSend: true });
      }, voiceRetryDelay);
    }
  };
  try { recognition.start(); }
  catch { activeRecognition = null; updateVoiceControls(); setStatus('Mic अभी start नहीं हो पाया। दोबारा दबाएँ।', 'error'); }
}
$('#voiceToggle').addEventListener('click', () => {
  voiceOutput = !voiceOutput;
  if (!voiceOutput) stopVoiceOutput();
  updateVoiceControls();
  setStatus(voiceOutput ? 'AI के जवाब आवाज़ में सुनाए जाएँगे।' : 'Voice replies बंद हैं।');
});
$('#stopSpeaking').addEventListener('click', () => {
  stopListening();
  setStatus('Voice बातचीत और बोलना रोक दिया गया।');
});
$('#voiceConversation').addEventListener('click', () => {
  if (voiceConversationActive) { stopListening(); return; }
  if (!SpeechRecognition && !(getNativeSpeechRecognition() && window.Capacitor?.isNativePlatform?.())) { setStatus('इस device में voice conversation supported नहीं है। Keyboard से लिख सकते हैं।', 'error'); return; }
  if (!hasSpeechOutput()) { setStatus('इस device में voice output उपलब्ध नहीं है। Chrome या UJ AI Android app इस्तेमाल करें।', 'error'); return; }
  if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
  voiceOutput = true;
  voiceRetryDelay = 500;
  voiceConversationActive = true;
  updateVoiceControls();
  setStatus('🎧 बातचीत चालू है। बोलें; आपका सवाल भेजकर जवाब आवाज़ में सुनाऊँगा। रोकने के लिए ⏹ दबाएँ।');
  startListening({ autoSend: true });
});
$('#wakeButton').addEventListener('click', () => {
  if (voiceConversationActive) { stopListening(); return; }
  if (!SpeechRecognition && !(getNativeSpeechRecognition() && window.Capacitor?.isNativePlatform?.())) {
    setStatus('इस device में voice recognition उपलब्ध नहीं है। Keyboard से लिख सकते हैं।', 'error');
    return;
  }
  if (!hasSpeechOutput()) {
    setStatus('इस device में voice output उपलब्ध नहीं है।', 'error');
    return;
  }
  if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
  voiceOutput = true;
  voiceRetryDelay = 500;
  voiceConversationActive = true;
  updateVoiceControls();
  setStatus('🎙 UJ Wake चालू है। ऐप खुला रखें और बोलें; रोकने के लिए फिर दबाएँ।');
  startListening({ autoSend: true });
});
$('#micButton').addEventListener('click', () => {
  if (activeRecognition) {
    try { activeRecognition.stop(); } catch {}
    return;
  }
  startListening({ autoSend: false });
});
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
window.addEventListener('pagehide', () => {
  voiceConversationActive = false;
  if (voiceRestartTimer) clearTimeout(voiceRestartTimer);
  if (activeRecognition) { try { activeRecognition.stop(); } catch {} }
  stopVoiceOutput();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && voiceConversationActive) stopListening();
});
updateVoiceControls();

$('#openSidebar').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#sidebarScrim').hidden = false; });
$('#closeSidebar').addEventListener('click', () => { $('#sidebar').classList.remove('open'); $('#sidebarScrim').hidden = true; });
$('#sidebarScrim').addEventListener('click', () => { $('#sidebar').classList.remove('open'); $('#sidebarScrim').hidden = true; });

function base64urlToBuffer(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
function bufferToBase64url(value) {
  const bytes = new Uint8Array(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function decodeRequestOptions(options) {
  return { ...options, challenge: base64urlToBuffer(options.challenge), allowCredentials: (options.allowCredentials || []).map(item => ({ ...item, id: base64urlToBuffer(item.id) })) };
}
function decodeCreationOptions(options) {
  return { ...options, challenge: base64urlToBuffer(options.challenge), user: { ...options.user, id: base64urlToBuffer(options.user.id) }, excludeCredentials: (options.excludeCredentials || []).map(item => ({ ...item, id: base64urlToBuffer(item.id) })) };
}
function serializeAssertion(credential) {
  return {
    id: credential.id, rawId: bufferToBase64url(credential.rawId), type: credential.type,
    response: {
      authenticatorData: bufferToBase64url(credential.response.authenticatorData),
      clientDataJSON: bufferToBase64url(credential.response.clientDataJSON),
      signature: bufferToBase64url(credential.response.signature),
      userHandle: credential.response.userHandle ? bufferToBase64url(credential.response.userHandle) : null
    },
    clientExtensionResults: credential.getClientExtensionResults()
  };
}
function serializeAttestation(credential) {
  return {
    id: credential.id, rawId: bufferToBase64url(credential.rawId), type: credential.type,
    response: {
      attestationObject: bufferToBase64url(credential.response.attestationObject),
      clientDataJSON: bufferToBase64url(credential.response.clientDataJSON),
      transports: credential.response.getTransports ? credential.response.getTransports() : []
    },
    clientExtensionResults: credential.getClientExtensionResults()
  };
}


const UJ_THEME_KEY = 'ujai-theme-v1';
const UJ_BACKGROUND_KEY = 'ujai-background-v1';
const UJ_THEME_PRESETS = {
  jarvis: { name: 'Jarvis', background: 'radial-gradient(ellipse at 50% 18%,rgba(0,205,255,.30),transparent 42%),linear-gradient(145deg,#07182b,#102f49 55%,#07101e)', accent: '#32d7ff', panel: 'rgba(10,35,55,.88)' },
  galaxy: { name: 'Galaxy', background: 'radial-gradient(ellipse at 75% 20%,rgba(145,85,255,.38),transparent 40%),radial-gradient(ellipse at 15% 80%,rgba(30,100,220,.32),transparent 45%),linear-gradient(145deg,#09091d,#171238 55%,#080d22)', accent: '#a98bff', panel: 'rgba(24,20,55,.88)' },
  neon: { name: 'Neon Blue', background: 'radial-gradient(ellipse at 80% 15%,rgba(0,190,255,.30),transparent 42%),linear-gradient(145deg,#061323,#092d4a 58%,#07101e)', accent: '#43cfff', panel: 'rgba(8,35,58,.88)' },
  nature: { name: 'Nature', background: 'radial-gradient(ellipse at 20% 10%,rgba(80,180,120,.28),transparent 42%),linear-gradient(145deg,#0b201c,#173c32 58%,#0a1718)', accent: '#72d6a0', panel: 'rgba(14,43,35,.88)' },
  amoled: { name: 'AMOLED', background: 'linear-gradient(145deg,#050505,#101018 60%,#050505)', accent: '#b6a7ff', panel: 'rgba(15,15,20,.92)' }
};
function applyThemePreset(key, save = true) {
  const theme = UJ_THEME_PRESETS[key];
  if (!theme) return;
  const shell = $('#appShell');
  shell.style.backgroundImage = theme.background;
  shell.style.setProperty('--purple', theme.accent);
  shell.style.setProperty('--panel', theme.panel);
  shell.style.setProperty('--panel-2', theme.panel);
  if (save) {
    try { localStorage.setItem(UJ_THEME_KEY, key); } catch {}
    try { localStorage.removeItem(UJ_BACKGROUND_KEY); } catch {}
  }
  const status = $('#themeStatus');
  if (status) status.textContent = theme.name + ' theme लागू हो गई।';
}
function applyUserBackground(dataUrl, save = true) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) throw new Error('Valid image नहीं मिली।');
  $('#appShell').style.backgroundImage = 'linear-gradient(rgba(5,10,24,.70),rgba(5,10,24,.82)),url("' + dataUrl + '")';
  if (save) {
    try {
      localStorage.setItem(UJ_BACKGROUND_KEY, dataUrl);
      localStorage.removeItem(UJ_THEME_KEY);
    } catch {
      const status = $('#themeStatus');
      if (status) status.textContent = 'Background लागू है, लेकिन फोन की storage सीमा के कारण इसे save नहीं कर पाए।';
    }
  }
  const status = $('#themeStatus');
  if (status) status.textContent = 'आपका background लागू हो गया है।';
}
function restoreSavedTheme() {
  try {
    const background = localStorage.getItem(UJ_BACKGROUND_KEY);
    if (background) { applyUserBackground(background, false); return; }
  } catch {}
  if (window.UJ_AI_BACKGROUND) {
    const shell = $('#appShell');
    shell.style.backgroundImage = 'linear-gradient(rgba(5,10,24,.38),rgba(5,10,24,.58)),url("' + window.UJ_AI_BACKGROUND + '")';
    shell.style.backgroundSize = 'cover';
    shell.style.backgroundPosition = 'center';
    shell.style.backgroundAttachment = 'fixed';
    return;
  }
  try {
    const preset = localStorage.getItem(UJ_THEME_KEY);
    if (preset && UJ_THEME_PRESETS[preset]) applyThemePreset(preset, false);
  } catch {}
}
$$('[data-theme-preset]').forEach(button => button.addEventListener('click', () => applyThemePreset(button.dataset.themePreset)));
$('#generateTheme')?.addEventListener('click', () => {
  const prompt = ($('#themePrompt').value || '').trim().toLowerCase();
  if (!prompt) { $('#themeStatus').textContent = 'पहले Theme का नाम या आइडिया लिखें।'; return; }
  const aliases = [
    ['jarvis', ['jarvis','iron man','आयरन मैन','blue ai','नीला']],
    ['galaxy', ['galaxy','space','universe','अंतरिक्ष','आकाशगंगा','तारे']],
    ['neon', ['neon','blue','cyber','futuristic','नीऑन','ब्लू']],
    ['nature', ['nature','forest','green','जंगल','प्रकृति','हरा']],
    ['amoled', ['amoled','black','dark','काला','ब्लैक']]
  ];
  const match = aliases.find(([, words]) => words.some(word => prompt.includes(word)));
  const key = match ? match[0] : 'jarvis';
  applyThemePreset(key, true);
  $('#themeStatus').textContent = match ? UJ_THEME_PRESETS[key].name + ' look लागू हुआ। AI image के लिए नीचे वाला image button इस्तेमाल करें।' : '“' + $('#themePrompt').value.trim() + '” के लिए Jarvis Blue visual theme लागू की।';
});
$('#themeImage')?.addEventListener('change', async event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) {
    $('#themeStatus').textContent = 'PNG, JPG या WebP image चुनें (अधिकतम 8 MB)।';
    event.target.value = '';
    return;
  }
  $('#themeStatus').textContent = 'Background तैयार हो रहा है…';
  try {
    const source = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Image पढ़ी नहीं जा सकी।'));
      reader.readAsDataURL(file);
    });
    const image = await new Promise((resolve, reject) => {
      const item = new Image();
      item.onload = () => resolve(item);
      item.onerror = () => reject(new Error('Image खुल नहीं पाई।'));
      item.src = source;
    });
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    applyUserBackground(canvas.toDataURL('image/webp', .78));
  } catch (error) {
    $('#themeStatus').textContent = error.message || 'Background लागू नहीं हो पाया।';
  } finally { event.target.value = ''; }
});
$('#generateThemeImage')?.addEventListener('click', async () => {
  const prompt = ($('#themePrompt').value || '').trim();
  if (!prompt) { $('#themeStatus').textContent = 'पहले Theme का नाम या आइडिया लिखें।'; return; }
  const button = $('#generateThemeImage');
  button.disabled = true;
  $('#themeStatus').textContent = 'AI background बनाया जा रहा है…';
  try {
    const result = await api('/api/theme/generate-image', { method: 'POST', body: { prompt } });
    if (!result.image) throw new Error('Image service से image नहीं मिली।');
    applyUserBackground(result.image);
    $('#themeStatus').textContent = 'AI-generated background लागू हो गया है।';
  } catch (error) {
    $('#themeStatus').textContent = error.message || 'AI background अभी generate नहीं हो पाया। अपना image upload कर सकते हैं।';
  } finally { button.disabled = false; }
});
$('#resetTheme')?.addEventListener('click', () => {
  try { localStorage.removeItem(UJ_THEME_KEY); localStorage.removeItem(UJ_BACKGROUND_KEY); } catch {}
  $('#appShell').style.removeProperty('background-image');
  $('#appShell').style.removeProperty('--purple');
  $('#appShell').style.removeProperty('--panel');
  $('#appShell').style.removeProperty('--panel-2');
  $('#themeStatus').textContent = 'Default theme वापस आ गई।';
});
restoreSavedTheme();

async function bootstrap() {
  const googleAuthResult = new URLSearchParams(location.search).get('google_auth');
  if (googleAuthResult) history.replaceState(null, '', location.pathname);
  if (location.pathname === '/reset-password') {
    showAuth();
    $('#authForm').hidden = true;
    $('#forgotForm').hidden = true;
    $('#resetForm').hidden = false;
    $('.auth-tabs').hidden = true;
    $('.or-divider').hidden = true;
    $('#googleLogin').hidden = true;
    $('#passkeyLogin').hidden = true;
    $('#authTitle').textContent = 'Naya password set करें';
    const resetToken = new URLSearchParams(location.search).get('token');
    setAuthStatus(resetToken ? '' : 'Reset link sahi nahi hai ya expire ho gaya.');
    return;
  }
  try {
    const data = await api('/api/auth/session');
    if (!data.authenticated) {
      const health = await api('/api/health');
      $('#googleLogin').hidden = !health.googleSignInAvailable;
      $('#passkeyLogin').hidden = !health.passkeysAvailable || !window.PublicKeyCredential;
      showAuth();
      if (googleAuthResult === 'failed') setAuthStatus('Google sign-in complete nahi hua. Dobara try karein ya password se sign in karein.');
      return;
    }
    csrfToken = data.csrfToken;
    await enterApp(data.user);
  } catch {
    showAuth();
    setAuthStatus('Server se connection nahi ho paya. Hosted app URL aur backend check karein.');
  }
}
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('#installApp').hidden = false;
});
$('#installApp').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('#installApp').hidden = true;
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && csrfToken && currentChatId) loadMessages().catch(() => {});
});
bootstrap();
