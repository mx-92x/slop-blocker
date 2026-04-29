import './style.css';
import { loadSettings, saveSettings } from '@/components/settings';

const keywordsEl = document.getElementById('keywords') as HTMLTextAreaElement;
const allowlistEl = document.getElementById('allowlist') as HTMLTextAreaElement;

const thresholdEl = document.getElementById('threshold') as HTMLInputElement;
const thresholdValueEl = document.getElementById('threshold-value')!;

const hideFirstReplyEl = document.getElementById(
  'hide-first-reply',
) as HTMLInputElement;

const usernameScoreEl = document.getElementById(
  'username-pattern-score',
) as HTMLInputElement;
const usernameScoreValueEl = document.getElementById(
  'username-pattern-score-value',
)!;

const avatarScoreEl = document.getElementById(
  'default-avatar-score',
) as HTMLInputElement;
const avatarScoreValueEl = document.getElementById(
  'default-avatar-score-value',
)!;

const linkSpamScoreEl = document.getElementById(
  'link-spam-score',
) as HTMLInputElement;
const linkSpamScoreValueEl = document.getElementById(
  'link-spam-score-value',
)!;

const farmScoreEl = document.getElementById(
  'engagement-farm-score',
) as HTMLInputElement;
const farmScoreValueEl = document.getElementById(
  'engagement-farm-score-value',
)!;

const farmOverlapEl = document.getElementById(
  'engagement-farm-overlap',
) as HTMLInputElement;
const farmOverlapValueEl = document.getElementById(
  'engagement-farm-overlap-value',
)!;

const farmMinLengthEl = document.getElementById(
  'engagement-farm-min-length',
) as HTMLInputElement;
const farmMinLengthValueEl = document.getElementById(
  'engagement-farm-min-length-value',
)!;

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

async function init(): Promise<void> {
  const settings = await loadSettings();

  keywordsEl.value = joinLines(settings.keywords);
  allowlistEl.value = joinLines(settings.allowlist);
  hideFirstReplyEl.checked = settings.hideFirstReply;

  keywordsEl.addEventListener('input', () => {
    void saveSettings({ keywords: parseLines(keywordsEl.value) });
  });
  allowlistEl.addEventListener('input', () => {
    void saveSettings({ allowlist: parseLines(allowlistEl.value) });
  });
  hideFirstReplyEl.addEventListener('change', () => {
    void saveSettings({ hideFirstReply: hideFirstReplyEl.checked });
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

void init();
