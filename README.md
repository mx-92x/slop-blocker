# Slop Blocker

A local-first browser extension that filters bots, AI-generated replies, and keyword-matched content on X (Twitter).

Open source · No account · No telemetry · All filtering happens in your browser.

---

## Features

- Heuristic rules that flag bot-like behaviour (numeric handles, default avatars, link spam, engagement farming)
- Keyword filter — hide any reply containing words you define
- Allowlist & blocklist — always-show and always-hide specific accounts
- Optional BYOK LLM — route borderline replies through your own AI model for a second opinion
- Soft-hide with "show anyway" — every hidden reply is recoverable and shows *why* it was hidden
- Side panel with a live feed of hidden replies
- Works on Chrome, Brave, Edge, and other Chromium browsers

---

## Install

> Store submission pending. For now, load it manually.

**Chrome, Brave, Edge, Opera, Vivaldi, Arc:**
1. Download the latest release zip from the [Releases](../../releases) page and unzip it.
2. Open the extensions page (`chrome://extensions`, `edge://extensions`, etc.).
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the unzipped folder.

**Firefox:**
1. Download the Firefox zip from the [Releases](../../releases) page and unzip it.
2. Open `about:debugging` → **This Firefox** → **Load Temporary Add-on**.
3. Select any file inside the unzipped folder.

---

## How to use

- Click the extension icon to open the popup.
- The **Filter active** toggle turns filtering on or off. Keyboard shortcut: `Ctrl+Shift+X` (or `Cmd+Shift+X` on Mac).
- Replies that cross the hide threshold are replaced with a collapsed placeholder showing the reason. Click it to reveal the reply anyway.
- Open the **side panel** (button in the popup header) for a live feed of everything hidden on the current tab.

---

## Settings reference

### General

| Setting | Default | What it does |
|---|---|---|
| Filter active | On | Master switch. Turns all filtering on or off. |
| Hide threshold | 0.60 | A reply is hidden when its combined rule score reaches this value (0 = hide everything, 1 = hide nothing). |
| Hide first reply | Off | On conversation pages, soft-hides the very first reply slot (the "reply guy" position). |
| Hide replies with quote-tweet | Off | Hides replies whose only content is an embedded quoted tweet — common engagement-farming tactic. |

### Lists

| Setting | What it does |
|---|---|
| Keywords | One keyword per line. Any reply containing that word (case-insensitive) is hidden immediately, score 1.0. |
| Allowlist | One handle per line (without @). Replies from these accounts are never hidden. |
| Blocklist | One handle per line. Replies from these accounts are hidden before scoring runs. |
| Auto-add filtered handles | When a reply is hidden by scoring, automatically add the author to the blocklist. |

### Rule weights (advanced)

Each rule contributes a score between 0 and 1. The scores are summed and compared against the hide threshold.

| Rule | Default score | What it detects |
|---|---|---|
| Keyword | 1.00 (locked) | Matches your keyword list. Score is fixed — if matched, it hides. |
| Username pattern | 0.10 | Handles ending in 5 or more digits (e.g. `@user83920`). Common bot pattern. |
| Default avatar | 0.10 | Account is using the default Twitter profile image. |
| Link spam | 0.20 | Reply contains 2 or more raw URLs. |
| Engagement farm | 0.30 | On conversation pages only. Reply echoes a high proportion of the original tweet's keywords — a sign of generic engagement farming. |

#### Engagement farm sub-settings

| Setting | Default | What it does |
|---|---|---|
| Overlap threshold | 50% | Minimum percentage of the reply's nouns that must match the original tweet's nouns for the rule to fire. |
| Min reply length | 40 chars | Replies shorter than this are skipped by the engagement farm rule (too short to judge). |

### Bring your own LLM (BYOK)

Route borderline replies through your own AI model for a more accurate second opinion. All API calls go directly from your browser to your chosen provider — no data passes through any Slop Blocker server.

| Setting | Default | What it does |
|---|---|---|
| Provider | Off | Choose your LLM provider: Ollama (local), OpenAI, Anthropic, or any OpenAI-compatible endpoint (OpenRouter, Groq, LM Studio, etc.). |
| Endpoint | `http://localhost:11434/v1` | The API URL for your provider. Only relevant for Ollama and OpenAI-compatible. |
| Model | `llama3.2:3b` | The model name to use. |
| API key | — | Required for OpenAI, Anthropic, and cloud-hosted OpenAI-compatible providers. Stored encrypted in your browser using AES-GCM + PBKDF2. Never leaves your device unencrypted. |
| LLM trigger floor | 0.40 | The heuristic score a reply must reach before the LLM is consulted. Keeps API calls to a minimum. |
| LLM hide threshold | 0.66 | The LLM confidence score required to actually hide the reply. |
| Dry-run | Off | Calls the LLM and logs the score to the browser console, but never hides anything. Use this to evaluate your model before turning it loose. |

### Theme

Auto, Light, or Dark. Defaults to your OS setting.

---

## Privacy

- No data is ever sent to Slop Blocker's servers — there are none.
- All settings, keywords, and lists are stored locally in your browser's extension storage.
- If you use BYOK, reply text is sent directly to your chosen provider under your own API key. No third party is involved beyond the provider you selected.
- API keys are encrypted on your device using AES-GCM with a PBKDF2-derived key before being stored. The decrypted key exists only in memory during your browser session.

Full privacy policy: [PRIVACY.md](PRIVACY.md)

---

## License

AGPL v3. See [LICENSE](LICENSE).
