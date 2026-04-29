import { loadSettings, saveSettings } from '@/components/settings';

export default defineBackground(() => {
  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-filter') return;
    const settings = await loadSettings();
    await saveSettings({ enabled: !settings.enabled });
  });
});
