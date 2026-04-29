import { Rule, type RuleResult, type TweetContext } from './Rule';

const DEFAULT_AVATAR_MARKER = 'default_profile_images';

export class DefaultAvatarRule extends Rule {
  readonly name = 'default-avatar';

  constructor(private readonly score: number) {
    super();
  }

  evaluate(context: TweetContext): RuleResult | null {
    if (!context.avatarSrc.includes(DEFAULT_AVATAR_MARKER)) return null;
    return {
      score: this.score,
      reason: 'default avatar',
    };
  }
}
