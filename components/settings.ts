export type Theme = 'auto' | 'light' | 'dark';
export type ByokProvider =
  | 'off'
  | 'ollama'
  | 'openai'
  | 'anthropic'
  | 'openai-compat';

export interface Settings {
  enabled: boolean;
  keywords: string[];
  allowlist: string[];
  blockedUsers: string[];
  autoAddToBlockedList: boolean;
  threshold: number;
  hideFirstReply: boolean;
  hideQuoteTweetReplies: boolean;
  llmEnabled: boolean;
  llmDryRun: boolean;
  byokProvider: ByokProvider;
  byokEndpoint: string;
  byokModel: string;
  llmAmbiguousMin: number;
  llmHideThreshold: number;
  theme: Theme;
  keywordEnabled: boolean;
  usernamePatternEnabled: boolean;
  defaultAvatarEnabled: boolean;
  linkSpamEnabled: boolean;
  engagementFarmEnabled: boolean;
  usernamePatternScore: number;
  defaultAvatarScore: number;
  linkSpamScore: number;
  engagementFarmScore: number;
  engagementFarmOverlap: number;
  engagementFarmMinLength: number;
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  keywords: [],
  allowlist: [],
  blockedUsers: [],
  autoAddToBlockedList: false,
  threshold: 0.5,
  hideFirstReply: false,
  hideQuoteTweetReplies: false,
  llmEnabled: false,
  llmDryRun: false,
  byokProvider: 'off',
  byokEndpoint: 'http://localhost:11434/v1',
  byokModel: 'llama3.2:3b',
  llmAmbiguousMin: 0.3,
  llmHideThreshold: 0.6,
  theme: 'auto',
  keywordEnabled: true,
  usernamePatternEnabled: true,
  defaultAvatarEnabled: true,
  linkSpamEnabled: true,
  engagementFarmEnabled: true,
  usernamePatternScore: 0.3,
  defaultAvatarScore: 0.3,
  linkSpamScore: 0.4,
  engagementFarmScore: 0.2,
  engagementFarmOverlap: 0.5,
  engagementFarmMinLength: 30,
};

const KEYS = [
  'enabled',
  'keywords',
  'allowlist',
  'blockedUsers',
  'autoAddToBlockedList',
  'threshold',
  'hideFirstReply',
  'hideQuoteTweetReplies',
  'llmEnabled',
  'llmDryRun',
  'byokProvider',
  'byokEndpoint',
  'byokModel',
  'llmAmbiguousMin',
  'llmHideThreshold',
  'theme',
  'keywordEnabled',
  'usernamePatternEnabled',
  'defaultAvatarEnabled',
  'linkSpamEnabled',
  'engagementFarmEnabled',
  'usernamePatternScore',
  'defaultAvatarScore',
  'linkSpamScore',
  'engagementFarmScore',
  'engagementFarmOverlap',
  'engagementFarmMinLength',
] as const;

const THEMES: Theme[] = ['auto', 'light', 'dark'];
const BYOK_PROVIDERS: ByokProvider[] = [
  'off',
  'ollama',
  'openai',
  'anthropic',
  'openai-compat',
];

function str<K extends keyof Settings>(
  stored: Record<string, unknown>,
  key: K & string,
): Settings[K] {
  return (
    typeof stored[key] === 'string' ? stored[key] : DEFAULT_SETTINGS[key]
  ) as Settings[K];
}

function bool<K extends keyof Settings>(
  stored: Record<string, unknown>,
  key: K & string,
): Settings[K] {
  return (
    typeof stored[key] === 'boolean' ? stored[key] : DEFAULT_SETTINGS[key]
  ) as Settings[K];
}

function num<K extends keyof Settings>(
  stored: Record<string, unknown>,
  key: K & string,
): Settings[K] {
  return (
    typeof stored[key] === 'number' ? stored[key] : DEFAULT_SETTINGS[key]
  ) as Settings[K];
}

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get([...KEYS]);
  return {
    enabled: bool(stored, 'enabled'),
    keywords: Array.isArray(stored.keywords)
      ? (stored.keywords as string[])
      : DEFAULT_SETTINGS.keywords,
    allowlist: Array.isArray(stored.allowlist)
      ? (stored.allowlist as string[])
      : DEFAULT_SETTINGS.allowlist,
    blockedUsers: Array.isArray(stored.blockedUsers)
      ? (stored.blockedUsers as string[])
      : DEFAULT_SETTINGS.blockedUsers,
    autoAddToBlockedList: bool(stored, 'autoAddToBlockedList'),
    threshold: num(stored, 'threshold'),
    hideFirstReply: bool(stored, 'hideFirstReply'),
    hideQuoteTweetReplies: bool(stored, 'hideQuoteTweetReplies'),
    llmEnabled: bool(stored, 'llmEnabled'),
    llmDryRun: bool(stored, 'llmDryRun'),
    byokProvider: BYOK_PROVIDERS.includes(stored.byokProvider as ByokProvider)
      ? (stored.byokProvider as ByokProvider)
      : DEFAULT_SETTINGS.byokProvider,
    byokEndpoint: str(stored, 'byokEndpoint'),
    byokModel: str(stored, 'byokModel'),
    llmAmbiguousMin: num(stored, 'llmAmbiguousMin'),
    llmHideThreshold: num(stored, 'llmHideThreshold'),
    theme: THEMES.includes(stored.theme as Theme)
      ? (stored.theme as Theme)
      : DEFAULT_SETTINGS.theme,
    keywordEnabled: bool(stored, 'keywordEnabled'),
    usernamePatternEnabled: bool(stored, 'usernamePatternEnabled'),
    defaultAvatarEnabled: bool(stored, 'defaultAvatarEnabled'),
    linkSpamEnabled: bool(stored, 'linkSpamEnabled'),
    engagementFarmEnabled: bool(stored, 'engagementFarmEnabled'),
    usernamePatternScore: num(stored, 'usernamePatternScore'),
    defaultAvatarScore: num(stored, 'defaultAvatarScore'),
    linkSpamScore: num(stored, 'linkSpamScore'),
    engagementFarmScore: num(stored, 'engagementFarmScore'),
    engagementFarmOverlap: num(stored, 'engagementFarmOverlap'),
    engagementFarmMinLength: num(stored, 'engagementFarmMinLength'),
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
