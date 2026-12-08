const PROVIDER_ORDER_BY_TASK = Object.freeze({
  coding: ['openai', 'deepseek', 'anthropic', 'meta', 'groq', 'mistral', 'xai', 'gemini'],
  research: ['gemini', 'anthropic', 'openai', 'deepseek', 'xai', 'meta', 'mistral', 'groq'],
  reasoning: ['anthropic', 'openai', 'gemini', 'deepseek', 'xai', 'meta', 'mistral', 'groq'],
  general: ['gemini', 'openai', 'anthropic', 'meta', 'deepseek', 'groq', 'mistral', 'xai']
});
const SUPPORTED_PROVIDERS = new Set(Object.values(PROVIDER_ORDER_BY_TASK).flat());

export function getProviderAvailability(env = {}) {
  return {
    gemini: Boolean(env.GEMINI_API_KEY),
    openai: Boolean(env.OPENAI_API_KEY),
    anthropic: Boolean(env.ANTHROPIC_API_KEY && env.ANTHROPIC_MODEL),
    deepseek: Boolean(env.DEEPSEEK_API_KEY),
    meta: Boolean(env.META_API_KEY && env.META_BASE_URL && env.META_MODEL),
    groq: Boolean(env.GROQ_API_KEY && env.GROQ_MODEL),
    mistral: Boolean(env.MISTRAL_API_KEY && env.MISTRAL_MODEL),
    xai: Boolean(env.XAI_API_KEY && env.XAI_MODEL)
  };
}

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
  const configured = String(configuredOrder || '').split(',').map(name => name.trim().toLowerCase()).filter(Boolean);
  const unique = [...new Set([...PROVIDER_ORDER_BY_TASK[task], ...configured])];
  return unique.filter(name => SUPPORTED_PROVIDERS.has(name) && available[name] === true);
}
