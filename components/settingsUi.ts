import {
  loadSettings,
  saveSettings,
  watchSettings,
  type ByokProvider,
  type Settings,
  type Theme,
} from '@/components/settings';
import {
  buildExport,
  describeScopeCount,
  downloadExport,
  parseImport,
  SCOPE_LABEL,
  type ExportScope,
} from '@/components/portConfig';
import {
  loadCachedLlmAvailability,
  watchLlmAvailability,
  type LlmAvailability,
} from '@/components/llm';
import {
  clearVault,
  getVaultState,
  lock as lockVault,
  saveAndUnlock,
  unlock as unlockVault,
  watchVault,
  type VaultState,
} from '@/components/keyVault';

function applyTheme(theme: Theme): void {
  if (theme === 'auto') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
}

function parseLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function joinLines(items: string[]): string {
  return items.join('\n');
}

function bindSlider(
  input: HTMLInputElement,
  display: HTMLElement,
  initial: number,
  format: (value: number) => string,
  onSave: (value: number) => Promise<void>,
): void {
  input.value = String(initial);
  display.textContent = format(initial);
  input.addEventListener('input', () => {
    const value = Number(input.value);
    display.textContent = format(value);
    void onSave(value);
  });
}

function bindCheckbox<K extends keyof Settings>(
  input: HTMLInputElement,
  initial: boolean,
  key: K,
): void {
  input.checked = initial;
  input.addEventListener('change', () => {
    void saveSettings({ [key]: input.checked } as Partial<Settings>);
  });
}

function normalizeHandle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//, '')
    .split(/[\/?#]/)[0];
}

const RENDER_LIMIT = 200;

function bindBlocklist(
  root: ParentNode,
  initial: string[],
  onChange: (count: number) => void,
): { update: (next: string[]) => void } {
  const $ = <T extends HTMLElement>(id: string): T =>
    root.querySelector<T>(`#${id}`)!;

  const searchEl = $<HTMLInputElement>('blocklist-search');
  const listEl = $<HTMLUListElement>('blocklist-list');
  const emptyEl = $<HTMLParagraphElement>('blocklist-empty');
  const addInputEl = $<HTMLInputElement>('blocklist-add-input');
  const addBtnEl = $<HTMLButtonElement>('blocklist-add-btn');
  const countEl = $('blocklist-count');

  let current = [...initial];

  function render(): void {
    const query = searchEl.value.trim().toLowerCase();
    const filtered = query
      ? current.filter((h) => h.toLowerCase().includes(query))
      : current;

    countEl.textContent = String(current.length);
    emptyEl.style.display =
      current.length === 0 || filtered.length === 0 ? 'block' : 'none';
    if (current.length === 0) {
      emptyEl.textContent = 'No blocked users yet.';
    } else if (filtered.length === 0) {
      emptyEl.textContent = `No matches for "${query}".`;
    }

    const fragment = document.createDocumentFragment();
    const visible = filtered.slice(0, RENDER_LIMIT);
    for (const handle of visible) {
      const li = document.createElement('li');
      li.className = 'managed-list-item';
      li.dataset.handle = handle;

      const span = document.createElement('span');
      span.className = 'managed-list-handle';
      span.textContent = `@${handle}`;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'managed-list-remove';
      removeBtn.setAttribute('aria-label', `Remove @${handle}`);
      removeBtn.textContent = '×';

      li.append(span, removeBtn);
      fragment.appendChild(li);
    }

    if (filtered.length > RENDER_LIMIT) {
      const more = document.createElement('li');
      more.className = 'managed-list-truncated';
      more.textContent = `Showing ${RENDER_LIMIT} of ${filtered.length} matches — refine search.`;
      fragment.appendChild(more);
    }

    listEl.replaceChildren(fragment);
    onChange(current.length);
  }

  searchEl.addEventListener('input', render);

  listEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (!target.classList.contains('managed-list-remove')) return;
    const li = target.closest('li.managed-list-item') as HTMLLIElement | null;
    const handle = li?.dataset.handle;
    if (!handle) return;
    current = current.filter((h) => h !== handle);
    void saveSettings({ blockedUsers: current });
    render();
  });

  function add(): void {
    const value = normalizeHandle(addInputEl.value);
    if (!value) return;
    if (current.some((h) => h.toLowerCase() === value)) {
      addInputEl.value = '';
      return;
    }
    current = [value, ...current];
    void saveSettings({ blockedUsers: current });
    addInputEl.value = '';
    render();
  }

  addBtnEl.addEventListener('click', add);
  addInputEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      add();
    }
  });

  render();

  return {
    update(next: string[]): void {
      current = [...next];
      render();
    },
  };
}

