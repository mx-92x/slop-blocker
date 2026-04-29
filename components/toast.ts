const TOAST_ID = 'tsf-toast';
const STYLE_ID = 'tsf-toast-styles';
const VISIBLE_CLASS = 'tsf-toast-visible';
const VISIBLE_MS = 1800;

const TOAST_CSS = `
  #${TOAST_ID} {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #0f172a;
    color: #f1f5f9;
    padding: 12px 20px;
    border-radius: 9999px;
    font:
      700 13px / 1 ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI Variable Text',
      'Segoe UI',
      Roboto,
      sans-serif;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
    z-index: 99999;
    opacity: 0;
    transform: translateY(8px);
    transition:
      opacity 0.2s ease,
      transform 0.2s ease;
    pointer-events: none;
  }
  #${TOAST_ID}.${VISIBLE_CLASS} {
    opacity: 1;
    transform: translateY(0);
  }
  @media (prefers-color-scheme: light) {
    #${TOAST_ID} {
      background: #1e293b;
    }
  }
`;

let hideTimer: number | null = null;

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = TOAST_CSS;
  document.head.appendChild(style);
}

export function showToast(message: string): void {
  injectStyles();

  let el = document.getElementById(TOAST_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = TOAST_ID;
    document.body.appendChild(el);
  }

  el.textContent = message;
  void el.offsetHeight;
  el.classList.add(VISIBLE_CLASS);

  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
  }
  hideTimer = window.setTimeout(() => {
    el?.classList.remove(VISIBLE_CLASS);
  }, VISIBLE_MS);
}
