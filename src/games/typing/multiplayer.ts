import { seededRng } from '../../core/utils/random';
import { createRace, type TypingState } from './engine';
import { LANG_NAME, modeName, normalizeSettings, type Mode, type TypingSettings } from './settings';

/** Items in a race, by mode: about the same amount of typing for each (roughly 100–200 keys). */
export const RACE_ITEMS: Record<Mode, number> = { keys: 30, sequences: 8, words: 15, text: 3 };

/** What the host sends to start an online race. */
export interface RaceConfig {
  seed: number;
  settings: TypingSettings;
}

/** The progress message every player sends while typing (a few times a second) and on finishing. */
export interface ProgressData {
  round: number;
  /** Keystrokes typed (the same count as the score: romaji / pinyin letters for CJK). */
  keys: number;
  errors: number;
  finishedMs?: number;
}

/** The race text, dealt from the seed: every player on the same seed gets the same items. */
export function createRaceState(config: RaceConfig): TypingState {
  return createRace(config.settings, RACE_ITEMS[config.settings.mode], seededRng(config.seed));
}

/** Keystrokes needed to finish a race. */
export const raceTotalKeys = (s: TypingState) => s.queue.reduce((n, item) => n + item.keys, 0);

/** "English · 15 words", for the lobby and the race header. */
export function describeRace(s: TypingSettings): string {
  return `${LANG_NAME[s.lang]} · ${RACE_ITEMS[s.mode]} ${modeName(s.lang, s.mode).toLowerCase()}`;
}

/** Reads a config from the host, never trusting its shape. */
export function readRaceConfig(raw: unknown): RaceConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RaceConfig>;
  return { seed: typeof r.seed === 'number' ? r.seed >>> 0 : 0, settings: normalizeSettings(r.settings) };
}

/** Reads a progress message, or null if it is malformed or for another round. Keys are clamped. */
export function readProgress(raw: unknown, round: number, total: number): ProgressData | null {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<ProgressData>;
  if (d.round !== round || typeof d.keys !== 'number' || typeof d.errors !== 'number') return null;
  if (!Number.isFinite(d.keys) || !Number.isFinite(d.errors)) return null;
  const keys = Math.max(0, Math.min(total, Math.round(d.keys)));
  const out: ProgressData = { round, keys, errors: Math.max(0, Math.round(d.errors)) };
  if (typeof d.finishedMs === 'number' && Number.isFinite(d.finishedMs) && d.finishedMs >= 0 && keys === total) out.finishedMs = d.finishedMs;
  return out;
}
