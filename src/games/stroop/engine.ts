import { mean, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { StroopSettings } from './settings';

/** Palette in the order colors are added as the color count grows. */
export const COLORS = [
  { id: 'red', label: 'Red' },
  { id: 'blue', label: 'Blue' },
  { id: 'green', label: 'Green' },
  { id: 'yellow', label: 'Yellow' },
  { id: 'purple', label: 'Purple' },
  { id: 'orange', label: 'Orange' },
] as const;

export type ColorId = (typeof COLORS)[number]['id'];

export interface Trial {
  /** The color named by the word. */
  word: ColorId;
  /** The color the word is printed in: the correct answer. */
  ink: ColorId;
}

export interface Answer {
  picked: ColorId;
  correct: boolean;
  congruent: boolean;
  rtMs: number;
}

export interface StroopState {
  palette: ColorId[];
  trials: Trial[];
  answers: Answer[];
}

export type AnswerOutcome = 'correct' | 'wrong' | 'done' | 'ignored';

export const isCongruent = (t: Trial) => t.word === t.ink;

export function colorLabel(id: ColorId): string {
  return COLORS.find((c) => c.id === id)?.label ?? id;
}

/**
 * Builds the trial list: exactly round(trials × mismatch%) trials have a word that differs from its ink,
 * in random order. The same word/ink pair never appears twice in a row.
 */
export function buildTrials(settings: StroopSettings, rng: Rng = Math.random): Trial[] {
  const palette = COLORS.slice(0, settings.colors).map((c) => c.id);
  const mismatches = Math.round((settings.trials * settings.mismatchPct) / 100);
  const flags = shuffle(
    Array.from({ length: settings.trials }, (_, i) => i < mismatches),
    rng,
  );
  const trials: Trial[] = [];
  for (const mismatch of flags) {
    const prev = trials.at(-1);
    let trial: Trial;
    do {
      const word = palette[randomInt(palette.length, rng)];
      let ink = word;
      if (mismatch) {
        const others = palette.filter((c) => c !== word);
        ink = others[randomInt(others.length, rng)];
      }
      trial = { word, ink };
    } while (prev && prev.word === trial.word && prev.ink === trial.ink);
    trials.push(trial);
  }
  return trials;
}

export function createGame(settings: StroopSettings, rng: Rng = Math.random): StroopState {
  return {
    palette: COLORS.slice(0, settings.colors).map((c) => c.id),
    trials: buildTrials(settings, rng),
    answers: [],
  };
}

export function currentTrial(state: StroopState): Trial | undefined {
  return state.trials[state.answers.length];
}

export function isDone(state: StroopState): boolean {
  return state.answers.length >= state.trials.length;
}

/** Records an answer for the current trial and moves on; right or wrong, every trial is answered once. */
export function answer(
  state: StroopState,
  picked: ColorId,
  rtMs: number,
): { state: StroopState; outcome: AnswerOutcome; trial?: Trial; answer?: Answer } {
  const trial = currentTrial(state);
  if (!trial || !state.palette.includes(picked)) return { state, outcome: 'ignored' };
  const a: Answer = { picked, correct: picked === trial.ink, congruent: isCongruent(trial), rtMs: Math.max(0, Math.round(rtMs)) };
  const next = { ...state, answers: [...state.answers, a] };
  const outcome: AnswerOutcome = isDone(next) ? 'done' : a.correct ? 'correct' : 'wrong';
  return { state: next, outcome, trial, answer: a };
}

export interface StroopSummary {
  answered: number;
  correct: number;
  errors: number;
  /** Percent of answered trials that were right. */
  accuracy: number;
  /** Mean reaction time of correct answers, ms. */
  meanRtMs: number;
  /** Mean RT of correct answers where word and ink matched / differed; null when there are none. */
  congruentRtMs: number | null;
  incongruentRtMs: number | null;
  /** Extra time taken on mismatched trials (incongruent − congruent), ms; null when either side is missing. */
  interferenceMs: number | null;
}

export function summarize(answers: readonly Answer[]): StroopSummary {
  const correct = answers.filter((a) => a.correct);
  const avg = (list: Answer[]) => (list.length ? Math.round(mean(list.map((a) => a.rtMs))) : null);
  const congruentRtMs = avg(correct.filter((a) => a.congruent));
  const incongruentRtMs = avg(correct.filter((a) => !a.congruent));
  return {
    answered: answers.length,
    correct: correct.length,
    errors: answers.length - correct.length,
    accuracy: answers.length ? round((correct.length / answers.length) * 100) : 0,
    meanRtMs: avg(correct) ?? 0,
    congruentRtMs,
    incongruentRtMs,
    interferenceMs: congruentRtMs != null && incongruentRtMs != null ? incongruentRtMs - congruentRtMs : null,
  };
}
