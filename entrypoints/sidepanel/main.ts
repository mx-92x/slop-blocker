import '../popup/style.css';
import './style.css';
import { bindSettingsControls } from '@/components/settingsUi';
import { renderBreakdown, type HideInfo } from '@/components/hideInfo';

const FEED_CAP = 50;

interface HiddenMessage {
  type: 'tweet-hidden';
  handle: string;
  text: string;
  info: HideInfo;
}

function isHiddenMessage(value: unknown): value is HiddenMessage {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  if (m.type !== 'tweet-hidden') return false;
  if (typeof m.handle !== 'string') return false;
  if (typeof m.text !== 'string') return false;
  if (typeof m.info !== 'object' || m.info === null) return false;
  const info = m.info as Record<string, unknown>;
  return typeof info.summary === 'string' && Array.isArray(info.hits);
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

  const summary = document.createElement('div');
  summary.className = 'feed-item-summary';
  summary.textContent = message.info.summary;
  li.appendChild(summary);

  const breakdown = renderBreakdown(message.info);
  if (breakdown) {
    li.appendChild(breakdown);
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
