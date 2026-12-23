import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { WordListSettings } from './settings';

export const POINTS_PER_WORD = 10;
export const INTRUSION_PENALTY = 10;
export const TIME_MULTIPLIER: Record<number, number> = { 1000: 1.2, 2000: 1, 3000: 0.9 };
/** Unrelated words have no topics to hang them on. */
export const UNRELATED_MULTIPLIER = 1.15;
/** The delay makes you hold the list past what you can keep in mind at once. */
export const DELAY_MULTIPLIER = 1.1;

export function roundMultiplier(s: WordListSettings): number {
  return Math.round((TIME_MULTIPLIER[s.wordMs] ?? 1) * (s.kind === 'unrelated' ? UNRELATED_MULTIPLIER : 1) * (s.delay ? DELAY_MULTIPLIER : 1) * 100) / 100;
}

function label(s: WordListSettings): string {
  return [s.wordMs !== 2000 && `${s.wordMs / 1000} s per word ×${TIME_MULTIPLIER[s.wordMs]}`, s.kind === 'unrelated' && `unrelated ×${UNRELATED_MULTIPLIER}`, s.delay && `delay ×${DELAY_MULTIPLIER}`].filter(Boolean).join(' · ');
}

export function computeScore(settings: WordListSettings, input: { recalled: number; intrusions: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Words recalled', detail: `${input.recalled} over all tries × ${POINTS_PER_WORD}`, points: input.recalled * POINTS_PER_WORD }];
  if (input.intrusions > 0) parts.push({ label: 'Words not on the list', detail: `${input.intrusions} × −${INTRUSION_PENALTY}`, points: -input.intrusions * INTRUSION_PENALTY });
  const m = roundMultiplier(settings);
  return buildScore(parts, m !== 1 ? { label: label(settings), value: m } : undefined);
}

export function score(settings: WordListSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { recalled: n('recalled'), intrusions: n('intrusions') });
}

export function scoringRules(s: WordListSettings): string[] {
  return [
    `${POINTS_PER_WORD} points for each list word you recall, on every try.`,
    `−${INTRUSION_PENALTY} for each word that wasn’t on the list. Saying a word twice costs nothing. Small typos count when they can only mean one list word.`,
    `Time per word: 1 s ×1.2, 2 s ×1, 3 s ×0.9. Unrelated words ×${UNRELATED_MULTIPLIER}. Delay ×${DELAY_MULTIPLIER}. Yours: ×${roundMultiplier(s)}.`,
  ];
}
