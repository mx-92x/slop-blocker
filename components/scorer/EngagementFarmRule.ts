import nlp from 'compromise';
import { Rule, type RuleResult, type TweetContext } from './Rule';

function extractNouns(text: string): Set<string> {
  const result = new Set<string>();
  const nouns = nlp(text).nouns().out('array') as string[];
  for (const noun of nouns) {
    const cleaned = noun.toLowerCase().trim();
    if (cleaned.length > 0) result.add(cleaned);
  }
  return result;
}

export class EngagementFarmRule extends Rule {
  readonly name = 'engagement-farm';
  private opNouns = new Set<string>();

  constructor(
    private score: number,
    private overlapThreshold: number,
    private minReplyLength: number,
  ) {
    super();
  }

  configure(
    score: number,
    overlapThreshold: number,
    minReplyLength: number,
  ): void {
    this.score = score;
    this.overlapThreshold = overlapThreshold;
    this.minReplyLength = minReplyLength;
  }

  setOp(text: string): void {
    this.opNouns = extractNouns(text);
  }

  evaluate(context: TweetContext): RuleResult | null {
    if (this.opNouns.size === 0) return null;
    if (context.text.length < this.minReplyLength) return null;

    const replyNouns = extractNouns(context.text);
    if (replyNouns.size === 0) return null;

    let overlap = 0;
    for (const noun of replyNouns) {
      if (this.opNouns.has(noun)) overlap++;
    }
    const ratio = overlap / replyNouns.size;

    if (ratio < this.overlapThreshold) return null;
    return {
      score: this.score,
      reason: `${Math.round(ratio * 100)}% noun overlap with OP`,
    };
  }
}
