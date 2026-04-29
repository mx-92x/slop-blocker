import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifestVersion: 3,
  manifest: {
    name: 'Twitter Slop Filter',
    permissions: ['storage', 'sidePanel'],
    commands: {
      'toggle-filter': {
        suggested_key: {
          default: 'Ctrl+Shift+X',
          mac: 'Command+Shift+X',
        },
        description: 'Toggle Twitter Slop Filter on/off',
      },
    },
  },
});
