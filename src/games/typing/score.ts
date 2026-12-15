import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { TypingSettings } from './settings';

/** Per keystroke typed (a romaji or pinyin letter, a digit, a letter, a space). */
export const POINTS_PER_KEY = 1;
/** Extra per keystroke of every item typed with no mistake. */
export const CLEAN_BONUS_PER_KEY = 1;
/** Per wrong key press. */
export const MISTAKE_PENALTY = 3;

export interface TypingScoreInput {
  keys: number;
  cleanItems: number;
  cleanKeys: number;
  misses: number;
}

/** Scales a round of any length to a minute. */
export const perMinuteFactor = (s: TypingSettings) => Math.round((60 / s.durationSec) * 100) / 100;

export function computeScore(settings: TypingSettings, input: TypingScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Keystrokes', detail: `${input.keys} × ${POINTS_PER_KEY}`, points: input.keys * POINTS_PER_KEY }];
  if (input.cleanKeys > 0) {
    parts.push({
      label: 'No-mistake items',
      detail: `${input.cleanItems} ${input.cleanItems === 1 ? 'item' : 'items'}, +${CLEAN_BONUS_PER_KEY} per keystroke`,
      points: input.cleanKeys * CLEAN_BONUS_PER_KEY,
    });
  }
  if (input.misses > 0) parts.push({ label: 'Mistakes', detail: `${input.misses} × −${MISTAKE_PENALTY}`, points: -input.misses * MISTAKE_PENALTY });
  const mult = perMinuteFactor(settings);
  return buildScore(parts, mult !== 1 ? { label: `per minute (${settings.durationSec} s round)`, value: mult } : undefined);
}

export function score(settings: TypingSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { keys: n('keys'), cleanItems: n('cleanItems'), cleanKeys: n('cleanKeys'), misses: n('misses') });
}

export function scoringRules(s: TypingSettings): string[] {
  const cjk = s.lang === 'chinese' || s.lang === 'japanese';
  return [
    `Each keystroke earns ${POINTS_PER_KEY} point${cjk ? ` (counted by the ${s.lang === 'chinese' ? 'pinyin' : 'romaji'} spelling, so typing the characters with an IME scores the same)` : ''}.`,
    `No-mistake bonus: an item typed with no wrong key earns +${CLEAN_BONUS_PER_KEY} more per keystroke.`,
    `Each wrong key costs ${MISTAKE_PENALTY} points and is not taken: type the right key to go on. The score never goes below 0.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${perMinuteFactor(s)}). WPM counts 5 keystrokes as a word.`,
  ];
}
