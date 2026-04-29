export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  keywords: string[];
  allowlist: string[];
  threshold: number;
  hideFirstReply: boolean;
  hideQuoteTweetReplies: boolean;
  theme: Theme;
  usernamePatternScore: number;
  defaultAvatarScore: number;
  linkSpamScore: number;
  engagementFarmScore: number;
  engagementFarmOverlap: number;
  engagementFarmMinLength: number;
}

export const DEFAULT_SETTINGS: Settings = {
  keywords: [],
  allowlist: [],
  threshold: 0.5,
  hideFirstReply: false,
  hideQuoteTweetReplies: false,
  theme: 'auto',
  usernamePatternScore: 0.3,
  defaultAvatarScore: 0.3,
  linkSpamScore: 0.4,
  engagementFarmScore: 0.2,
  engagementFarmOverlap: 0.5,
  engagementFarmMinLength: 30,
};

const KEYS = [
  'keywords',
  'allowlist',
  'threshold',
  'hideFirstReply',
  'hideQuoteTweetReplies',
  'theme',
  'usernamePatternScore',
  'defaultAvatarScore',
  'linkSpamScore',
  'engagementFarmScore',
  'engagementFarmOverlap',
  'engagementFarmMinLength',
] as const;

const THEMES: Theme[] = ['auto', 'light', 'dark'];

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
    hideFirstReply:
      typeof stored.hideFirstReply === 'boolean'
        ? stored.hideFirstReply
        : DEFAULT_SETTINGS.hideFirstReply,
    hideQuoteTweetReplies:
      typeof stored.hideQuoteTweetReplies === 'boolean'
        ? stored.hideQuoteTweetReplies
        : DEFAULT_SETTINGS.hideQuoteTweetReplies,
    theme: THEMES.includes(stored.theme as Theme)
      ? (stored.theme as Theme)
      : DEFAULT_SETTINGS.theme,
    usernamePatternScore:
      typeof stored.usernamePatternScore === 'number'
        ? stored.usernamePatternScore
        : DEFAULT_SETTINGS.usernamePatternScore,
    defaultAvatarScore:
      typeof stored.defaultAvatarScore === 'number'
        ? stored.defaultAvatarScore
        : DEFAULT_SETTINGS.defaultAvatarScore,
    linkSpamScore:
      typeof stored.linkSpamScore === 'number'
        ? stored.linkSpamScore
        : DEFAULT_SETTINGS.linkSpamScore,
    engagementFarmScore:
      typeof stored.engagementFarmScore === 'number'
        ? stored.engagementFarmScore
        : DEFAULT_SETTINGS.engagementFarmScore,
    engagementFarmOverlap:
      typeof stored.engagementFarmOverlap === 'number'
        ? stored.engagementFarmOverlap
        : DEFAULT_SETTINGS.engagementFarmOverlap,
    engagementFarmMinLength:
      typeof stored.engagementFarmMinLength === 'number'
        ? stored.engagementFarmMinLength
        : DEFAULT_SETTINGS.engagementFarmMinLength,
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
