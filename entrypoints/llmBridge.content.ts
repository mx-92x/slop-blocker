export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    interface RequestDetail {
      id: number;
      type: 'availability' | 'prompt';
      text?: string;
    }

    interface ResponseDetail {
      id: number;
      result?: unknown;
      error?: string;
    }

    type LanguageModelSession = {
      prompt: (text: string) => Promise<string>;
      destroy?: () => void;
    };

    function dispatchResponse(detail: ResponseDetail): void {
      window.dispatchEvent(
        new CustomEvent('tsf-llm-response', { detail }),
      );
    }

    window.addEventListener('tsf-llm-request', (event) => {
      const detail = (event as CustomEvent<RequestDetail>).detail;
      void handle(detail);
    });

    async function handle(detail: RequestDetail): Promise<void> {
      const { id, type } = detail;
      try {
        const api = (window as unknown as {
          LanguageModel?: {
            availability: () => Promise<string>;
            create: (options?: unknown) => Promise<LanguageModelSession>;
          };
        }).LanguageModel;

        if (type === 'availability') {
          if (!api || typeof api.availability !== 'function') {
            dispatchResponse({ id, result: 'unsupported' });
            return;
          }
          const status = await api.availability();
          dispatchResponse({ id, result: status });
          return;
        }

        if (type === 'prompt') {
          if (!api || typeof api.create !== 'function') {
            dispatchResponse({ id, error: 'LanguageModel unavailable' });
            return;
          }
          if (typeof detail.text !== 'string') {
            dispatchResponse({ id, error: 'missing text' });
            return;
          }
          const session = await api.create();
          try {
            const response = await session.prompt(detail.text);
            dispatchResponse({ id, result: response });
          } finally {
            session.destroy?.();
          }
          return;
        }

        dispatchResponse({ id, error: `unknown request type: ${type}` });
      } catch (err) {
        dispatchResponse({ id, error: String(err) });
      }
    }

    window.dispatchEvent(new CustomEvent('tsf-llm-ready'));
  },
});
