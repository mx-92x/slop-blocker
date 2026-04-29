import { renderBreakdown, type HideInfo } from '@/components/hideInfo';

const HIDDEN_FLAG = 'tsfHidden';
const PLACEHOLDER_CLASS = 'tsf-placeholder';

export function hideTweet(tweet: HTMLElement, info: HideInfo): void {
  if (tweet.dataset[HIDDEN_FLAG] === 'true') return;
  tweet.dataset[HIDDEN_FLAG] = 'true';

  const placeholder = createPlaceholder(info, () => unhideTweet(tweet));
  placeholder.classList.add(PLACEHOLDER_CLASS);

  tweet.parentElement?.insertBefore(placeholder, tweet);
  tweet.style.setProperty('display', 'none');
}

export function unhideTweet(tweet: HTMLElement): void {
  if (tweet.dataset[HIDDEN_FLAG] !== 'true') return;
  delete tweet.dataset[HIDDEN_FLAG];
  tweet.style.removeProperty('display');

  const sibling = tweet.previousElementSibling;
  if (sibling?.classList.contains(PLACEHOLDER_CLASS)) {
    sibling.remove();
  }
}

function createPlaceholder(
  info: HideInfo,
  onShowAnyway: () => void,
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.cssText = [
    'padding: 12px 16px',
    'margin: 4px 0',
    'border: 1px solid rgba(128, 128, 128, 0.3)',
    'border-radius: 8px',
    'color: rgb(128, 128, 128)',
    'font: 14px system-ui, sans-serif',
  ].join(';');

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display: flex; align-items: center; gap: 8px;';

  const label = document.createElement('span');
  label.textContent = `Hidden — ${info.summary}`;
  label.style.flex = '1';

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Show anyway';
  button.style.cssText = [
    'cursor: pointer',
    'background: transparent',
    'border: 1px solid currentColor',
    'padding: 4px 12px',
    'border-radius: 9999px',
    'color: inherit',
    'font: inherit',
  ].join(';');
  button.addEventListener('click', onShowAnyway);

  topRow.append(label, button);
  wrapper.appendChild(topRow);

  const breakdown = renderBreakdown(info);
  if (breakdown) {
    breakdown.style.cssText =
      'margin-top: 8px; font-size: 12px; color: inherit;';
    const summaryEl = breakdown.querySelector(
      '.tsf-breakdown-summary',
    ) as HTMLElement | null;
    if (summaryEl) {
      summaryEl.style.cssText =
        'cursor: pointer; user-select: none; color: rgb(29, 155, 240);';
    }
    const header = breakdown.querySelector(
      '.tsf-breakdown-header',
    ) as HTMLElement | null;
    if (header) {
      header.style.cssText = 'margin: 6px 0 4px; opacity: 0.85;';
    }
    const list = breakdown.querySelector(
      '.tsf-breakdown-list',
    ) as HTMLElement | null;
    if (list) {
      list.style.cssText =
        'list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 2px;';
    }
    breakdown.querySelectorAll('.tsf-breakdown-item').forEach((item) => {
      (item as HTMLElement).style.cssText =
        'display: flex; gap: 8px; justify-content: space-between;';
    });
    breakdown.querySelectorAll('.tsf-breakdown-score').forEach((score) => {
      (score as HTMLElement).style.cssText =
        'font-variant-numeric: tabular-nums; opacity: 0.85;';
    });
    wrapper.appendChild(breakdown);
  }

  return wrapper;
}
