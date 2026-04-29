import { type Settings } from '@/components/settings';

export type ExportScope =
  | 'everything'
  | 'settings'
  | 'keywords'
  | 'allowlist'
  | 'blocklist';

export interface ExportFile {
  kind: 'twitter-slop-filter-export';
  version: 1;
  scope: ExportScope;
  exportedAt: string;
  data: Partial<Settings>;
}

const KIND = 'twitter-slop-filter-export';

export const SCOPE_LABEL: Record<ExportScope, string> = {
  everything: 'Everything',
  settings: 'Settings',
  keywords: 'Keywords',
  allowlist: 'Allowlist',
  blocklist: 'Blocklist',
};

export function buildExport(
  scope: ExportScope,
  settings: Settings,
): ExportFile {
  const data: Partial<Settings> = {};

  if (scope === 'everything') {
    Object.assign(data, settings);
  } else if (scope === 'settings') {
    data.threshold = settings.threshold;
    data.hideFirstReply = settings.hideFirstReply;
    data.hideQuoteTweetReplies = settings.hideQuoteTweetReplies;
    data.autoAddToBlockedList = settings.autoAddToBlockedList;
    data.keywordEnabled = settings.keywordEnabled;
    data.usernamePatternEnabled = settings.usernamePatternEnabled;
    data.defaultAvatarEnabled = settings.defaultAvatarEnabled;
    data.linkSpamEnabled = settings.linkSpamEnabled;
    data.engagementFarmEnabled = settings.engagementFarmEnabled;
    data.usernamePatternScore = settings.usernamePatternScore;
    data.defaultAvatarScore = settings.defaultAvatarScore;
    data.linkSpamScore = settings.linkSpamScore;
    data.engagementFarmScore = settings.engagementFarmScore;
    data.engagementFarmOverlap = settings.engagementFarmOverlap;
    data.engagementFarmMinLength = settings.engagementFarmMinLength;
  } else if (scope === 'keywords') {
    data.keywords = settings.keywords;
  } else if (scope === 'allowlist') {
    data.allowlist = settings.allowlist;
  } else if (scope === 'blocklist') {
    data.blockedUsers = settings.blockedUsers;
  }

  return {
    kind: KIND,
    version: 1,
    scope,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function downloadExport(file: ExportFile): void {
  const json = JSON.stringify(file, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const date = file.exportedAt.slice(0, 10);
  const filename = `twitter-slop-filter-${file.scope}-${date}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

export function parseImport(text: string): ExportFile | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) return null;
  const obj = parsed as Record<string, unknown>;

  if (obj.kind !== KIND) return null;
  if (obj.version !== 1) return null;
  if (typeof obj.scope !== 'string' || !(obj.scope in SCOPE_LABEL)) return null;
  if (typeof obj.data !== 'object' || obj.data === null) return null;

  return {
    kind: KIND,
    version: 1,
    scope: obj.scope as ExportScope,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '',
    data: obj.data as Partial<Settings>,
  };
}

export function describeScopeCount(
  scope: ExportScope,
  data: Partial<Settings>,
): string {
  if (scope === 'keywords') return `${data.keywords?.length ?? 0} keyword(s)`;
  if (scope === 'allowlist')
    return `${data.allowlist?.length ?? 0} handle(s)`;
  if (scope === 'blocklist')
    return `${data.blockedUsers?.length ?? 0} handle(s)`;
  if (scope === 'settings') return 'rule weights and toggles';
  return 'all settings';
}
