const PROMPT_VERSION = 'v1';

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

export async function judgeText(text: string): Promise<number | null> {
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;

  const key = cacheKey(await hashText(trimmed));
  const cached = await browser.storage.session.get(key);
  if (key in cached) {
    const v = cached[key];
    if (typeof v === 'number') return v >= 0 ? v : null;
  }

  const prompt = buildPrompt(trimmed);
  const raw = await callViaBackground(prompt);

  if (raw === null) return null;

  const score = parseScore(raw);
  await browser.storage.session.set({ [key]: score ?? -1 });
  return score;
}
