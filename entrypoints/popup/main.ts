import './style.css';
import { loadSettings, saveSettings } from '@/components/settings';

const keywordsEl = document.getElementById('keywords') as HTMLTextAreaElement;
const allowlistEl = document.getElementById('allowlist') as HTMLTextAreaElement;
const thresholdEl = document.getElementById('threshold') as HTMLInputElement;
const thresholdValueEl = document.getElementById('threshold-value')!;

function parseLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function joinLines(items: string[]): string {
  return items.join('\n');
}

async function init(): Promise<void> {
  const settings = await loadSettings();
  keywordsEl.value = joinLines(settings.keywords);
  allowlistEl.value = joinLines(settings.allowlist);
  thresholdEl.value = String(settings.threshold);
  thresholdValueEl.textContent = settings.threshold.toFixed(2);

  keywordsEl.addEventListener('input', () => {
    void saveSettings({ keywords: parseLines(keywordsEl.value) });
  });

  allowlistEl.addEventListener('input', () => {
    void saveSettings({ allowlist: parseLines(allowlistEl.value) });
  });

  thresholdEl.addEventListener('input', () => {
    const value = Number(thresholdEl.value);
    thresholdValueEl.textContent = value.toFixed(2);
    void saveSettings({ threshold: value });
  });
}

void init();
