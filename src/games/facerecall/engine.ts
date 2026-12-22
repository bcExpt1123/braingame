import { median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { similarityOf, type FaceRecallSettings } from './settings';

/**
 * A face is a set of identity features, each an index into that feature's list of looks.
 * Pose and details (head turn, glasses, smile) are not part of who it is: see View.
 */
export const FEATURES = {
  shape: 4,
  skin: 6,
  hair: 6,
  hairColor: 5,
  eyes: 4,
  brows: 4,
  nose: 4,
  mouth: 4,
} as const;
export type FeatureKey = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];
export type Face = Record<FeatureKey, number>;
export const FEATURE_LABEL: Record<FeatureKey, string> = {
  shape: 'face shape',
  skin: 'skin',
  hair: 'hair style',
  hairColor: 'hair color',
  eyes: 'eyes',
  brows: 'brows',
  nose: 'nose',
  mouth: 'mouth',
};

/** How a face is drawn: head turn (−1 left, 0 straight, 1 right) and two details. */
export interface View {
  turn: -1 | 0 | 1;
  glasses: boolean;
  smile: boolean;
}

/** none: the lineup looks like the study face; turn: drawn from a slight angle; detail: glasses or smile changed. */
export type Variation = 'none' | 'turn' | 'detail';
export const VARIATIONS: Variation[] = ['none', 'turn', 'detail'];

export interface Round {
  target: Face;
  studyView: View;
  /** Every face in the lineup is drawn with this view, so pose and details are never a clue. */
  lineupView: View;
  variation: Variation;
  lineup: Face[];
  /** Index of the target in the lineup. */
  answer: number;
}

export interface Pick {
  round: number;
  picked: number;
  answer: number;
  correct: boolean;
  variation: Variation;
  rtMs: number;
}

export interface FaceRecallState {
  rounds: Round[];
  picks: Pick[];
  over: boolean;
}

export const faceKey = (f: Face) => FEATURE_KEYS.map((k) => f[k]).join('');

export function randomFace(rng: Rng = Math.random): Face {
  const f = {} as Face;
  for (const k of FEATURE_KEYS) f[k] = randomInt(FEATURES[k], rng);
  return f;
}

/** The target with exactly `changed` identity features swapped for other looks. */
export function variantOf(target: Face, changed: number, rng: Rng = Math.random): Face {
  const keys = shuffle(FEATURE_KEYS, rng).slice(0, Math.min(changed, FEATURE_KEYS.length));
  const f = { ...target };
  for (const k of keys) f[k] = (target[k] + 1 + randomInt(FEATURES[k] - 1, rng)) % FEATURES[k];
  return f;
}

/** Distinct look-alikes: each differs from the target in exactly `changed` features. */
export function buildLineup(target: Face, size: number, changed: number, rng: Rng = Math.random): Face[] {
  const seen = new Set([faceKey(target)]);
  const out: Face[] = [];
  for (let tries = 0; out.length < size - 1 && tries < 1000; tries++) {
    const f = variantOf(target, changed, rng);
    const key = faceKey(f);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

export function differences(a: Face, b: Face): FeatureKey[] {
  return FEATURE_KEYS.filter((k) => a[k] !== b[k]);
}

function lineupViewFor(study: View, variation: Variation, rng: Rng): View {
  if (variation === 'turn') return { ...study, turn: rng() < 0.5 ? -1 : 1 };
  if (variation === 'detail') return rng() < 0.5 ? { ...study, glasses: !study.glasses } : { ...study, smile: !study.smile };
  return study;
}

/** The first two rounds are always plain; after that a third each are plain, turned and changed-detail, in random order. */
export function variationsFor(rounds: number, rng: Rng = Math.random): Variation[] {
  const rest = Array.from({ length: Math.max(0, rounds - 2) }, (_, i) => VARIATIONS[i % VARIATIONS.length]);
  return [...Array<Variation>(Math.min(2, rounds)).fill('none'), ...shuffle(rest, rng)];
}

export function buildRound(settings: FaceRecallSettings, variation: Variation, rng: Rng = Math.random): Round {
  const target = randomFace(rng);
  const studyView: View = { turn: 0, glasses: rng() < 0.3, smile: rng() < 0.5 };
  const others = buildLineup(target, settings.lineup, similarityOf(settings.similarity).changed, rng);
  const answer = randomInt(others.length + 1, rng);
  const lineup = [...others.slice(0, answer), target, ...others.slice(answer)];
  return { target, studyView, lineupView: lineupViewFor(studyView, variation, rng), variation, lineup, answer };
}

export function createGame(settings: FaceRecallSettings, rng: Rng = Math.random): FaceRecallState {
  return { rounds: variationsFor(settings.rounds, rng).map((v) => buildRound(settings, v, rng)), picks: [], over: false };
}

export function currentRound(state: FaceRecallState): Round | undefined {
  return state.rounds[state.picks.length];
}

export function pick(state: FaceRecallState, index: number, rtMs: number): { state: FaceRecallState; pick?: Pick } {
  const round = currentRound(state);
  if (state.over || !round || !Number.isInteger(index) || index < 0 || index >= round.lineup.length) return { state };
  const p: Pick = {
    round: state.picks.length + 1,
    picked: index,
    answer: round.answer,
    correct: index === round.answer,
    variation: round.variation,
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  const picks = [...state.picks, p];
  return { state: { ...state, picks, over: picks.length >= state.rounds.length }, pick: p };
}

export interface FaceRecallSummary {
  rounds: number;
  correct: number;
  accuracy: number;
  medianRtMs: number;
  /** Right / shown for each variation, e.g. "3/4". */
  byVariation: Record<Variation, string>;
  bestStreak: number;
}

export function summarize(picks: readonly Pick[]): FaceRecallSummary {
  const correct = picks.filter((p) => p.correct).length;
  const byVariation = {} as Record<Variation, string>;
  for (const v of VARIATIONS) {
    const of = picks.filter((p) => p.variation === v);
    byVariation[v] = of.length ? `${of.filter((p) => p.correct).length}/${of.length}` : '—';
  }
  let streak = 0;
  let bestStreak = 0;
  for (const p of picks) {
    streak = p.correct ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  return {
    rounds: picks.length,
    correct,
    accuracy: picks.length ? Math.round((correct / picks.length) * 100) : 0,
    medianRtMs: Math.round(median(picks.filter((p) => p.correct).map((p) => p.rtMs))),
    byVariation,
    bestStreak,
  };
}

export const VARIATION_TEXT: Record<Variation, string> = { none: 'same view', turn: 'turned', detail: 'detail changed' };

export function viewText(v: View): string {
  const parts = [v.turn ? `turned ${v.turn < 0 ? 'left' : 'right'}` : 'straight'];
  if (v.glasses) parts.push('glasses');
  parts.push(v.smile ? 'smiling' : 'neutral');
  return parts.join(', ');
}
