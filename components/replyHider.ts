const HIDDEN_FLAG = 'tsfHidden';
const PLACEHOLDER_CLASS = 'tsf-placeholder';

export function hideTweet(tweet: HTMLElement, reasons: string[]): void {
  if (tweet.dataset[HIDDEN_FLAG] === 'true') return;
  tweet.dataset[HIDDEN_FLAG] = 'true';

  const placeholder = createPlaceholder(reasons, () => unhideTweet(tweet));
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
  reasons: string[],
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
    'display: flex',
    'align-items: center',
    'gap: 8px',
  ].join(';');

  const label = document.createElement('span');
  label.textContent = `Hidden — ${reasons.join(', ') || 'flagged'}`;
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

  wrapper.append(label, button);
  return wrapper;
}
