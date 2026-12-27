export const LEGACY_COPY = 'wortwerk-account-progress', DEVICE_COPY = 'wortwerk-account-cache';
export const DRAFT_PREFIX = 'wortwerk-account-draft:', DRAFT_TAB = 'wortwerk-active-draft';
export const ACCOUNT_DELETED = 'wortwerk-account-deleted';
export const roundKey = (id: string) => `wortwerk-session:${id}`;

export function clearAccountData(id: string, browser: Pick<Window, 'localStorage' | 'sessionStorage'> = window) {
  let cleared = true;
  try {
    const { localStorage } = browser;
    localStorage.removeItem(roundKey(id));
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (!key || !(key === DEVICE_COPY || key === LEGACY_COPY || key.startsWith(DRAFT_PREFIX))) continue;
      try {
        const raw = localStorage.getItem(key);
        if (raw && JSON.parse(raw)?.account?.id === id && localStorage.getItem(key) === raw) {
          localStorage.removeItem(key);
          if (browser.sessionStorage.getItem(DRAFT_TAB) === key) browser.sessionStorage.removeItem(DRAFT_TAB);
        }
      } catch { cleared = false; }
    }
    // Tell other practice tabs to discard in-memory state without retaining a deleted ID.
    localStorage.setItem(ACCOUNT_DELETED, id);
    localStorage.removeItem(ACCOUNT_DELETED);
  } catch { cleared = false; }
  return cleared;
}
