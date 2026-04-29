export interface TweetContext {
  element: HTMLElement;
  text: string;
  handle: string;
  avatarSrc: string;
}

export interface RuleResult {
  score: number;
  reason: string;
}

export abstract class Rule {
  abstract readonly name: string;
  abstract evaluate(context: TweetContext): RuleResult | null;
}