const fmtScore = (v: number): string => v.toFixed(2);
const fmtPercent = (v: number): string => `${Math.round(v * 100)}%`;
const fmtChars = (v: number): string => `${v} chars`;

export async function bindSettingsControls(root: ParentNode): Promise<void> {
  const $ = <T extends HTMLElement>(id: string): T =>
    root.querySelector<T>(`#${id}`)!;

  const filterEnabledEl = $<HTMLInputElement>('filter-enabled');
  const llmEnabledEl = $<HTMLInputElement>('llm-enabled');
  const llmDryRunEl = $<HTMLInputElement>('llm-dry-run');
  const llmAmbiguousMinEl = $<HTMLInputElement>('llm-ambiguous-min');
  const llmAmbiguousMinValueEl = $('llm-ambiguous-min-value');
  const llmHideThresholdEl = $<HTMLInputElement>('llm-hide-threshold');
  const llmHideThresholdValueEl = $('llm-hide-threshold-value');
  const byokProviderEl = $<HTMLSelectElement>('byok-provider');
  const byokEndpointEl = $<HTMLInputElement>('byok-endpoint');
  const byokModelEl = $<HTMLInputElement>('byok-model');
  const byokKeySectionEl = $<HTMLElement>('byok-key-section');
  const byokWarningEl = $<HTMLElement>('byok-warning');
  const keywordsEl = $<HTMLTextAreaElement>('keywords');
  const allowlistEl = $<HTMLTextAreaElement>('allowlist');
  const blocklistAutoAddEl = $<HTMLInputElement>('blocklist-auto-add');
  const hideFirstReplyEl = $<HTMLInputElement>('hide-first-reply');
  const hideQuoteTweetEl = $<HTMLInputElement>('hide-quote-tweet-replies');
  const themeRadios = root.querySelectorAll<HTMLInputElement>(
    'input[name="theme"]',
  );

  const keywordEnabledEl = $<HTMLInputElement>('keyword-enabled');
  const usernameEnabledEl = $<HTMLInputElement>('username-pattern-enabled');
  const avatarEnabledEl = $<HTMLInputElement>('default-avatar-enabled');
  const linkSpamEnabledEl = $<HTMLInputElement>('link-spam-enabled');
  const farmEnabledEl = $<HTMLInputElement>('engagement-farm-enabled');

  const thresholdEl = $<HTMLInputElement>('threshold');
  const thresholdValueEl = $('threshold-value');
  const usernameScoreEl = $<HTMLInputElement>('username-pattern-score');
  const usernameScoreValueEl = $('username-pattern-score-value');
  const avatarScoreEl = $<HTMLInputElement>('default-avatar-score');
  const avatarScoreValueEl = $('default-avatar-score-value');
  const linkSpamScoreEl = $<HTMLInputElement>('link-spam-score');
  const linkSpamScoreValueEl = $('link-spam-score-value');
  const farmScoreEl = $<HTMLInputElement>('engagement-farm-score');
  const farmScoreValueEl = $('engagement-farm-score-value');
  const farmOverlapEl = $<HTMLInputElement>('engagement-farm-overlap');
  const farmOverlapValueEl = $('engagement-farm-overlap-value');
  const farmMinLengthEl = $<HTMLInputElement>('engagement-farm-min-length');
  const farmMinLengthValueEl = $('engagement-farm-min-length-value');

  const settings = await loadSettings();

  applyTheme(settings.theme);
  for (const radio of themeRadios) {
    radio.checked = radio.value === settings.theme;
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const value = radio.value as Theme;
      applyTheme(value);
      void saveSettings({ theme: value });
    });
  }

  bindCheckbox(filterEnabledEl, settings.enabled, 'enabled');
  bindCheckbox(llmEnabledEl, settings.llmEnabled, 'llmEnabled');
  bindCheckbox(llmDryRunEl, settings.llmDryRun, 'llmDryRun');

  bindSlider(
    llmAmbiguousMinEl,
    llmAmbiguousMinValueEl,
    settings.llmAmbiguousMin,
    fmtScore,
    (v) => saveSettings({ llmAmbiguousMin: v }),
  );
  bindSlider(
    llmHideThresholdEl,
    llmHideThresholdValueEl,
    settings.llmHideThreshold,
    fmtScore,
    (v) => saveSettings({ llmHideThreshold: v }),
  );

  byokProviderEl.value = settings.byokProvider;
  byokEndpointEl.value = settings.byokEndpoint;
  byokModelEl.value = settings.byokModel;

  function applyProviderUi(provider: ByokProvider): void {
    const needsKey = provider === 'openai' || provider === 'anthropic';
    const supportsKey =
      provider === 'openai' ||
      provider === 'anthropic' ||
      provider === 'openai-compat';
    byokKeySectionEl.hidden = !supportsKey;
    byokWarningEl.hidden = !needsKey;
  }
  applyProviderUi(settings.byokProvider);

  byokProviderEl.addEventListener('change', () => {
    const value = byokProviderEl.value as ByokProvider;
    applyProviderUi(value);
    void saveSettings({ byokProvider: value });
  });
  byokEndpointEl.addEventListener('input', () => {
    void saveSettings({ byokEndpoint: byokEndpointEl.value.trim() });
  });
  byokModelEl.addEventListener('input', () => {
    void saveSettings({ byokModel: byokModelEl.value.trim() });
  });

  void bindKeyVault(root);
  bindCheckbox(
    blocklistAutoAddEl,
    settings.autoAddToBlockedList,
    'autoAddToBlockedList',
  );
  bindCheckbox(hideFirstReplyEl, settings.hideFirstReply, 'hideFirstReply');
  bindCheckbox(
    hideQuoteTweetEl,
    settings.hideQuoteTweetReplies,
    'hideQuoteTweetReplies',
  );

  const listsCountsEl = $('lists-summary-counts');
  let blocklistCount = settings.blockedUsers.length;

  function updateListsSummary(): void {
    const kw = parseLines(keywordsEl.value).length;
    const al = parseLines(allowlistEl.value).length;
    const bl = blocklistCount;

    const parts: string[] = [];
    if (kw > 0) parts.push(`${kw} keyword${kw === 1 ? '' : 's'}`);
    if (al > 0) parts.push(`${al} allowed`);
    if (bl > 0) parts.push(`${bl} blocked`);

    listsCountsEl.textContent =
      parts.length === 0 ? '— empty' : `· ${parts.join(' · ')}`;
  }

  const blocklist = bindBlocklist(root, settings.blockedUsers, (count) => {
    blocklistCount = count;
    updateListsSummary();
  });
  bindCheckbox(keywordEnabledEl, settings.keywordEnabled, 'keywordEnabled');
  bindCheckbox(
    usernameEnabledEl,
    settings.usernamePatternEnabled,
    'usernamePatternEnabled',
  );
  bindCheckbox(
    avatarEnabledEl,
    settings.defaultAvatarEnabled,
    'defaultAvatarEnabled',
  );
  bindCheckbox(linkSpamEnabledEl, settings.linkSpamEnabled, 'linkSpamEnabled');
  bindCheckbox(
    farmEnabledEl,
    settings.engagementFarmEnabled,
    'engagementFarmEnabled',
  );

  keywordsEl.value = joinLines(settings.keywords);
  allowlistEl.value = joinLines(settings.allowlist);

  keywordsEl.addEventListener('input', () => {
    void saveSettings({ keywords: parseLines(keywordsEl.value) });
    updateListsSummary();
  });
  allowlistEl.addEventListener('input', () => {
    void saveSettings({ allowlist: parseLines(allowlistEl.value) });
    updateListsSummary();
  });

  updateListsSummary();

  bindSlider(thresholdEl, thresholdValueEl, settings.threshold, fmtScore, (v) =>
    saveSettings({ threshold: v }),
  );
  bindSlider(
    usernameScoreEl,
    usernameScoreValueEl,
    settings.usernamePatternScore,
    fmtScore,
    (v) => saveSettings({ usernamePatternScore: v }),
  );
  bindSlider(
    avatarScoreEl,
    avatarScoreValueEl,
    settings.defaultAvatarScore,
    fmtScore,
    (v) => saveSettings({ defaultAvatarScore: v }),
  );
  bindSlider(
    linkSpamScoreEl,
    linkSpamScoreValueEl,
    settings.linkSpamScore,
    fmtScore,
    (v) => saveSettings({ linkSpamScore: v }),
  );
  bindSlider(
    farmScoreEl,
    farmScoreValueEl,
    settings.engagementFarmScore,
    fmtScore,
    (v) => saveSettings({ engagementFarmScore: v }),
  );
  bindSlider(
    farmOverlapEl,
    farmOverlapValueEl,
    settings.engagementFarmOverlap,
    fmtPercent,
    (v) => saveSettings({ engagementFarmOverlap: v }),
  );
  bindSlider(
    farmMinLengthEl,
    farmMinLengthValueEl,
    settings.engagementFarmMinLength,
    fmtChars,
    (v) => saveSettings({ engagementFarmMinLength: v }),
  );

  watchSettings((next) => {
    if (next.enabled !== filterEnabledEl.checked) {
      filterEnabledEl.checked = next.enabled;
    }
    blocklist.update(next.blockedUsers);
  });

  bindBackup(root);
  void bindLlmStatus(root);
}

