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

function callBridge(type: 'availability'): Promise<BridgeResponse> {
  return new Promise((resolve) => {
    const id = ++nextId;
    const timeoutId = window.setTimeout(() => {
      window.removeEventListener(RESPONSE_EVENT, handler);
      resolve({ id, error: 'timeout' });
    }, REQUEST_TIMEOUT_MS);

    const handler = (event: Event): void => {
      const detail = (event as CustomEvent<BridgeResponse>).detail;
      if (detail.id !== id) return;
      window.clearTimeout(timeoutId);
      window.removeEventListener(RESPONSE_EVENT, handler);
      resolve(detail);
    };

    window.addEventListener(RESPONSE_EVENT, handler);
    window.dispatchEvent(
      new CustomEvent(REQUEST_EVENT, { detail: { id, type } }),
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
