import selectors from '@/components/selectors.json';
import { observeTweets } from '@/components/replyObserver';
import { Scorer } from '@/components/scorer/Scorer';
import { KeywordRule } from '@/components/scorer/KeywordRule';
import { UsernamePatternRule } from '@/components/scorer/UsernamePatternRule';
import { DefaultAvatarRule } from '@/components/scorer/DefaultAvatarRule';
import { LinkSpamRule } from '@/components/scorer/LinkSpamRule';
import { hideTweet } from '@/components/replyHider';

const HIDE_THRESHOLD = 0.5;

function normalizeHandle(handle: string): string {
  return handle.toLowerCase().replace(/^@/, '');
}

export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  async main() {
    console.log('[Twitter Slop Filter] content script loaded');

    const stored = await browser.storage.local.get(['keywords', 'allowlist']);
    const keywords: string[] = Array.isArray(stored.keywords)
      ? (stored.keywords as string[])
      : [];
    const allowlist = new Set(
      (Array.isArray(stored.allowlist) ? (stored.allowlist as string[]) : [])
        .map(normalizeHandle),
    );

    const scorer = new Scorer([
      new KeywordRule(keywords),
      new UsernamePatternRule(),
      new DefaultAvatarRule(),
      new LinkSpamRule(),
    ]);

    observeTweets(selectors.tweet, (tweet) => {
      const href =
        tweet.querySelector(selectors.userLink)?.getAttribute('href') ?? '';
      const handle = href.startsWith('/') ? href.slice(1) : '';

      if (allowlist.has(normalizeHandle(handle))) return;

      const text =
        tweet.querySelector(selectors.tweetText)?.textContent?.trim() ?? '';
      const avatarSrc =
        tweet.querySelector(selectors.userAvatar)?.getAttribute('src') ?? '';

      const result = scorer.score({
        element: tweet,
        text,
        handle,
        avatarSrc,
      });

      if (result.reasons.length === 0) return;

      const score = result.total.toFixed(2);
      if (result.total >= HIDE_THRESHOLD) {
        hideTweet(tweet, result.reasons);
        console.log(
          `[Twitter Slop Filter] hidden @${handle} (${score}): ${result.reasons.join(', ')}`,
        );
      } else {
        console.log(
          `[Twitter Slop Filter] flagged @${handle} (${score}): ${result.reasons.join(', ')}`,
        );
      }
    });
  },
});
