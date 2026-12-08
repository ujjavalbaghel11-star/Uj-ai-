const PROVIDER_ORDER_BY_TASK = Object.freeze({
  coding: ['openai', 'gemini', 'meta'],
  research: ['gemini', 'openai', 'meta'],
  reasoning: ['openai', 'gemini', 'meta'],
  general: ['gemini', 'openai', 'meta']
});

export function chooseProviderOrder({ message = '', mode = 'personal', available = {}, configuredOrder = '' } = {}) {
  const text = String(message).toLowerCase();
  let task = 'general';
  if (mode === 'coding' || /\b(code|coding|debug|javascript|typescript|python|program|api|sql|github|bug|error)\b/.test(text)) {
    task = 'coding';
  } else if (/\b(research|compare|sources|references|latest|study|evidence|summari[sz]e)\b/.test(text)) {
    task = 'research';
  } else if (/\b(reason|logic|prove|analy[sz]e|architecture|strategy|complex|step by step)\b/.test(text)) {
    task = 'reasoning';
  }
  const preferred = PROVIDER_ORDER_BY_TASK[task];
  const configured = String(configuredOrder || '').split(',').map(name => name.trim().toLowerCase()).filter(Boolean);
  const unique = [...new Set([...preferred, ...configured])];
  const supported = new Set(PROVIDER_ORDER_BY_TASK.general);
  const ready = unique.filter(name => supported.has(name) && available[name] === true);
  return ready;
}
