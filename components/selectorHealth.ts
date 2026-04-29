const BANNER_ID = 'tsf-health-banner';

type InnerSelectors = {
  tweetText: string;
  userLink: string;
  userAvatar: string;
};

export function findBrokenInnerSelectors(
  tweet: HTMLElement,
  selectors: InnerSelectors,
): string[] {
  const broken: string[] = [];
  if (!tweet.querySelector(selectors.tweetText)) broken.push('tweetText');
  if (!tweet.querySelector(selectors.userLink)) broken.push('userLink');
  if (!tweet.querySelector(selectors.userAvatar)) broken.push('userAvatar');
  return broken;
}

export function showHealthBanner(brokenSelectors: string[]): void {
  if (document.getElementById(BANNER_ID)) return;

  const banner = document.createElement('div');
  banner.id = BANNER_ID;
  banner.style.cssText = [
    'position: fixed',
    'top: 0',
    'left: 0',
    'right: 0',
    'z-index: 99999',
    'padding: 12px 18px',
    'background: rgb(255, 212, 0)',
    'color: rgb(15, 20, 25)',
    "font: 700 13px / 1.4 ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI Variable Text', 'Segoe UI', Roboto, sans-serif",
    'display: flex',
    'align-items: center',
    'gap: 14px',
    'box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12)',
  ].join(';');

  const message = document.createElement('span');
  message.textContent =
    `Twitter Slop Filter: X may have changed its markup. ` +
    `Failed selector(s): ${brokenSelectors.join(', ')}. ` +
    `Filtering may not work until selectors.json is updated.`;
  message.style.flex = '1';

  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = '×';
  dismiss.setAttribute('aria-label', 'Dismiss banner');
  dismiss.style.cssText = [
    'background: transparent',
    'border: none',
    'font-size: 22px',
    'font-weight: 400',
    'line-height: 1',
    'cursor: pointer',
    'color: inherit',
    'padding: 4px 10px',
    'border-radius: 9999px',
    'transition: background-color 0.15s ease',
  ].join(';');
  dismiss.addEventListener('mouseenter', () => {
    dismiss.style.background = 'rgba(15, 20, 25, 0.08)';
  });
  dismiss.addEventListener('mouseleave', () => {
    dismiss.style.background = 'transparent';
  });
  dismiss.addEventListener('click', () => banner.remove());

  banner.append(message, dismiss);
  document.body.append(banner);
}
