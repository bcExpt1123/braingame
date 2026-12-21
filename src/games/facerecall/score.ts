import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { similarityOf, type FaceRecallSettings, type SimilarityId } from './settings';

/** Points per right pick grow with the lineup: 20 × (faces − 1), so 60 / 100 / 160 for 4 / 6 / 9 faces. */
export const POINTS_PER_OTHER_FACE = 20;
export const SIMILARITY_MULTIPLIER: Record<SimilarityId, number> = { low: 1, medium: 1.3, high: 1.6 };
export const DELAY_MULTIPLIER: Record<number, number> = { 1000: 1, 3000: 1.1, 6000: 1.2 };

export const pointsPerPick = (s: FaceRecallSettings) => POINTS_PER_OTHER_FACE * (s.lineup - 1);

export function difficultyMultiplier(s: FaceRecallSettings): number {
  return Math.round(SIMILARITY_MULTIPLIER[s.similarity] * (DELAY_MULTIPLIER[s.delayMs] ?? 1) * 100) / 100;
}

export function computeScore(settings: FaceRecallSettings, input: { correct: number }): ScoreBreakdown {
  const per = pointsPerPick(settings);
  const correct = Math.max(0, Math.floor(input.correct));
  const mult = difficultyMultiplier(settings);
  return buildScore(
    [{ label: 'Right picks', detail: `${correct} × ${per}`, points: correct * per }],
    mult !== 1 ? { label: 'Similarity × wait', value: mult } : undefined,
  );
}

export function score(settings: FaceRecallSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, { correct: Number(outcome.stats.correct ?? 0) || 0 });
}

export function scoringRules(s: FaceRecallSettings): string[] {
  return [
    `${POINTS_PER_OTHER_FACE} × (faces in the lineup − 1) per right pick: 60 for 4 faces, 100 for 6, 160 for 9 (this round: ${pointsPerPick(s)}). A wrong pick scores nothing.`,
    `Similarity multiplier: low ×${SIMILARITY_MULTIPLIER.low}, medium ×${SIMILARITY_MULTIPLIER.medium}, high ×${SIMILARITY_MULTIPLIER.high}. At high similarity each other face differs from the one you saw in only one feature.`,
    `Wait multiplier: 1 s ×${DELAY_MULTIPLIER[1000]}, 3 s ×${DELAY_MULTIPLIER[3000]}, 6 s ×${DELAY_MULTIPLIER[6000]}. Together this round: ×${difficultyMultiplier(s)} (${similarityOf(s.similarity).label.toLowerCase()} similarity, ${s.delayMs / 1000} s).`,
    'From round 3, a third of the lineups show every face from a slight angle and a third change a detail (glasses on or off, smile or not). Go by the face itself, not the pose.',
  ];
}
