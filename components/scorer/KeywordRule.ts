import { Rule, type RuleResult, type TweetContext } from './Rule';

export class KeywordRule extends Rule {
  readonly name = 'keyword';

  constructor(private readonly keywords: string[]) {
    super();
  }

  evaluate(context: TweetContext): RuleResult | null {
    if (this.keywords.length === 0) return null;
    const lower = context.text.toLowerCase();
    const matched = this.keywords.find((kw) =>
      lower.includes(kw.toLowerCase()),
    );
    if (!matched) return null;
    return {
      score: 1,
      reason: `matches "${matched}"`,
    };
  }
}
