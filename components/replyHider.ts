import { renderBreakdown, type HideInfo } from '@/components/hideInfo';

const HIDDEN_FLAG = 'tsfHidden';
const PLACEHOLDER_CLASS = 'tsf-placeholder';
const STYLE_ID = 'tsf-placeholder-styles';

const tracked = new Set<HTMLElement>();

const PLACEHOLDER_FONT =
  "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const PLACEHOLDER_CSS = `
  .tsf-placeholder {
    margin: 6px 0;
    padding: 14px 18px;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    color: #64748b;
    font: 14px / 1.4 ${PLACEHOLDER_FONT};
    background: transparent;
    transition: background-color 0.15s ease;
  }
  .tsf-placeholder:hover {
    background: rgba(15, 23, 42, 0.04);
  }
  .tsf-placeholder-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .tsf-placeholder-label {
    flex: 1;
    font-size: 14px;
    color: #64748b;
  }
  .tsf-placeholder-button {
    cursor: pointer;
    background: transparent;
    border: 1px solid #cbd5e1;
    color: #0f172a;
    padding: 6px 16px;
    border-radius: 9999px;
    font: 700 13px / 1 ${PLACEHOLDER_FONT};
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;
  }
  .tsf-placeholder-button:hover {
    background: rgba(15, 23, 42, 0.05);
    border-color: #6366f1;
    color: #6366f1;
  }
  .tsf-placeholder .tsf-breakdown {
    margin-top: 10px;
    font-size: 12.5px;
  }
  .tsf-placeholder .tsf-breakdown-summary {
    cursor: pointer;
    user-select: none;
    color: #6366f1;
    list-style: none;
    font-weight: 700;
    padding: 2px 0;
  }
  .tsf-placeholder .tsf-breakdown-summary::-webkit-details-marker {
    display: none;
  }
  .tsf-placeholder .tsf-breakdown-summary::before {
    content: '▸';
    display: inline-block;
    margin-right: 4px;
    transition: transform 0.15s ease;
  }
  .tsf-placeholder .tsf-breakdown[open] .tsf-breakdown-summary::before {
    transform: rotate(90deg);
  }
  .tsf-placeholder .tsf-breakdown-header {
    margin: 6px 0 4px;
    opacity: 0.85;
  }
  .tsf-placeholder .tsf-breakdown-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .tsf-placeholder .tsf-breakdown-item {
    display: flex;
    gap: 8px;
    justify-content: space-between;
  }
  .tsf-placeholder .tsf-breakdown-score {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    opacity: 0.9;
  }
  @media (prefers-color-scheme: dark) {
    .tsf-placeholder {
      border-color: #334155;
      color: #94a3b8;
    }
    .tsf-placeholder:hover {
      background: rgba(226, 232, 240, 0.04);
    }
    .tsf-placeholder-label {
      color: #94a3b8;
    }
    .tsf-placeholder-button {
      border-color: #475569;
      color: #f1f5f9;
    }
    .tsf-placeholder-button:hover {
      background: rgba(226, 232, 240, 0.05);
      border-color: #818cf8;
      color: #818cf8;
    }
    .tsf-placeholder .tsf-breakdown-summary {
      color: #818cf8;
    }
  }
`;

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = PLACEHOLDER_CSS;
  document.head.appendChild(style);
}

export function hideTweet(tweet: HTMLElement, info: HideInfo): void {
  if (tweet.dataset[HIDDEN_FLAG] === 'true') return;
  tweet.dataset[HIDDEN_FLAG] = 'true';

  injectStyles();
  const placeholder = createPlaceholder(info, () => unhideTweet(tweet));
  tweet.parentElement?.insertBefore(placeholder, tweet);
  tweet.style.setProperty('display', 'none');
  tracked.add(tweet);
}

export function unhideTweet(tweet: HTMLElement): void {
  if (tweet.dataset[HIDDEN_FLAG] !== 'true') return;
  delete tweet.dataset[HIDDEN_FLAG];
  tweet.style.removeProperty('display');

  const sibling = tweet.previousElementSibling;
  if (sibling?.classList.contains(PLACEHOLDER_CLASS)) {
    sibling.remove();
  }
  tracked.delete(tweet);
}

export function unhideAll(): void {
  for (const tweet of [...tracked]) {
    unhideTweet(tweet);
  }
}

function createPlaceholder(
  info: HideInfo,
  onShowAnyway: () => void,
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = PLACEHOLDER_CLASS;

  const row = document.createElement('div');
  row.className = 'tsf-placeholder-row';

  const label = document.createElement('span');
  label.className = 'tsf-placeholder-label';
  label.textContent = `Hidden — ${info.summary}`;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tsf-placeholder-button';
  button.textContent = 'Show anyway';
  button.addEventListener('click', onShowAnyway);

  row.append(label, button);
  wrapper.appendChild(row);

  const breakdown = renderBreakdown(info);
  if (breakdown) {
    wrapper.appendChild(breakdown);
  }

  return wrapper;
}
