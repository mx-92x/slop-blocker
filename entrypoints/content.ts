import selectors from '@/components/selectors.json';
import { observeTweets } from '@/components/replyObserver';
import { Scorer } from '@/components/scorer/Scorer';
import { KeywordRule } from '@/components/scorer/KeywordRule';
import { hideTweet } from '@/components/replyHider';

const HIDE_THRESHOLD = 0.5;

export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  async main() {
    console.log('[Twitter Slop Filter] content script loaded');

    const stored = await browser.storage.local.get('keywords');
    const keywords: string[] = Array.isArray(stored.keywords)
      ? (stored.keywords as string[])
      : [];

    const scorer = new Scorer([new KeywordRule(keywords)]);

    observeTweets(selectors.tweet, (tweet) => {
      const text =
        tweet.querySelector(selectors.tweetText)?.textContent?.trim() ?? '';
      const href =
        tweet.querySelector(selectors.userLink)?.getAttribute('href') ?? '';
      const handle = href.startsWith('/') ? href.slice(1) : '';

      const result = scorer.score({ element: tweet, text, handle });

      if (result.total >= HIDE_THRESHOLD) {
        hideTweet(tweet, result.reasons);
        console.log(
          `[Twitter Slop Filter] hidden @${handle}: ${result.reasons.join(', ')}`,
        );
      }
    });
  },
});