const LLM_STATUS_TEXT: Record<LlmAvailability, string> = {
  unknown: 'open an X tab to check',
  unsupported: 'not supported in this browser',
  unavailable: 'unavailable on this device',
  downloadable: 'model needs download',
  downloading: 'model downloading…',
  available: 'ready',
};

async function bindKeyVault(root: ParentNode): Promise<void> {
  const $ = <T extends HTMLElement>(id: string): T =>
    root.querySelector<T>(`#${id}`)!;

  const stateEls: Record<VaultState, HTMLElement> = {
    empty: $('byok-key-empty'),
    locked: $('byok-key-locked'),
    unlocked: $('byok-key-unlocked'),
  };
  const keyInputEl = $<HTMLInputElement>('byok-key-input');
  const passNewEl = $<HTMLInputElement>('byok-pass-new');
  const passUnlockEl = $<HTMLInputElement>('byok-pass-unlock');
  const saveBtn = $<HTMLButtonElement>('byok-save-btn');
  const unlockBtn = $<HTMLButtonElement>('byok-unlock-btn');
  const lockBtn = $<HTMLButtonElement>('byok-lock-btn');
  const clearLockedBtn = $<HTMLButtonElement>('byok-clear-locked-btn');
  const clearUnlockedBtn = $<HTMLButtonElement>('byok-clear-unlocked-btn');
  const saveErrorEl = $<HTMLElement>('byok-save-error');
  const unlockErrorEl = $<HTMLElement>('byok-unlock-error');

  function showError(el: HTMLElement, message: string): void {
    el.textContent = message;
    el.hidden = false;
  }

  function clearError(el: HTMLElement): void {
    el.textContent = '';
    el.hidden = true;
  }

  async function render(): Promise<void> {
    const state = await getVaultState();
    for (const key of Object.keys(stateEls) as VaultState[]) {
      stateEls[key].hidden = key !== state;
    }
    if (state === 'empty') {
      keyInputEl.value = '';
      passNewEl.value = '';
      clearError(saveErrorEl);
    } else if (state === 'locked') {
      passUnlockEl.value = '';
      clearError(unlockErrorEl);
    }
  }

  saveBtn.addEventListener('click', async () => {
    clearError(saveErrorEl);
    const apiKey = keyInputEl.value.trim();
    const pass = passNewEl.value;
    if (!apiKey) {
      showError(saveErrorEl, 'API key is required.');
      return;
    }
    if (pass.length < 6) {
      showError(saveErrorEl, 'Passphrase must be at least 6 characters.');
      return;
    }
    saveBtn.disabled = true;
    try {
      await saveAndUnlock(apiKey, pass);
    } catch (err) {
      showError(saveErrorEl, `Save failed: ${String(err)}`);
    } finally {
      saveBtn.disabled = false;
    }
  });

  unlockBtn.addEventListener('click', async () => {
    clearError(unlockErrorEl);
    const pass = passUnlockEl.value;
    if (!pass) {
      showError(unlockErrorEl, 'Enter your passphrase.');
      return;
    }
    unlockBtn.disabled = true;
    try {
      const ok = await unlockVault(pass);
      if (!ok) {
        showError(unlockErrorEl, 'Wrong passphrase.');
      }
    } finally {
      unlockBtn.disabled = false;
    }
  });

  passUnlockEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      unlockBtn.click();
    }
  });

  lockBtn.addEventListener('click', () => {
    void lockVault();
  });

  const handleClear = async (): Promise<void> => {
    const ok = window.confirm(
      'Clear stored API key? You will need to re-enter it. This cannot be undone.',
    );
    if (!ok) return;
    await clearVault();
  };
  clearLockedBtn.addEventListener('click', () => void handleClear());
  clearUnlockedBtn.addEventListener('click', () => void handleClear());

  await render();
  watchVault(() => {
    void render();
  });
}

