import { readJSON, writeJSON } from '../storage/localStore';
import { newId } from '../utils/random';
import type { LogEvent, SessionLog, SessionStatus, SessionSummary } from './types';

const KEY = 'logs:v1';
export const MAX_SESSIONS = 200;
export const MAX_EVENTS_PER_SESSION = 3000;
const PERSIST_DELAY_MS = 250;

/** In-memory cache (oldest first). Replaced immutably on every change. */
let sessions: SessionLog[] | null = null;
const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function load(): SessionLog[] {
  if (sessions) return sessions;
  const raw = readJSON<unknown>(KEY, []);
  const list = Array.isArray(raw) ? (raw as SessionLog[]).filter((s) => s && typeof s.id === 'string') : [];
  let recovered = false;
  // A session still "running" from a previous page load was never closed.
  sessions = list.map((s) => {
    if (s.status !== 'running') return s;
    recovered = true;
    const last = s.events?.[s.events.length - 1];
    return { ...s, status: 'abandoned', endedAt: last?.t ?? s.startedAt };
  });
  if (recovered) persistNow();
  return sessions;
}

function persistNow(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (!sessions) return;
  let toSave = sessions;
  // If storage is full, drop the oldest sessions until it fits.
  while (!writeJSON(KEY, toSave) && toSave.length > 1) {
    toSave = toSave.slice(Math.ceil(toSave.length * 0.1));
  }
  if (toSave !== sessions) {
    sessions = toSave;
    emit();
  }
}

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(persistNow, PERSIST_DELAY_MS);
}

function emit(): void {
  listeners.forEach((l) => l());
}

function commit(next: SessionLog[]): void {
  sessions = next.length > MAX_SESSIONS ? next.slice(next.length - MAX_SESSIONS) : next;
  emit();
  schedulePersist();
}

function update(id: string, fn: (s: SessionLog) => SessionLog): void {
  const list = load();
  const idx = list.findIndex((s) => s.id === id);
  if (idx < 0) return;
  const next = list.slice();
  next[idx] = fn(list[idx]);
  commit(next);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', persistNow);
  window.addEventListener('beforeunload', persistNow);
}

// ---- public API ----

export function getSessions(): SessionLog[] {
  return load();
}

export function getSession(id: string | null): SessionLog | undefined {
  return id ? load().find((s) => s.id === id) : undefined;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function createSession(gameId: string, settings: unknown): string {
  const id = newId();
  commit([...load(), { id, gameId, startedAt: Date.now(), status: 'running', settings, events: [] }]);
  return id;
}

export function appendEvent(id: string, event: LogEvent): void {
  update(id, (s) => {
    let events = [...s.events, event];
    let truncated = s.truncated;
    if (events.length > MAX_EVENTS_PER_SESSION) {
      // Keep the first event (session_start) and the most recent ones.
      events = [events[0], ...events.slice(events.length - MAX_EVENTS_PER_SESSION + 1)];
      truncated = true;
    }
    return { ...s, events, truncated };
  });
}

export function endSession(id: string, status: Exclude<SessionStatus, 'running'>, summary?: SessionSummary): void {
  update(id, (s) => ({ ...s, status, summary, endedAt: Date.now() }));
}

export function deleteSession(id: string): void {
  commit(load().filter((s) => s.id !== id));
}

export function clearSessions(gameId?: string): void {
  commit(gameId ? load().filter((s) => s.gameId !== gameId) : []);
}
