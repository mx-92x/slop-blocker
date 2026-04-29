import { loadSettings, saveSettings } from '@/components/settings';
import { judgeViaBYOK } from '@/components/byokAdapters';
import { getUnlockedKey } from '@/components/keyVault';

export default defineBackground(() => {
  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-filter') return;
    const settings = await loadSettings();
    await saveSettings({ enabled: !settings.enabled });
  });

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (
      typeof message !== 'object' ||
      message === null ||
      (message as { type?: unknown }).type !== 'llm-prompt'
    ) {
      return false;
    }
    const text = (message as { text?: unknown }).text;
    if (typeof text !== 'string') {
      sendResponse({ error: 'missing text' });
      return false;
    }

    void (async () => {
      const settings = await loadSettings();
      const apiKey = await getUnlockedKey();
      const response = await judgeViaBYOK(settings, apiKey, text);
      sendResponse(response);
    })();

    return true;
  });
});
