import { getSessions } from '../logging/logStore';
import type { SessionLog } from '../logging/types';
import { readJSON, writeJSON } from '../storage/localStore';

/**
 * A compact record of every finished, scored game, kept for the progress graphs.
 * Stored apart from the session logs: the logs are capped at a few hundred sessions across
 * all games and hold every event, while this keeps a long history per game at a few dozen
 * bytes a game. Clearing the logs leaves it alone.
 */
export interface ScoreEntry {
  /** The session id, so an entry can be matched to its log while that still exists. */
  id: string;
  gameId: string;
  /** When the game ended (epoch ms). */
  at: number;
  score: number;
  durationMs: number;
  result?: 'won' | 'lost';
  /** Settings as played (raw). Normalize with the game's normalizeSettings before grouping. */
  settings: unknown;
}

const KEY = 'scores:v1';
export const MAX_ENTRIES_PER_GAME = 500;

let entries: ScoreEntry[] | null = null;
const listeners = new Set<() => void>();

function fromSession(s: SessionLog): ScoreEntry | null {
  if (s.status !== 'finished' || typeof s.summary?.score !== 'number') return null;
  return {
    id: s.id,
    gameId: s.gameId,
    at: s.endedAt ?? s.startedAt,
    score: s.summary.score,
    durationMs: s.summary.durationMs ?? 0,
    ...(s.summary.result ? { result: s.summary.result } : {}),
    settings: s.settings,
  };
}

function isEntry(e: unknown): e is ScoreEntry {
  const r = e as ScoreEntry;
  return !!r && typeof r.id === 'string' && typeof r.gameId === 'string' && typeof r.at === 'number' && typeof r.score === 'number';
}

function load(): ScoreEntry[] {
  if (entries) return entries;
  const raw = readJSON<unknown>(KEY, null);
  if (Array.isArray(raw)) {
    entries = raw.filter(isEntry);
  } else {
    // First run: seed from the games already in the session logs.
    entries = getSessions()
      .map(fromSession)
      .filter((e): e is ScoreEntry => e !== null)
      .sort((a, b) => a.at - b.at);
    writeJSON(KEY, entries);
  }
  return entries;
}

/** Keeps at most MAX_ENTRIES_PER_GAME per game, dropping that game's oldest. */
export function capPerGame(list: ScoreEntry[], max = MAX_ENTRIES_PER_GAME): ScoreEntry[] {
  const counts = new Map<string, number>();
  for (const e of list) counts.set(e.gameId, (counts.get(e.gameId) ?? 0) + 1);
  if ([...counts.values()].every((n) => n <= max)) return list;
  const drop = new Map([...counts].map(([g, n]) => [g, Math.max(0, n - max)]));
  return list.filter((e) => {
    const left = drop.get(e.gameId)!;
    if (left === 0) return true;
    drop.set(e.gameId, left - 1);
    return false;
  });
}

function commit(next: ScoreEntry[]): void {
  const list = capPerGame(next);
  // If storage is full, drop the oldest tenth until it fits. If nothing fits (storage blocked),
  // keep the full list in memory for this visit rather than throwing history away.
  let saved = list;
  while (!writeJSON(KEY, saved) && saved.length > 1) saved = saved.slice(Math.ceil(saved.length * 0.1));
  entries = saved.length > 1 || writeJSON(KEY, saved) ? saved : list;
  listeners.forEach((l) => l());
}

export function getScoreHistory(): ScoreEntry[] {
  return load();
}

export function subscribeScoreHistory(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function addScore(entry: ScoreEntry): void {
  const list = load();
  if (list.some((e) => e.id === entry.id)) return;
  commit([...list, entry]);
}

/** Removes the given entries (e.g. one settings group) from the history. */
export function removeScores(ids: ReadonlySet<string>): void {
  commit(load().filter((e) => !ids.has(e.id)));
}

/** JSON with object keys sorted, so equal settings always give the same key. */
export function stableKey(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableKey).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableKey((value as Record<string, unknown>)[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export interface ScoreGroup<S> {
  key: string;
  settings: S;
  /** Oldest first. */
  entries: ScoreEntry[];
}

/** One game's entries grouped by settings, since each settings combination scores differently. */
export function groupBySettings<S>(list: readonly ScoreEntry[], gameId: string, normalize: (raw: unknown) => S): Map<string, ScoreGroup<S>> {
  const groups = new Map<string, ScoreGroup<S>>();
  for (const e of list) {
    if (e.gameId !== gameId) continue;
    const settings = normalize(e.settings);
    const key = stableKey(settings);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { key, settings, entries: [] }));
    g.entries.push(e);
  }
  for (const g of groups.values()) g.entries.sort((a, b) => a.at - b.at);
  return groups;
}

export interface DaySummary {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  /** Start of that local day (epoch ms). */
  at: number;
  average: number;
  best: number;
  games: number;
  ids: string[];
}

function localDay(t: number): { day: string; at: number } {
  const d = new Date(t);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const pad = (n: number) => String(n).padStart(2, '0');
  return { day: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`, at: start.getTime() };
}

/** Entries (oldest first) rolled up per local calendar day, for the "by day" graph. */
export function byDay(list: readonly ScoreEntry[]): DaySummary[] {
  const days: DaySummary[] = [];
  for (const e of list) {
    const { day, at } = localDay(e.at);
    let d = days[days.length - 1];
    if (!d || d.day !== day) days.push((d = { day, at, average: 0, best: -Infinity, games: 0, ids: [] }));
    d.average = (d.average * d.games + e.score) / (d.games + 1);
    d.games += 1;
    d.best = Math.max(d.best, e.score);
    d.ids.push(e.id);
  }
  return days.map((d) => ({ ...d, average: Math.round(d.average) }));
}
