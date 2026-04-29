import '../popup/style.css';
import './style.css';
import { bindSettingsControls } from '@/components/settingsUi';

const FEED_CAP = 50;

interface HiddenMessage {
  type: 'tweet-hidden';
  handle: string;
  text: string;
  reasons: string[];
}

function isHiddenMessage(value: unknown): value is HiddenMessage {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    m.type === 'tweet-hidden' &&
    typeof m.handle === 'string' &&
    typeof m.text === 'string' &&
    Array.isArray(m.reasons)
  );
}

function renderItem(message: HiddenMessage): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'feed-item';

  const handle = document.createElement('div');
  handle.className = 'feed-item-handle';
  handle.textContent = message.handle ? `@${message.handle}` : '(unknown)';
  li.appendChild(handle);

  if (message.text) {
    const text = document.createElement('p');
    text.className = 'feed-item-text';
    text.textContent = message.text;
    li.appendChild(text);
  }

  if (message.reasons.length > 0) {
    const reasons = document.createElement('div');
    reasons.className = 'feed-item-reasons';
    reasons.textContent = message.reasons.join(', ');
    li.appendChild(reasons);
  }

  return li;
}

async function init(): Promise<void> {
  await bindSettingsControls(document);

  const list = document.getElementById('feed-list') as HTMLUListElement;
  let activeTabId: number | null = null;

  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });
  activeTabId = tab?.id ?? null;

  browser.tabs.onActivated.addListener((info) => {
    activeTabId = info.tabId;
    list.replaceChildren();
  });

  browser.runtime.onMessage.addListener((message, sender) => {
    if (!isHiddenMessage(message)) return;
    if (sender.tab?.id !== activeTabId) return;

    list.prepend(renderItem(message));
    while (list.children.length > FEED_CAP) {
      list.lastElementChild?.remove();
    }
  });
}

void init();
