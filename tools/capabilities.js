const MAX_INPUT = 12000;

export const TOOL_CAPABILITIES = Object.freeze([
  { id: 'text.stats', name: 'Text Analyzer', description: 'Counts characters, words, lines and paragraphs.', input: 'text', free: true },
  { id: 'text.uppercase', name: 'UPPERCASE', description: 'Converts text to uppercase.', input: 'text', free: true },
  { id: 'text.lowercase', name: 'lowercase', description: 'Converts text to lowercase.', input: 'text', free: true },
  { id: 'json.format', name: 'JSON Formatter', description: 'Validates and pretty-prints JSON.', input: 'json', free: true }
]);

export function runLocalTool(id, value) {
  if (typeof value !== 'string' || value.length > MAX_INPUT) {
    throw Object.assign(new Error('Input 12,000 characters ya usse kam hona chahiye.'), { status: 400 });
  }
  switch (id) {
    case 'text.stats': {
      const words = value.trim() ? value.trim().split(/\\s+/u).length : 0;
      const lines = value.length ? value.split(/\\r\\n|\\r|\\n/u).length : 0;
      const paragraphs = value.trim() ? value.trim().split(/\\n\\s*\\n/u).length : 0;
      return { result: { characters: [...value].length, words, lines, paragraphs } };
    }
    case 'text.uppercase':
      return { result: value.toLocaleUpperCase() };
    case 'text.lowercase':
      return { result: value.toLocaleLowerCase() };
    case 'json.format':
      try { return { result: JSON.stringify(JSON.parse(value), null, 2) }; }
      catch { throw Object.assign(new Error('Valid JSON paste karein.'), { status: 400 }); }
    default:
      throw Object.assign(new Error('Yeh local tool available nahi hai.'), { status: 404 });
  }
}
