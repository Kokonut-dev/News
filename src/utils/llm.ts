export type LlmProviderId =
  | 'chrome-builtin'
  | 'webllm'
  | 'gemini-free'
  | 'groq-free'
  | 'openrouter-free'
  | 'ollama';

export interface LlmProviderInfo {
  id: LlmProviderId;
  label: string;
  tagline: string;
  requiresKey: boolean;
  keyLabel?: string;
  keyPlaceholder?: string;
  keySignupUrl?: string;
  defaultModel: string;
  note: string;
}

export const FREE_LLM_PROVIDERS: LlmProviderInfo[] = [
  {
    id: 'chrome-builtin',
    label: 'Chrome built-in AI (Gemini Nano)',
    tagline: 'On-device, private, no key',
    requiresKey: false,
    defaultModel: 'gemini-nano',
    note: 'Requires Chrome 138+ with the on-device model available. Everything stays on this device.',
  },
  {
    id: 'webllm',
    label: 'WebLLM — Llama 3.2 3B (in-browser)',
    tagline: '100% free, fully offline after download',
    requiresKey: false,
    defaultModel: 'Llama-3.2-3B-Instruct-q4f16_1-MLC',
    note: 'Runs a ~1.9 GB Llama 3.2 3B model in your browser via WebGPU. One-time download; nothing leaves your device.',
  },
  {
    id: 'gemini-free',
    label: 'Google Gemini (free tier)',
    tagline: 'Fastest quality route',
    requiresKey: true,
    keyLabel: 'Google AI Studio API key',
    keyPlaceholder: 'AIza…',
    keySignupUrl: 'https://aistudio.google.com/apikey',
    defaultModel: 'gemini-2.0-flash',
    note: 'Free-tier key with rate limits. Key is stored only in your browser (localStorage), never on our servers.',
  },
  {
    id: 'groq-free',
    label: 'Groq (free tier)',
    tagline: 'Very fast Llama 3.3 70B',
    requiresKey: true,
    keyLabel: 'Groq API key',
    keyPlaceholder: 'gsk_…',
    keySignupUrl: 'https://console.groq.com/keys',
    defaultModel: 'llama-3.3-70b-versatile',
    note: 'Free-tier key with rate limits. Key is stored only in your browser (localStorage), never on our servers.',
  },
  {
    id: 'openrouter-free',
    label: 'OpenRouter `:free` models',
    tagline: 'Aggregated free hosted models',
    requiresKey: true,
    keyLabel: 'OpenRouter API key',
    keyPlaceholder: 'sk-or-…',
    keySignupUrl: 'https://openrouter.ai/keys',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    note: 'Free models with rate limits. Key is stored only in your browser (localStorage), never on our servers.',
  },
  {
    id: 'ollama',
    label: 'Ollama (local)',
    tagline: 'Self-hosted, private',
    requiresKey: false,
    defaultModel: 'llama3.2',
    note: 'Requires `ollama serve` on this machine (localhost:11434) with the model pulled. Best for the self-hosted edition, not GitHub Pages.',
  },
];

const KEYS_STORAGE_KEY = 'parallax_llm_keys_v1';

