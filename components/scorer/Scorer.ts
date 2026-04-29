import { Rule, type TweetContext } from './Rule';

export interface RuleHit {
  name: string;
  score: number;
  reason: string;
}

export interface Score {
  total: number;
  hits: RuleHit[];
}

export class Scorer {
  constructor(private readonly rules: Rule[]) {}

  score(context: TweetContext): Score {
    let total = 0;
    const hits: RuleHit[] = [];
    for (const rule of this.rules) {
      const result = rule.evaluate(context);
      if (result) {
        total += result.score;
        hits.push({
          name: rule.name,
          score: result.score,
          reason: result.reason,
        });
      }
    }
    return { total, hits };
  }
}
