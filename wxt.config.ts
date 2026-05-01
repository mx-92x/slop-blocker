import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifestVersion: 3,
  manifest: {
    name: 'Slop Blocker',
    permissions: ['storage', 'sidePanel'],
    host_permissions: [
      'http://localhost/*',
      'http://127.0.0.1/*',
      'https://api.openai.com/*',
      'https://api.anthropic.com/*',
      'https://api.deepseek.com/*',
      'https://openrouter.ai/*',
      'https://api.groq.com/*',
      'https://api.together.xyz/*',
      'https://api.mistral.ai/*',
    ],
    commands: {
      'toggle-filter': {
        suggested_key: {
          default: 'Ctrl+Shift+X',
          mac: 'Command+Shift+X',
        },
        description: 'Toggle Slop Blocker on/off',
      },
    },
  },
});
