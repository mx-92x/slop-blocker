const PROMPT_VERSION = 'v2';
const cache = new Map<string, number>();

function buildPrompt(replyText: string, opText?: string): string {
  if (opText) {
    return `You are an expert moderation system designed to detect Twitter/X spam, bots, and engagement farming.

Original Tweet: "${opText}"
Reply to Evaluate: "${replyText}"

Analyze the reply against the original tweet using the following criteria.
- Contextual Relevance: Does the reply specifically address the nuances of the original tweet, or is it generic enough to be posted anywhere?
- The "Echo" Factor: Does the reply simply summarize or rephrase the original tweet using AI-like language without adding original thought?
- Engagement Farming: Is it generic praise ("Spot on!", "Great insights!"), a forced controversial take, or an attempt to hijack the thread's visibility?

Assign a Spam Score from 1 to 10 based on these strict definitions:
1-3: Authentic Human. Specific, naturally conversational, directly relevant.
4-6: Ambiguous / Low-Effort Human. Short generic agreements, simple emojis, or minor engagement farming.
7-8: High Probability Engagement Farm. AI-generated summaries, high-compression generic praise, or irrelevant bait.
9-10: Blatant Spam. Scams, phishing, unsolicited product links, or entirely disconnected bot replies.

Respond ONLY with a valid JSON object in the exact following format. Do not include markdown formatting, code blocks, reasoning, or any outside text.
{
  "category": "Choose one: [Authentic, Low-Effort, Engagement_Farm, Scam_Spam]",
  "score": <integer 1-10>
}`;
  }
  return `Rate this Twitter reply on a scale of 1 to 10, where 1 = clearly authentic human reply and 10 = clearly AI-generated or engagement-farming spam. Respond with ONLY the digit, no other words.

Reply: "${replyText}"`;
}

function parseScore(response: string): number | null {
  // Strip markdown code fences if model wraps output
  const cleaned = response.replace(/```[a-z]*\n?/gi, '').trim();
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (parsed && typeof parsed === 'object' && 'score' in parsed) {
      const n = (parsed as Record<string, unknown>).score;
      if (typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 10)
        return n / 10;
    }
  } catch {
    // fall through to digit regex for bare-digit responses
  }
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
      console.warn('[Slop Blocker] BYOK error:', response.error);
      return null;
    }
    return typeof response.result === 'string' ? response.result : null;
  } catch (err) {
    console.warn('[Slop Blocker] BYOK call failed:', err);
    return null;
  }
}

export async function judgeText(
  replyText: string,
  opText?: string,
): Promise<number | null> {
  const trimmed = replyText.trim();
  if (trimmed.length === 0) return null;

  // Include opText in hash so the same reply under different OPs gets its own cache entry
  const hashInput = opText ? `${trimmed}\n---\n${opText}` : trimmed;
  const key = cacheKey(await hashText(hashInput));
  if (cache.has(key)) {
    const v = cache.get(key)!;
    return v >= 0 ? v : null;
  }

  const prompt = buildPrompt(trimmed, opText);
  const raw = await callViaBackground(prompt);

  if (raw === null) return null;

  const score = parseScore(raw);
  cache.set(key, score ?? -1);
  return score;
}