export function loadStoredKeys(): Partial<Record<LlmProviderId, string>> {
  try {
    return JSON.parse(localStorage.getItem(KEYS_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function storeKey(provider: LlmProviderId, key: string): void {
  try {
    const keys = loadStoredKeys();
    if (key.trim()) {
      keys[provider] = key.trim();
    } else {
      delete keys[provider];
    }
    localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // storage unavailable; key simply won't persist
  }
}

export interface GenerateOptions {
  system: string;
  user: string;
  provider: LlmProviderId;
  model?: string;
  apiKey?: string;
  onProgress?: (message: string) => void;
}

export interface GenerateResult {
  text: string;
  provider: LlmProviderId;
  model: string;
}

async function generateWithChromeBuiltin(opts: GenerateOptions): Promise<GenerateResult> {
  const lm = (window as unknown as { LanguageModel?: { availability?: () => Promise<string>; create?: (init: unknown) => Promise<{ prompt: (t: string) => Promise<string>; destroy?: () => void }> } }).LanguageModel;
  if (!lm || !lm.create) {
    throw new Error(
      'Chrome built-in AI is not available in this browser. Use Chrome 138+ with on-device Gemini Nano enabled, or pick another provider.'
    );
  }
  opts.onProgress?.('Checking on-device model availability…');
  let availability = 'unavailable';
  try {
    availability = (await lm.availability?.()) ?? 'available';
  } catch {
    availability = 'available';
  }
  if (availability === 'unavailable') {
    throw new Error('On-device Gemini Nano is unavailable on this device. Pick another provider.');
  }
  opts.onProgress?.('Generating with on-device Gemini Nano…');
  const session = await lm.create({
    initialPrompts: [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user },
    ],
  });
  try {
    const text = await session.prompt('Write the article now.');
    return { text: String(text).trim(), provider: 'chrome-builtin', model: opts.model || 'gemini-nano' };
  } finally {
    session.destroy?.();
  }
}

async function generateWithWebLLM(opts: GenerateOptions): Promise<GenerateResult> {
  const model = opts.model || 'Llama-3.2-3B-Instruct-q4f16_1-MLC';
  opts.onProgress?.('Loading Llama 3.2 3B into the browser (one-time download)…');
  const { CreateMLCEngine } = await import('@mlc-ai/web-llm');
  const engine = await CreateMLCEngine(model, {
    initProgressCallback: (report: { text: string }) => {
      opts.onProgress?.(report.text);
    },
  });
  opts.onProgress?.('Writing the article locally…');
  const completion = await engine.chat.completions.create({
    messages: [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user },
    ],
    temperature: 0.35,
    max_tokens: 1400,
  });
  const text = completion.choices?.[0]?.message?.content ?? '';
  return { text: String(text).trim(), provider: 'webllm', model };
}

async function generateWithGemini(opts: GenerateOptions): Promise<GenerateResult> {
  const model = opts.model || 'gemini-2.0-flash';
  const key = (opts.apiKey || '').trim();
  if (!key) throw new Error('A Google AI Studio key is required (free at aistudio.google.com/apikey).');
  opts.onProgress?.('Calling Gemini free tier…');
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: 'user', parts: [{ text: opts.user }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 1600 },
      }),
    }
  );
  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Gemini error ${resp.status}: ${body.slice(0, 300)}`);
  }
  const data = await resp.json();
  const text = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text || '')
    .join('')
    .trim();
  if (!text) throw new Error('Gemini returned no text (possible safety block or empty candidate).');
  return { text, provider: 'gemini-free', model };
}

async function openAiCompatible(
  url: string,
  opts: GenerateOptions,
  provider: LlmProviderId,
  extraHeaders: Record<string, string> = {}
): Promise<GenerateResult> {
  const model = opts.model || '';
  const key = (opts.apiKey || '').trim();
  if (!key && !url.includes('localhost')) {
    throw new Error('An API key is required for this provider.');
  }
  opts.onProgress?.('Calling provider…');
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: key ? `Bearer ${key}` : '',
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: opts.system },
        { role: 'user', content: opts.user },
      ],
      temperature: 0.35,
      max_tokens: 1600,
      stream: false,
    }),
  });
  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Provider error ${resp.status}: ${body.slice(0, 300)}`);
  }
  const data = await resp.json();
  const text = data?.choices?.[0]?.message?.content?.trim?.() ?? '';
  if (!text) throw new Error('Provider returned no text.');
  return { text, provider, model };
}

async function generateWithOllama(opts: GenerateOptions): Promise<GenerateResult> {
  const model = opts.model || 'llama3.2';
  opts.onProgress?.('Calling local Ollama (localhost:11434)…');
  const resp = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: opts.system },
        { role: 'user', content: opts.user },
      ],
      stream: false,
      options: { temperature: 0.35 },
    }),
  });
  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Ollama error ${resp.status}: ${body.slice(0, 300)}. Is \`ollama serve\` running with \`${model}\` pulled?`);
  }
  const data = await resp.json();
  const text = data?.message?.content?.trim?.() ?? '';
  if (!text) throw new Error('Ollama returned no text.');
  return { text, provider: 'ollama', model };
}

export async function generateFreeLlmArticle(opts: GenerateOptions): Promise<GenerateResult> {
  switch (opts.provider) {
    case 'chrome-builtin':
      return generateWithChromeBuiltin(opts);
    case 'webllm':
      return generateWithWebLLM(opts);
    case 'gemini-free':
      return generateWithGemini(opts);
    case 'groq-free':
      return openAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        { ...opts, model: opts.model || 'llama-3.3-70b-versatile' },
        'groq-free'
      );
    case 'openrouter-free':
      return openAiCompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        { ...opts, model: opts.model || 'meta-llama/llama-3.3-70b-instruct:free' },
        'openrouter-free',
        { 'X-Title': 'PARALLAX Wire' }
      );
    case 'ollama':
      return generateWithOllama(opts);
  }
}
