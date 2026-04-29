import {
  loadSettings,
  saveSettings,
  type Theme,
} from '@/components/settings';

function applyTheme(theme: Theme): void {
  if (theme === 'auto') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
}

function parseLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function joinLines(items: string[]): string {
  return items.join('\n');
}

function bindSlider(
  input: HTMLInputElement,
  display: HTMLElement,
  initial: number,
  format: (value: number) => string,
  onSave: (value: number) => Promise<void>,
): void {
  input.value = String(initial);
  display.textContent = format(initial);
  input.addEventListener('input', () => {
    const value = Number(input.value);
    display.textContent = format(value);
    void onSave(value);
  });
}

const fmtScore = (v: number): string => v.toFixed(2);
const fmtPercent = (v: number): string => `${Math.round(v * 100)}%`;
const fmtChars = (v: number): string => `${v} chars`;

export async function bindSettingsControls(root: ParentNode): Promise<void> {
  const $ = <T extends HTMLElement>(id: string): T =>
    root.querySelector<T>(`#${id}`)!;

  const keywordsEl = $<HTMLTextAreaElement>('keywords');
  const allowlistEl = $<HTMLTextAreaElement>('allowlist');
  const hideFirstReplyEl = $<HTMLInputElement>('hide-first-reply');
  const hideQuoteTweetEl = $<HTMLInputElement>('hide-quote-tweet-replies');
  const themeRadios = root.querySelectorAll<HTMLInputElement>(
    'input[name="theme"]',
  );

  const thresholdEl = $<HTMLInputElement>('threshold');
  const thresholdValueEl = $('threshold-value');
  const usernameScoreEl = $<HTMLInputElement>('username-pattern-score');
  const usernameScoreValueEl = $('username-pattern-score-value');
  const avatarScoreEl = $<HTMLInputElement>('default-avatar-score');
  const avatarScoreValueEl = $('default-avatar-score-value');
  const linkSpamScoreEl = $<HTMLInputElement>('link-spam-score');
  const linkSpamScoreValueEl = $('link-spam-score-value');
  const farmScoreEl = $<HTMLInputElement>('engagement-farm-score');
  const farmScoreValueEl = $('engagement-farm-score-value');
  const farmOverlapEl = $<HTMLInputElement>('engagement-farm-overlap');
  const farmOverlapValueEl = $('engagement-farm-overlap-value');
  const farmMinLengthEl = $<HTMLInputElement>('engagement-farm-min-length');
  const farmMinLengthValueEl = $('engagement-farm-min-length-value');

  const settings = await loadSettings();

  applyTheme(settings.theme);
  for (const radio of themeRadios) {
    radio.checked = radio.value === settings.theme;
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const value = radio.value as Theme;
      applyTheme(value);
      void saveSettings({ theme: value });
    });
  }

  keywordsEl.value = joinLines(settings.keywords);
  allowlistEl.value = joinLines(settings.allowlist);
  hideFirstReplyEl.checked = settings.hideFirstReply;
  hideQuoteTweetEl.checked = settings.hideQuoteTweetReplies;

  keywordsEl.addEventListener('input', () => {
    void saveSettings({ keywords: parseLines(keywordsEl.value) });
  });
  allowlistEl.addEventListener('input', () => {
    void saveSettings({ allowlist: parseLines(allowlistEl.value) });
  });
  hideFirstReplyEl.addEventListener('change', () => {
    void saveSettings({ hideFirstReply: hideFirstReplyEl.checked });
  });
  hideQuoteTweetEl.addEventListener('change', () => {
    void saveSettings({ hideQuoteTweetReplies: hideQuoteTweetEl.checked });
  });

  bindSlider(thresholdEl, thresholdValueEl, settings.threshold, fmtScore, (v) =>
    saveSettings({ threshold: v }),
  );
  bindSlider(
    usernameScoreEl,
    usernameScoreValueEl,
    settings.usernamePatternScore,
    fmtScore,
    (v) => saveSettings({ usernamePatternScore: v }),
  );
  bindSlider(
    avatarScoreEl,
    avatarScoreValueEl,
    settings.defaultAvatarScore,
    fmtScore,
    (v) => saveSettings({ defaultAvatarScore: v }),
  );
  bindSlider(
    linkSpamScoreEl,
    linkSpamScoreValueEl,
    settings.linkSpamScore,
    fmtScore,
    (v) => saveSettings({ linkSpamScore: v }),
  );
  bindSlider(
    farmScoreEl,
    farmScoreValueEl,
    settings.engagementFarmScore,
    fmtScore,
    (v) => saveSettings({ engagementFarmScore: v }),
  );
  bindSlider(
    farmOverlapEl,
    farmOverlapValueEl,
    settings.engagementFarmOverlap,
    fmtPercent,
    (v) => saveSettings({ engagementFarmOverlap: v }),
  );
  bindSlider(
    farmMinLengthEl,
    farmMinLengthValueEl,
    settings.engagementFarmMinLength,
    fmtChars,
    (v) => saveSettings({ engagementFarmMinLength: v }),
  );
}
