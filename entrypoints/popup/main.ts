import './style.css';
import { bindSettingsControls } from '@/components/settingsUi';

async function openSidePanel(): Promise<void> {
  const api = browser as unknown as {
    sidePanel?: { open: (options: { windowId: number }) => Promise<void> };
    sidebarAction?: { open: () => Promise<void> };
  };

  if (api.sidePanel?.open) {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.windowId !== undefined) {
      await api.sidePanel.open({ windowId: tab.windowId });
    }
  } else if (api.sidebarAction?.open) {
    await api.sidebarAction.open();
  }

  window.close();
}

document
  .getElementById('open-side-panel')
  ?.addEventListener('click', () => void openSidePanel());

void bindSettingsControls(document);
