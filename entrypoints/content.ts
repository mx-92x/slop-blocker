import selectors from '@/components/selectors.json';
import { observeTweets } from '@/components/replyObserver';
import { Scorer } from '@/components/scorer/Scorer';
import { KeywordRule } from '@/components/scorer/KeywordRule';
import { UsernamePatternRule } from '@/components/scorer/UsernamePatternRule';
import { DefaultAvatarRule } from '@/components/scorer/DefaultAvatarRule';
import { LinkSpamRule } from '@/components/scorer/LinkSpamRule';
import { EngagementFarmRule } from '@/components/scorer/EngagementFarmRule';
import { hideTweet, unhideTweet } from '@/components/replyHider';
import {
  findBrokenInnerSelectors,
  showHealthBanner,
} from '@/components/selectorHealth';
import {
  loadSettings,
  watchSettings,
  type Settings,
} from '@/components/settings';
import type { HideInfo } from '@/components/hideInfo';

function normalizeHandle(handle: string): string {
  return handle.toLowerCase().replace(/^@/, '');
}

function buildAllowlist(handles: string[]): Set<string> {
  return new Set(handles.map(normalizeHandle));
}

function isStatusPage(): boolean {
  return location.pathname.includes('/status/');
}

const FIRST_REPLY_HIDDEN_REASON = 'first reply hidden by setting';
const FEED_TEXT_LIMIT = 240;

function firstReplyHideInfo(): HideInfo {
  return {
    summary: FIRST_REPLY_HIDDEN_REASON,
    total: null,
    threshold: null,
    hits: [],
  };
}

function broadcastHidden(
  handle: string,
  text: string,
  info: HideInfo,
): void {
  void browser.runtime
    .sendMessage({
      type: 'tweet-hidden',
      handle,
      text: text.slice(0, FEED_TEXT_LIMIT),
      info,
    })
    .catch(() => {
      // Sidepanel not open; fine.
    });
}

export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  async main() {
    console.log('[Twitter Slop Filter] content script loaded');

    let settings: Settings = await loadSettings();
    let allowlist = buildAllowlist(settings.allowlist);
    let healthChecked = false;
    let opCaptured = false;
    let firstReplyHandled = false;
    let firstReplyElement: HTMLElement | null = null;
    let lastStatusPath: string | null = null;

    const engagementFarmRule = new EngagementFarmRule(
      settings.engagementFarmScore,
      settings.engagementFarmOverlap,
      settings.engagementFarmMinLength,
    );

    function buildScorer(s: Settings): Scorer {
      engagementFarmRule.configure(
        s.engagementFarmScore,
        s.engagementFarmOverlap,
        s.engagementFarmMinLength,
      );
      return new Scorer([
        new KeywordRule(s.keywords),
        new UsernamePatternRule(s.usernamePatternScore),
        new DefaultAvatarRule(s.defaultAvatarScore),
        new LinkSpamRule(s.linkSpamScore),
        engagementFarmRule,
      ]);
    }

    let scorer = buildScorer(settings);

    watchSettings((next) => {
      const wasHiding = settings.hideFirstReply;
      settings = next;
      scorer = buildScorer(next);
      allowlist = buildAllowlist(next.allowlist);

      if (firstReplyElement && wasHiding !== next.hideFirstReply) {
        if (next.hideFirstReply) {
          hideTweet(firstReplyElement, firstReplyHideInfo());
          const replyText =
            firstReplyElement
              .querySelector(selectors.tweetText)
              ?.textContent?.trim() ?? '';
          const replyHref =
            firstReplyElement
              .querySelector(selectors.userLink)
              ?.getAttribute('href') ?? '';
          const replyHandle = replyHref.startsWith('/')
            ? replyHref.slice(1)
            : '';
          broadcastHidden(replyHandle, replyText, firstReplyHideInfo());
        } else {
          unhideTweet(firstReplyElement);
        }
      }
    });

    observeTweets(selectors.tweet, (tweet) => {
      if (!healthChecked) {
        healthChecked = true;
        const broken = findBrokenInnerSelectors(tweet, selectors);
        if (broken.length > 0) {
          console.warn(
            `[Twitter Slop Filter] selector health check failed: ${broken.join(', ')}`,
          );
          showHealthBanner(broken);
        }
      }

      const text =
        tweet.querySelector(selectors.tweetText)?.textContent?.trim() ?? '';

      const path = isStatusPage() ? location.pathname : null;
      if (path !== lastStatusPath) {
        lastStatusPath = path;
        opCaptured = false;
        firstReplyHandled = false;
        firstReplyElement = null;
        engagementFarmRule.setOp('');
      }

      if (!opCaptured && path !== null && text) {
        engagementFarmRule.setOp(text);
        opCaptured = true;
        return;
      }

      if (opCaptured && !firstReplyHandled && path !== null) {
        firstReplyHandled = true;
        firstReplyElement = tweet;
        if (settings.hideFirstReply) {
          hideTweet(tweet, firstReplyHideInfo());
          const firstHref =
            tweet.querySelector(selectors.userLink)?.getAttribute('href') ?? '';
          const firstHandle = firstHref.startsWith('/')
            ? firstHref.slice(1)
            : '';
          broadcastHidden(firstHandle, text, firstReplyHideInfo());
          return;
        }
      }

      const href =
        tweet.querySelector(selectors.userLink)?.getAttribute('href') ?? '';
      const handle = href.startsWith('/') ? href.slice(1) : '';

      if (allowlist.has(normalizeHandle(handle))) return;

      if (
        settings.hideQuoteTweetReplies &&
        tweet.querySelectorAll(selectors.userName).length > 1
      ) {
        const info: HideInfo = {
          summary: 'reply contains a quote-tweet',
          total: null,
          threshold: null,
          hits: [],
        };
        hideTweet(tweet, info);
        broadcastHidden(handle, text, info);
        console.log(
          `[Twitter Slop Filter] hidden @${handle}: quote-tweet reply`,
        );
        return;
      }

      const avatarSrc =
        tweet.querySelector(selectors.userAvatar)?.getAttribute('src') ?? '';

      const result = scorer.score({
        element: tweet,
        text,
        handle,
        avatarSrc,
      });

      if (result.hits.length === 0) return;

      const score = result.total.toFixed(2);
      const reasonText = result.hits
        .map((h) => `${h.name}: ${h.reason}`)
        .join(', ');

      if (result.total >= settings.threshold) {
        const info: HideInfo = {
          summary: `score ${score} ≥ threshold ${settings.threshold.toFixed(2)}`,
          total: result.total,
          threshold: settings.threshold,
          hits: result.hits,
        };
        hideTweet(tweet, info);
        broadcastHidden(handle, text, info);
        console.log(
          `[Twitter Slop Filter] hidden @${handle} (${score}): ${reasonText}`,
        );
      } else {
        console.log(
          `[Twitter Slop Filter] flagged @${handle} (${score}): ${reasonText}`,
        );
      }
    });
  },
});
