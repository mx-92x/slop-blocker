import { type Settings } from '@/components/settings';

interface AdapterResult {
  result?: string;
  error?: string;
}

interface OpenAILikeConfig {
  endpoint: string;
  model: string;
  apiKey?: string;
}

const OPENAI_DEFAULT_ENDPOINT = 'https://api.openai.com/v1';
const ANTHROPIC_DEFAULT_ENDPOINT = 'https://api.anthropic.com/v1';
const DEEPSEEK_DEFAULT_ENDPOINT = 'https://api.deepseek.com/v1';

async function callOpenAILike(
  config: OpenAILikeConfig,
  prompt: string,
): Promise<AdapterResult> {
  const url = `${config.endpoint.replace(/\/$/, '')}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        stream: false,
      }),
    });
  } catch (err) {
    return { error: `network: ${String(err)}` };
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    return { error: `${response.status} ${response.statusText} ${text}`.trim() };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (err) {
    return { error: `bad json: ${String(err)}` };
  }

  const choices = (body as { choices?: Array<{ message?: { content?: unknown } }> })
    .choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    return { error: 'no content in response' };
  }
  return { result: content };
}

async function callAnthropic(
  config: { endpoint: string; model: string; apiKey: string },
  prompt: string,
): Promise<AdapterResult> {
  if (!config.apiKey) return { error: 'missing API key' };
  const url = `${config.endpoint.replace(/\/$/, '')}/messages`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 16,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
  } catch (err) {
    return { error: `network: ${String(err)}` };
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    return { error: `${response.status} ${response.statusText} ${text}`.trim() };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (err) {
    return { error: `bad json: ${String(err)}` };
  }

  const content = (body as { content?: Array<{ type?: string; text?: unknown }> })
    .content;
  const first = content?.find((c) => c.type === 'text');
  if (!first || typeof first.text !== 'string') {
    return { error: 'no text content in response' };
  }
  return { result: first.text };
}

export async function judgeViaBYOK(
  settings: Settings,
  apiKey: string | null,
  prompt: string,
): Promise<AdapterResult> {
  switch (settings.byokProvider) {
    case 'off':
      return { error: 'byok provider not configured' };

    case 'ollama':
      return callOpenAILike(
        { endpoint: settings.byokEndpoint, model: settings.byokModel },
        prompt,
      );

    case 'openai':
      if (!apiKey) return { error: 'API key vault is locked or empty' };
      return callOpenAILike(
        {
          endpoint: settings.byokEndpoint || OPENAI_DEFAULT_ENDPOINT,
          model: settings.byokModel,
          apiKey,
        },
        prompt,
      );

    case 'deepseek':
      if (!apiKey) return { error: 'API key vault is locked or empty' };
      return callOpenAILike(
        {
          endpoint: DEEPSEEK_DEFAULT_ENDPOINT,
          model: settings.byokModel || 'deepseek-chat',
          apiKey,
        },
        prompt,
      );

    case 'openai-compat':
      return callOpenAILike(
        {
          endpoint: settings.byokEndpoint,
          model: settings.byokModel,
          apiKey: apiKey ?? undefined,
        },
        prompt,
      );

    case 'anthropic':
      if (!apiKey) return { error: 'API key vault is locked or empty' };
      return callAnthropic(
        {
          endpoint: settings.byokEndpoint || ANTHROPIC_DEFAULT_ENDPOINT,
          model: settings.byokModel,
          apiKey,
        },
        prompt,
      );

    default:
      return {
        error: `unsupported provider: ${String(settings.byokProvider)}`,
      };
  }
}
