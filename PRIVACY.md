# Privacy Policy — Slop Blocker

**Last updated: 2026-05-01**

---

## Summary

Slop Blocker does not collect, transmit, or store any data on external servers. There are no servers. All data stays in your browser.

---

## What data is stored locally

The following data is saved in your browser's local extension storage and never leaves your device:

| Data | Purpose |
|---|---|
| Filter settings (thresholds, rule weights, toggles) | Remember your preferences between sessions |
| Keywords | Your custom word list for filtering replies |
| Allowlist | Accounts you have chosen to never hide |
| Blocklist | Accounts you have chosen to always hide |
| BYOK provider, endpoint, and model name | Remember your LLM configuration |
| Encrypted API key | Stored only if you choose to save it — see below |

---

## API key storage

If you save a BYOK API key, it is encrypted on your device before being stored using:

- **AES-GCM** (256-bit) for encryption
- **PBKDF2-SHA256** (600,000 iterations) to derive the encryption key from your passphrase

The encrypted ciphertext is stored in local extension storage. The decrypted key is held only in memory for the duration of your browser session and is wiped when the browser or extension is restarted.

Your passphrase and decrypted API key are never written to disk and never transmitted anywhere.

---

## BYOK — sending data to your chosen LLM provider

If you configure a BYOK provider and enable it, Slop Blocker will send the text of borderline replies (and optionally the original tweet text) directly from your browser to the API endpoint you configured. This request goes directly to your provider — it does not pass through any Slop Blocker server.

- **What is sent:** reply text, and optionally the original tweet text for context
- **Who receives it:** the provider you selected (e.g. OpenAI, Anthropic, Ollama, or your custom endpoint)
- **When it is sent:** only when a reply's heuristic score meets the trigger floor you set, and only when a provider is selected and the key is unlocked
- **Dry-run mode:** if enabled, the LLM is still called but results are only logged to the browser console — nothing is hidden

Slop Blocker has no visibility into these requests. You are using your own API key under your own provider's terms of service.

---

## What is never collected

- No analytics or usage tracking
- No crash reports
- No identifiers (no user ID, no device ID, no browser fingerprint)
- No tweet content stored beyond the current page session
- No data sent to Slop Blocker or any third party by the extension itself

---

## Open source

Slop Blocker is fully open source. You can inspect every line of code at:
**https://github.com/mx-92x/slop-blocker**

If you believe this policy is inaccurate or the code does not match what is described here, please open an issue on GitHub.

---

## Changes to this policy

If this policy changes in a meaningful way, the **Last updated** date at the top will be updated and a note will be added to the relevant release.

---

## Contact

Open an issue at https://github.com/mx-92x/slop-blocker/issues
