export interface Settings {
  keywords: string[];
  allowlist: string[];
  threshold: number;
}

export const DEFAULT_SETTINGS: Settings = {
  keywords: [],
  allowlist: [],
  threshold: 0.5,
};

const KEYS = ['keywords', 'allowlist', 'threshold'] as const;

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get([...KEYS]);
  return {
    keywords: Array.isArray(stored.keywords)
      ? (stored.keywords as string[])
      : DEFAULT_SETTINGS.keywords,
    allowlist: Array.isArray(stored.allowlist)
      ? (stored.allowlist as string[])
      : DEFAULT_SETTINGS.allowlist,
    threshold:
      typeof stored.threshold === 'number'
        ? stored.threshold
        : DEFAULT_SETTINGS.threshold,
  };
}

export async function saveSettings(partial: Partial<Settings>): Promise<void> {
  await browser.storage.local.set(partial);
}

export function watchSettings(
  onChange: (settings: Settings) => void,
): () => void {
  const listener = (
    changes: Record<string, unknown>,
    areaName: string,
  ): void => {
    if (areaName !== 'local') return;
    if (!KEYS.some((key) => key in changes)) return;
    void loadSettings().then(onChange);
  };

  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
