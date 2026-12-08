(() => {
  const nativeOrigins = new Set(['https://localhost', 'capacitor://localhost']);
  const configured = document.querySelector('meta[name="uj-api-base"]')?.content?.trim();
  const base = configured || (nativeOrigins.has(location.origin) ? 'https://uj-ai-1.onrender.com' : location.origin);
  window.UJ_API_BASE_URL = String(base).replace(/\\/+$/, '');
})();
