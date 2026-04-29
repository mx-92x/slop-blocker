import './style.css';
import { loadSettings, saveSettings } from '@/components/settings';

const keywordsEl = document.getElementById('keywords') as HTMLTextAreaElement;
const allowlistEl = document.getElementById('allowlist') as HTMLTextAreaElement;
const thresholdEl = document.getElementById('threshold') as HTMLInputElement;
const thresholdValueEl = document.getElementById('threshold-value')!;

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
  onSave: (value: number) => Promise<void>,
): void {
  input.value = String(initial);
  display.textContent = initial.toFixed(2);
  input.addEventListener('input', () => {
    const value = Number(input.value);
    display.textContent = value.toFixed(2);
    void onSave(value);
  });
}

async function init(): Promise<void> {
  const settings = await loadSettings();

  keywordsEl.value = joinLines(settings.keywords);
  allowlistEl.value = joinLines(settings.allowlist);

  keywordsEl.addEventListener('input', () => {
    void saveSettings({ keywords: parseLines(keywordsEl.value) });
  });
  allowlistEl.addEventListener('input', () => {
    void saveSettings({ allowlist: parseLines(allowlistEl.value) });
  });

  bindSlider(thresholdEl, thresholdValueEl, settings.threshold, (value) =>
    saveSettings({ threshold: value }),
  );
  bindSlider(
    usernameScoreEl,
    usernameScoreValueEl,
    settings.usernamePatternScore,
    (value) => saveSettings({ usernamePatternScore: value }),
  );
  bindSlider(
    avatarScoreEl,
    avatarScoreValueEl,
    settings.defaultAvatarScore,
    (value) => saveSettings({ defaultAvatarScore: value }),
  );
  bindSlider(
    linkSpamScoreEl,
    linkSpamScoreValueEl,
    settings.linkSpamScore,
    (value) => saveSettings({ linkSpamScore: value }),
  );
}

void init();
