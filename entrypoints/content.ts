import selectors from '@/components/selectors.json';
import { observeTweets } from '@/components/replyObserver';
import { Scorer, type RuleHit } from '@/components/scorer/Scorer';
import { type Rule } from '@/components/scorer/Rule';
import { KeywordRule } from '@/components/scorer/KeywordRule';
import { UsernamePatternRule } from '@/components/scorer/UsernamePatternRule';
import { DefaultAvatarRule } from '@/components/scorer/DefaultAvatarRule';
import { LinkSpamRule } from '@/components/scorer/LinkSpamRule';
import { EngagementFarmRule } from '@/components/scorer/EngagementFarmRule';
import { hideTweet, unhideTweet, unhideAll } from '@/components/replyHider';
import {
  findBrokenInnerSelectors,
  showHealthBanner,
} from '@/components/selectorHealth';
import {
  loadSettings,
  saveSettings,
  watchSettings,
  type Settings,
} from '@/components/settings';
import type { HideInfo } from '@/components/hideInfo';
import { showToast } from '@/components/toast';
import { judgeText } from '@/components/llm';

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
    console.log('[Slop Blocker] content script loaded');

    let settings: Settings = await loadSettings();
    let allowlist = buildAllowlist(settings.allowlist);
    let blocklist = buildAllowlist(settings.blockedUsers);
    let healthChecked = false;
    let opCaptured = false;
    let opText = '';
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
      const rules: Rule[] = [];
      if (s.keywordEnabled) rules.push(new KeywordRule(s.keywords));
      if (s.usernamePatternEnabled)
        rules.push(new UsernamePatternRule(s.usernamePatternScore));
      if (s.defaultAvatarEnabled)
        rules.push(new DefaultAvatarRule(s.defaultAvatarScore));
      if (s.linkSpamEnabled) rules.push(new LinkSpamRule(s.linkSpamScore));
      if (s.engagementFarmEnabled) rules.push(engagementFarmRule);
      return new Scorer(rules);
    }

    let scorer = buildScorer(settings);

    watchSettings((next) => {
      const wasEnabled = settings.enabled;
      const wasHiding = settings.hideFirstReply;
      settings = next;
      scorer = buildScorer(next);
      allowlist = buildAllowlist(next.allowlist);
      blocklist = buildAllowlist(next.blockedUsers);

      if (wasEnabled !== next.enabled) {
        if (next.enabled) {
          showToast('Filter resumed');
        } else {
          unhideAll();
          showToast('Filter paused');
        }
      }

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
            `[Slop Blocker] selector health check failed: ${broken.join(', ')}`,
          );
          showHealthBanner(broken);
        }
      }

      if (!settings.enabled) return;

      const text =
        tweet.querySelector(selectors.tweetText)?.textContent?.trim() ?? '';

      const path = isStatusPage() ? location.pathname : null;
      if (path !== lastStatusPath) {
        lastStatusPath = path;
        opCaptured = false;
        opText = '';
        firstReplyHandled = false;
        firstReplyElement = null;
        engagementFarmRule.setOp('');
      }

      if (!opCaptured && path !== null && text) {
        opText = text;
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

      if (path === null) return;

      const href =
        tweet.querySelector(selectors.userLink)?.getAttribute('href') ?? '';
      const handle = href.startsWith('/') ? href.slice(1) : '';

      const normalizedHandle = normalizeHandle(handle);
      if (allowlist.has(normalizedHandle)) return;

      if (blocklist.has(normalizedHandle)) {
        const info: HideInfo = {
          summary: 'on your blocklist',
          total: null,
          threshold: null,
          hits: [],
        };
        hideTweet(tweet, info);
        broadcastHidden(handle, text, info);
        console.log(`[Slop Blocker] hidden @${handle}: blocklist`);
        return;
      }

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
          `[Slop Blocker] hidden @${handle}: quote-tweet reply`,
        );
        return;
      }

      const avatarContainer = tweet.querySelector(selectors.userAvatar);
      const avatarSrc =
        avatarContainer?.querySelector('img')?.getAttribute('src') ??
        (avatarContainer as HTMLElement | null)?.style.backgroundImage ??
        '';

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
          `[Slop Blocker] hidden @${handle} (${score}): ${reasonText}`,
        );
        if (
          settings.autoAddToBlockedList &&
          handle &&
          !blocklist.has(normalizedHandle)
        ) {
          const next = [...settings.blockedUsers, handle];
          void saveSettings({ blockedUsers: next });
        }
      } else {
        console.log(
          `[Slop Blocker] flagged @${handle} (${score}): ${reasonText}`,
        );

        if (
          !settings.llmDryRun &&
          settings.byokProvider !== 'off' &&
          result.total >= settings.llmAmbiguousMin &&
          text
        ) {
          const heuristicTotal = result.total;
          const heuristicHits = result.hits;
          const hideThreshold = settings.llmHideThreshold;
          void judgeText(text, opText || undefined).then((llmScore) => {
            if (llmScore === null || llmScore < hideThreshold) return;
            if (tweet.dataset.tsfHidden === 'true') return;

            const llmHit: RuleHit = {
              name: 'llm',
              score: llmScore,
              reason: `AI/spam likelihood ${llmScore.toFixed(2)}`,
            };
            const augmentedTotal = heuristicTotal + llmScore;
            const info: HideInfo = {
              summary: `LLM-confirmed: score ${augmentedTotal.toFixed(2)} ≥ threshold ${settings.threshold.toFixed(2)}`,
              total: augmentedTotal,
              threshold: settings.threshold,
              hits: [...heuristicHits, llmHit],
            };
            hideTweet(tweet, info);
            broadcastHidden(handle, text, info);
            console.log(
              `[Slop Blocker] hidden @${handle} (LLM): heuristic ${heuristicTotal.toFixed(2)} + LLM ${llmScore.toFixed(2)}`,
            );
            if (
              settings.autoAddToBlockedList &&
              handle &&
              !blocklist.has(normalizedHandle)
            ) {
              const next = [...settings.blockedUsers, handle];
              void saveSettings({ blockedUsers: next });
            }
          });
        }
      }

      if (settings.llmDryRun && settings.byokProvider !== 'off' && text) {
        void judgeText(text, opText || undefined).then((llmScore) => {
          if (llmScore === null) {
            console.log(
              `[Slop Blocker] LLM dry-run @${handle}: no judgment`,
            );
          } else {
            console.log(
              `[Slop Blocker] LLM dry-run @${handle}: heuristic ${score} | LLM ${llmScore.toFixed(2)}`,
            );
          }
        });
      }
    });
  },
});
