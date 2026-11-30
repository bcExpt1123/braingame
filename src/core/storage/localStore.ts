/** Safe, namespaced JSON wrapper around localStorage. Never throws. */
const NS = 'braingame:';

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(NS + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Returns false when the write failed (quota exceeded, storage blocked, …). */
export function writeJSON(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(NS + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(NS + key);
  } catch {
    /* ignore */
  }
}
