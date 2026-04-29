export default defineContentScript({
  matches: ['*://*.x.com/*', '*://*.twitter.com/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    interface RequestDetail {
      id: number;
      type: 'availability';
    }

    interface ResponseDetail {
      id: number;
      result?: unknown;
      error?: string;
    }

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
        if (type === 'availability') {
          const api = (window as unknown as {
            LanguageModel?: { availability: () => Promise<string> };
          }).LanguageModel;
          if (!api || typeof api.availability !== 'function') {
            dispatchResponse({ id, result: 'unsupported' });
            return;
          }
          const status = await api.availability();
          dispatchResponse({ id, result: status });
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
