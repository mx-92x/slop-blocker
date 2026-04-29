import { type Settings } from '@/components/settings';

interface AdapterConfig {
  endpoint: string;
  model: string;
}

interface AdapterResult {
  result?: string;
  error?: string;
}

async function callOpenAICompatible(
  config: AdapterConfig,
  prompt: string,
): Promise<AdapterResult> {
  const url = `${config.endpoint.replace(/\/$/, '')}/chat/completions`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    return { error: `${response.status} ${response.statusText}` };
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

export async function judgeViaBYOK(
  settings: Settings,
  prompt: string,
): Promise<AdapterResult> {
  if (settings.byokProvider === 'off') {
    return { error: 'byok provider not configured' };
  }
  if (settings.byokProvider === 'ollama') {
    return callOpenAICompatible(
      { endpoint: settings.byokEndpoint, model: settings.byokModel },
      prompt,
    );
  }
  return { error: `unsupported provider: ${String(settings.byokProvider)}` };
}
