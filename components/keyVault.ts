const VAULT_KEY = '_byokVault';
const SESSION_KEY = '_byokKeyUnlocked';
const PBKDF2_ITERATIONS = 600_000;

export interface VaultBlob {
  cipher: number[];
  salt: number[];
  iv: number[];
}

export type VaultState = 'empty' | 'locked' | 'unlocked';

async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptKey(
  plaintext: string,
  passphrase: string,
): Promise<VaultBlob> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  return {
    cipher: Array.from(new Uint8Array(cipherBuf)),
    salt: Array.from(salt),
    iv: Array.from(iv),
  };
}

export async function decryptKey(
  blob: VaultBlob,
  passphrase: string,
): Promise<string | null> {
  try {
    const key = await deriveKey(passphrase, new Uint8Array(blob.salt));
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(blob.iv) },
      key,
      new Uint8Array(blob.cipher).buffer as ArrayBuffer,
    );
    return new TextDecoder().decode(plainBuf);
  } catch {
    return null;
  }
}

function isVaultBlob(value: unknown): value is VaultBlob {
  if (typeof value !== 'object' || value === null) return false;
  const b = value as Record<string, unknown>;
  return (
    Array.isArray(b.cipher) &&
    Array.isArray(b.salt) &&
    Array.isArray(b.iv)
  );
}

export async function getVaultBlob(): Promise<VaultBlob | null> {
  const stored = await browser.storage.local.get(VAULT_KEY);
  const v = stored[VAULT_KEY];
  return isVaultBlob(v) ? v : null;
}

export async function getUnlockedKey(): Promise<string | null> {
  const stored = await browser.storage.session.get(SESSION_KEY);
  const v = stored[SESSION_KEY];
  return typeof v === 'string' && v.length > 0 ? v : null;
}

export async function getVaultState(): Promise<VaultState> {
  const blob = await getVaultBlob();
  if (!blob) return 'empty';
  const unlocked = await getUnlockedKey();
  return unlocked !== null ? 'unlocked' : 'locked';
}

export async function saveAndUnlock(
  apiKey: string,
  passphrase: string,
): Promise<void> {
  const blob = await encryptKey(apiKey, passphrase);
  await browser.storage.local.set({ [VAULT_KEY]: blob });
  await browser.storage.session.set({ [SESSION_KEY]: apiKey });
}

export async function unlock(passphrase: string): Promise<boolean> {
  const blob = await getVaultBlob();
  if (!blob) return false;
  const apiKey = await decryptKey(blob, passphrase);
  if (apiKey === null) return false;
  await browser.storage.session.set({ [SESSION_KEY]: apiKey });
  return true;
}

export async function lock(): Promise<void> {
  await browser.storage.session.remove(SESSION_KEY);
}

export async function clearVault(): Promise<void> {
  await browser.storage.local.remove(VAULT_KEY);
  await browser.storage.session.remove(SESSION_KEY);
}

export function watchVault(onChange: () => void): () => void {
  const listener = (
    changes: Record<string, unknown>,
    areaName: string,
  ): void => {
    if (areaName === 'local' && VAULT_KEY in changes) {
      onChange();
    } else if (areaName === 'session' && SESSION_KEY in changes) {
      onChange();
    }
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
