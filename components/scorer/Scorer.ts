import { Rule, type TweetContext } from './Rule';

export interface Score {
  total: number;
  reasons: string[];
}

export class Scorer {
  constructor(private readonly rules: Rule[]) {}

  score(context: TweetContext): Score {
    let total = 0;
    const reasons: string[] = [];
    for (const rule of this.rules) {
      const result = rule.evaluate(context);
      if (result) {
        total += result.score;
        reasons.push(`${rule.name}: ${result.reason}`);
      }
    }
    return { total, reasons };
  }
}
