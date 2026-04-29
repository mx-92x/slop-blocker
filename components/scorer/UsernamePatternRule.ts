import { Rule, type RuleResult, type TweetContext } from './Rule';

const NUMERIC_SUFFIX = /\d{4,}$/;

export class UsernamePatternRule extends Rule {
  readonly name = 'username-pattern';

  constructor(private readonly score: number) {
    super();
  }

  evaluate(context: TweetContext): RuleResult | null {
    if (!NUMERIC_SUFFIX.test(context.handle)) return null;
    return {
      score: this.score,
      reason: 'long numeric suffix on handle',
    };
  }
}
