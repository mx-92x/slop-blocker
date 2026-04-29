import { Rule, type RuleResult, type TweetContext } from './Rule';

// TODO: tune score during dogfood (sub-chunk 2.6).
const SCORE = 0;

const NUMERIC_SUFFIX = /\d{4,}$/;

export class UsernamePatternRule extends Rule {
  readonly name = 'username-pattern';

  evaluate(context: TweetContext): RuleResult | null {
    if (!NUMERIC_SUFFIX.test(context.handle)) return null;
    return {
      score: SCORE,
      reason: 'long numeric suffix on handle',
    };
  }
}
