import { PASSAGE_LENGTHS, type PassageLength } from './passages';

/** word: find an exact word; fact: find the words that answer a question; mixed: both, taking turns. */
export type TargetType = 'word' | 'fact' | 'mixed';
export const TARGET_TYPES: { id: TargetType; label: string }[] = [
  { id: 'word', label: 'Exact word' },
  { id: 'fact', label: 'Fact' },
  { id: 'mixed', label: 'Mixed' },
];
export const LENGTH_LABELS: Record<PassageLength, string> = { short: 'Short', medium: 'Medium', long: 'Long' };
export const ROUND_COUNTS = [5, 10, 15] as const;
/** Seconds per round; 0 = no limit. */
export const TIME_LIMITS = [0, 10, 20, 30] as const;

export interface TextHunterSettings {
  target: TargetType;
  length: PassageLength;
  rounds: number;
  timeLimitSec: number;
}

export const DEFAULT_SETTINGS: TextHunterSettings = {
  target: 'mixed',
  length: 'short',
  rounds: 10,
  timeLimitSec: 20,
};

export function normalizeSettings(raw: unknown): TextHunterSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rounds = Number(r.rounds);
  const limit = Number(r.timeLimitSec);
  return {
    target: TARGET_TYPES.some((t) => t.id === r.target) ? (r.target as TargetType) : DEFAULT_SETTINGS.target,
    length: PASSAGE_LENGTHS.includes(r.length as PassageLength) ? (r.length as PassageLength) : DEFAULT_SETTINGS.length,
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
    timeLimitSec: r.timeLimitSec !== undefined && (TIME_LIMITS as readonly number[]).includes(limit) ? limit : DEFAULT_SETTINGS.timeLimitSec,
  };
}

export const targetLabel = (t: TargetType) => TARGET_TYPES.find((x) => x.id === t)?.label ?? t;
export const limitLabel = (s: number) => (s === 0 ? 'No limit' : `${s} s`);

export function describeSettings(s: TextHunterSettings): string {
  return `${targetLabel(s.target).toLowerCase()} · ${s.length} · ${s.rounds} rounds · ${s.timeLimitSec ? `${s.timeLimitSec} s` : 'no limit'}`;
}
