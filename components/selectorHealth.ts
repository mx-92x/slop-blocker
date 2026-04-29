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
    'padding: 10px 16px',
    'background: rgb(255, 200, 0)',
    'color: rgb(15, 20, 25)',
    'font: 13px system-ui, sans-serif',
    'display: flex',
    'align-items: center',
    'gap: 12px',
    'box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15)',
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
    'font-size: 20px',
    'line-height: 1',
    'cursor: pointer',
    'color: inherit',
    'padding: 0 8px',
  ].join(';');
  dismiss.addEventListener('click', () => banner.remove());

  banner.append(message, dismiss);
  document.body.append(banner);
}
