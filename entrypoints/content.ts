export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  main() {
    console.log('[Twitter Slop Filter] content script loaded');
  },
});
