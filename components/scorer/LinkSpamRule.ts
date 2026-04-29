import { Rule, type RuleResult, type TweetContext } from './Rule';

const URL_PATTERN = /https?:\/\/\S+/g;
const URL_COUNT_THRESHOLD = 2;

export class LinkSpamRule extends Rule {
  readonly name = 'link-spam';

  constructor(private readonly score: number) {
    super();
  }

  evaluate(context: TweetContext): RuleResult | null {
    const matches = context.text.match(URL_PATTERN);
    const count = matches?.length ?? 0;
    if (count < URL_COUNT_THRESHOLD) return null;
    return {
      score: this.score,
      reason: `${count} URLs in text`,
    };
  }
}
