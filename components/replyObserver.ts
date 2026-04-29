export type TweetCallback = (tweet: HTMLElement) => void;

export function observeTweets(
  tweetSelector: string,
  onTweet: TweetCallback,
): () => void {
  const seen = new WeakSet<HTMLElement>();

  const handle = (element: HTMLElement): void => {
    if (seen.has(element)) return;
    seen.add(element);
    onTweet(element);
  };

  document
    .querySelectorAll<HTMLElement>(tweetSelector)
    .forEach(handle);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches(tweetSelector)) handle(node);
        node
          .querySelectorAll<HTMLElement>(tweetSelector)
          .forEach(handle);
      }
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  return () => observer.disconnect();
}
