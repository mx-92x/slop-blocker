import { Rule, type RuleResult, type TweetContext } from './Rule';

// TODO: tune score during dogfood (sub-chunk 2.6).
const SCORE = 0;

const DEFAULT_AVATAR_MARKER = 'default_profile_images';

export class DefaultAvatarRule extends Rule {
  readonly name = 'default-avatar';

  evaluate(context: TweetContext): RuleResult | null {
    if (!context.avatarSrc.includes(DEFAULT_AVATAR_MARKER)) return null;
    return {
      score: SCORE,
      reason: 'default avatar',
    };
  }
}
