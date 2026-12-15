import type { PadAction } from '../../core/multiplayer';
import { seededRng } from '../../core/utils/random';
import { createGame, moveCursor, type SchulteState } from './engine';
import { normalizeSettings, type SchulteSettings } from './settings';

/** What the host sends to start an online round. */
export interface RaceConfig {
  seed: number;
  settings: SchulteSettings;
}

/** The progress message every player sends after each tap. */
export interface ProgressData {
  round: number;
  found: number;
  errors: number;
  finishedMs?: number;
}

/** A board dealt from a seed: every player racing on the same seed gets the same layout. */
export function createRaceBoard(settings: SchulteSettings, seed: number): SchulteState {
  return createGame(settings, seededRng(seed));
}

/** Reads a config from the host, never trusting its shape. */
export function readRaceConfig(raw: unknown): RaceConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RaceConfig>;
  return { seed: typeof r.seed === 'number' ? r.seed >>> 0 : 0, settings: normalizeSettings(r.settings) };
}

/** Reads a progress message, or null if it is malformed or for another round. */
export function readProgress(raw: unknown, round: number, cells: number): ProgressData | null {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<ProgressData>;
  if (d.round !== round || typeof d.found !== 'number' || typeof d.errors !== 'number') return null;
  const found = Math.max(0, Math.min(cells, Math.round(d.found)));
  const out: ProgressData = { round, found, errors: Math.max(0, Math.round(d.errors)) };
  if (typeof d.finishedMs === 'number' && d.finishedMs >= 0 && found === cells) out.finishedMs = d.finishedMs;
  return out;
}

const PAD_KEYS: Record<Exclude<PadAction, 'select'>, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };

/** Moves a cursor for a pad direction, wrapping at the edges like the solo keyboard cursor. */
export function movePad(index: number, size: number, action: Exclude<PadAction, 'select'>): number {
  return moveCursor(index, size, PAD_KEYS[action]) ?? index;
}
