export type LlmAvailability =
  | 'unknown'
  | 'unsupported'
  | 'unavailable'
  | 'downloadable'
  | 'downloading'
  | 'available';

const VALID_STATUSES: LlmAvailability[] = [
  'unsupported',
  'unavailable',
  'downloadable',
  'downloading',
  'available',
];

const STORAGE_KEY = '_llmAvailability';
const REQUEST_EVENT = 'tsf-llm-request';
const RESPONSE_EVENT = 'tsf-llm-response';
const REQUEST_TIMEOUT_MS = 5000;

let nextId = 0;

interface BridgeResponse {
  id: number;
  result?: unknown;
  error?: string;
}

function callBridge(
  type: 'availability' | 'prompt',
  payload: Record<string, unknown> = {},
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<BridgeResponse> {
  return new Promise((resolve) => {
    const id = ++nextId;
    const timeoutId = window.setTimeout(() => {
      window.removeEventListener(RESPONSE_EVENT, handler);
      resolve({ id, error: 'timeout' });
    }, timeoutMs);

    const handler = (event: Event): void => {
      const detail = (event as CustomEvent<BridgeResponse>).detail;
      if (detail.id !== id) return;
      window.clearTimeout(timeoutId);
      window.removeEventListener(RESPONSE_EVENT, handler);
      resolve(detail);
    };

    window.addEventListener(RESPONSE_EVENT, handler);
    window.dispatchEvent(
      new CustomEvent(REQUEST_EVENT, { detail: { id, type, ...payload } }),
    );
  });
}

function normalize(value: unknown): LlmAvailability {
  if (typeof value !== 'string') return 'unsupported';
  return VALID_STATUSES.includes(value as LlmAvailability)
    ? (value as LlmAvailability)
    : 'unsupported';
}

export async function checkLlmAvailability(): Promise<LlmAvailability> {
  const { result, error } = await callBridge('availability');
  if (error) return 'unsupported';
  return normalize(result);
}

export async function persistLlmAvailability(
  status: LlmAvailability,
): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEY]: status });
}

export async function loadCachedLlmAvailability(): Promise<LlmAvailability> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  return normalize(stored[STORAGE_KEY]);
}

export function watchLlmAvailability(
  onChange: (status: LlmAvailability) => void,
): () => void {
  const listener = (
    changes: Record<string, { newValue?: unknown }>,
    areaName: string,
  ): void => {
    if (areaName !== 'local') return;
    if (!(STORAGE_KEY in changes)) return;
    onChange(normalize(changes[STORAGE_KEY]?.newValue));
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

const PROMPT_VERSION = 'v1';
const PROMPT_TIMEOUT_MS = 12000;

function buildPrompt(text: string): string {
  return `Rate this Twitter reply on a scale of 1 to 10, where 1 = clearly authentic human reply and 10 = clearly AI-generated or engagement-farming spam. Respond with ONLY the digit, no other words.

Reply: "${text}"`;
}

function parseScore(response: string): number | null {
  const match = response.match(/\b(10|[1-9])\b/);
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n) || n < 1 || n > 10) return null;
  return n / 10;
}

async function hashText(text: string): Promise<string> {
  const buf = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function cacheKey(hash: string): string {
  return `_llmCache.${PROMPT_VERSION}.${hash}`;
}

export type LlmMode = 'local' | 'byok';

async function callViaBackground(prompt: string): Promise<string | null> {
  try {
    const response = (await browser.runtime.sendMessage({
      type: 'llm-prompt',
      text: prompt,
    })) as { result?: unknown; error?: string } | undefined;
    if (!response) return null;
    if (response.error) {
      console.warn('[Twitter Slop Filter] BYOK error:', response.error);
      return null;
    }
    return typeof response.result === 'string' ? response.result : null;
  } catch (err) {
    console.warn('[Twitter Slop Filter] BYOK call failed:', err);
    return null;
  }
}

export async function judgeText(
  text: string,
  mode: LlmMode,
): Promise<number | null> {
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;

  const key = `${cacheKey(await hashText(trimmed))}.${mode}`;
  const cached = await browser.storage.session.get(key);
  if (key in cached) {
    const v = cached[key];
    if (typeof v === 'number') return v >= 0 ? v : null;
  }

  const prompt = buildPrompt(trimmed);
  let raw: string | null = null;

  if (mode === 'local') {
    const { result, error } = await callBridge(
      'prompt',
      { text: prompt },
      PROMPT_TIMEOUT_MS,
    );
    raw = error || typeof result !== 'string' ? null : result;
  } else {
    raw = await callViaBackground(prompt);
  }

  if (raw === null) {
    return null;
  }

  const score = parseScore(raw);
  await browser.storage.session.set({ [key]: score ?? -1 });
  return score;
}