async function bindLlmStatus(root: ParentNode): Promise<void> {
  const pill = root.querySelector<HTMLElement>('#llm-status-pill');
  if (!pill) return;

  const localOnly = root.querySelectorAll<HTMLElement>('[data-local-llm]');

  function render(status: LlmAvailability): void {
    if (!pill) return;
    pill.dataset.status = status;
    pill.textContent = LLM_STATUS_TEXT[status];

    const showLocal = status !== 'unsupported';
    for (const el of localOnly) {
      el.hidden = !showLocal;
    }
  }

  render(await loadCachedLlmAvailability());
  watchLlmAvailability(render);
}

function describeCurrentForScope(
  scope: ExportScope,
  current: Settings,
): string {
  if (scope === 'keywords')
    return `${current.keywords.length} keyword(s)`;
  if (scope === 'allowlist')
    return `${current.allowlist.length} handle(s)`;
  if (scope === 'blocklist')
    return `${current.blockedUsers.length} handle(s)`;
  if (scope === 'settings') return 'rule weights and toggles';
  return 'all settings';
}

function bindBackup(root: ParentNode): void {
  const exportRow = root.querySelector<HTMLElement>('#export-row');
  const importInput = root.querySelector<HTMLInputElement>('#import-input');
  if (!exportRow || !importInput) return;

  exportRow.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLButtonElement>('button.export-btn');
    if (!button) return;
    const scope = button.dataset.scope as ExportScope | undefined;
    if (!scope || !(scope in SCOPE_LABEL)) return;

    const current = await loadSettings();
    const file = buildExport(scope, current);
    downloadExport(file);
  });

  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;

    const text = await file.text();
    importInput.value = '';

    const parsed = parseImport(text);
    if (!parsed) {
      window.alert(
        'Import failed: file is not a valid Twitter Slop Filter export.',
      );
      return;
    }

    const current = await loadSettings();
    const scope = parsed.scope;
    const incoming = describeScopeCount(scope, parsed.data);
    const existing = describeCurrentForScope(scope, current);

    const ok = window.confirm(
      `Replace your ${SCOPE_LABEL[scope]} (${existing}) with imported file (${incoming})? This cannot be undone.`,
    );
    if (!ok) return;

    await saveSettings(parsed.data);
    window.alert(`${SCOPE_LABEL[scope]} replaced. Reload the page to apply.`);
  });
}
