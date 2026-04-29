import selectors from '@/components/selectors.json';
import { observeTweets } from '@/components/replyObserver';

export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  main() {
    console.log('[Twitter Slop Filter] content script loaded');

    observeTweets(selectors.tweet, (tweet) => {
      const text =
        tweet.querySelector(selectors.tweetText)?.textContent?.trim() ??
        '<no text>';
      const href =
        tweet.querySelector(selectors.userLink)?.getAttribute('href') ?? '';
      const handle = href.startsWith('/') ? href.slice(1) : '<unknown>';

      const preview =
        text.length > 60 ? `${text.slice(0, 60)}…` : text;
      console.log(
        `[Twitter Slop Filter] tweet: @${handle} "${preview}"`,
      );
    });
  },
});
