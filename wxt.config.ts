import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifestVersion: 3,
  manifest: {
    name: 'Twitter Slop Filter',
    permissions: ['storage', 'sidePanel'],
  },
});
