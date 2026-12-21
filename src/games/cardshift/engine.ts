import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { REVERSAL_SHARE, switchShare, type CardShiftSettings } from './settings';

export type Rule = 'shape' | 'color' | 'count';
export const RULES: readonly Rule[] = ['shape', 'color', 'count'];

export const SHAPE_NAMES = ['circle', 'square', 'triangle', 'diamond'] as const;
const SHAPE_PLURALS = ['circles', 'squares', 'triangles', 'diamonds'] as const;
export const COLOR_NAMES = ['blue', 'orange', 'green', 'purple'] as const;

/** A card: index 0–3 into the shapes and colors, and how many symbols it shows (1–4). */
export interface Card {
  shape: number;
  color: number;
  count: number;
}

/** Pile i is shape i, color i, and shows i + 1 symbols. */
export const PILES: readonly Card[] = [0, 1, 2, 3].map((i) => ({ shape: i, color: i, count: i + 1 }));

/** The pile that matches the card by the rule. */
export function matchPile(card: Card, rule: Rule): number {
  return rule === 'count' ? card.count - 1 : card[rule];
}

/** Where the card goes: the matching pile, or with the rule reversed the pile opposite it (1 ↔ 4, 2 ↔ 3). */
export function targetPile(card: Card, rule: Rule, reversed: boolean): number {
  const m = matchPile(card, rule);
  return reversed ? 3 - m : m;
}

/**
 * A card whose shape, color and count each point to a different pile, so every rule gives a
 * different answer and the cue really has to be read. Never the very same card twice in a row.
 */
export function drawCard(prev: Card | undefined, rng: Rng = Math.random): Card {
  for (;;) {
    const [shape, color, n] = shuffle([0, 1, 2, 3], rng);
    const card = { shape, color, count: n + 1 };
    if (!prev || prev.shape !== card.shape || prev.color !== card.color || prev.count !== card.count) return card;
  }
}

/** One card to sort and the cue shown with it. */
export interface Trial {
  card: Card;
  rule: Rule;
  reversed: boolean;
  /** The rule differs from the card before (never true for the first card). */
  switched: boolean;
}

/** `count` true values placed at random among `length`. */
function spread(length: number, count: number, rng: Rng): boolean[] {
  return shuffle(
    Array.from({ length }, (_, i) => i < count),
    rng,
  );
}

/**
 * The cards and cues for a game. Exactly the set share of cards after the first switch rule
 * (to one of the other two, at random); with reversals on, a quarter of the cards (never the
 * first) are reversed, placed at random.
 */
export function buildTrials(settings: CardShiftSettings, rng: Rng = Math.random): Trial[] {
  const n = settings.trials;
  const switches = spread(n - 1, Math.round((n - 1) * switchShare(settings.switchRate)), rng);
  const reversals = settings.reversals ? spread(n - 1, Math.round(n * REVERSAL_SHARE), rng) : [];
  const trials: Trial[] = [];
  let rule = RULES[randomInt(RULES.length, rng)];
  for (let i = 0; i < n; i++) {
    const switched = i > 0 && switches[i - 1];
    if (switched) {
      const others = RULES.filter((r) => r !== rule);
      rule = others[randomInt(others.length, rng)];
    }
    trials.push({ card: drawCard(trials[i - 1]?.card, rng), rule, reversed: i > 0 && !!reversals[i - 1], switched });
  }
  return trials;
}

/* ---------- answers ---------- */

/** Points for a right answer: the base, plus a speed bonus that runs out at {@link BONUS_ZERO_MS}. */
export const BONUS_MAX = 10;
export const BONUS_ZERO_MS = 2500;

/** 10 at 0 ms, falling evenly to 0 at 2.5 s. */
export function speedBonus(rtMs: number): number {
  return Math.max(0, Math.round(BONUS_MAX * (1 - rtMs / BONUS_ZERO_MS)));
}

export interface Answer {
  /** Pile chosen, or null for no answer in time. */
  pile: number | null;
  correct: boolean;
  rtMs: number | null;
  bonus: number;
}

export interface CardShiftState {
  trials: Trial[];
  answers: Answer[];
}

export function createGame(settings: CardShiftSettings, rng: Rng = Math.random): CardShiftState {
  return { trials: buildTrials(settings, rng), answers: [] };
}

export function currentTrial(state: CardShiftState): Trial | undefined {
  return state.trials[state.answers.length];
}

/** Sorts the current card onto a pile, or (pile null) records that time ran out. */
export function answer(state: CardShiftState, pile: number | null, rtMs: number | null): { state: CardShiftState; answer?: Answer } {
  const trial = currentTrial(state);
  if (!trial || (pile != null && (pile < 0 || pile > 3))) return { state };
  const correct = pile != null && pile === targetPile(trial.card, trial.rule, trial.reversed);
  const rt = rtMs == null ? null : Math.max(0, Math.round(rtMs));
  const a: Answer = { pile, correct, rtMs: pile == null ? null : rt, bonus: correct && rt != null ? speedBonus(rt) : 0 };
  return { state: { ...state, answers: [...state.answers, a] }, answer: a };
}

/* ---------- summary ---------- */

export interface CardShiftSummary {
  sorted: number;
  correct: number;
  wrong: number;
  missed: number;
  accuracy: number;
  medianRtMs: number;
  speedBonus: number;
  /** Accuracy on cards whose cue had just switched, and on cards that kept the cue. */
  switchAccuracy: number | null;
  repeatAccuracy: number | null;
  /** Median right-answer time after a switch minus after a repeat (the switch cost), or null without both. */
  switchCostMs: number | null;
  /** Accuracy on reversed cards and on normal ones. */
  reversedAccuracy: number | null;
  normalAccuracy: number | null;
  /** Wrong answers on reversed cards that went on the matching pile (forgot to reverse). */
  forgotReverse: number;
}

function pct(xs: readonly boolean[]): number | null {
  return xs.length ? round((xs.filter(Boolean).length / xs.length) * 100) : null;
}

export function summarize(state: CardShiftState): CardShiftSummary {
  const pairs = state.answers.map((a, i) => ({ a, t: state.trials[i] }));
  const correct = pairs.filter((p) => p.a.correct);
  const missed = pairs.filter((p) => p.a.pile == null).length;
  const rt = (ps: typeof pairs) => ps.filter((p) => p.a.correct && p.a.rtMs != null).map((p) => p.a.rtMs!);
  // The first card is neither a switch nor a repeat.
  const sw = pairs.filter((p, i) => i > 0 && p.t.switched);
  const rep = pairs.filter((p, i) => i > 0 && !p.t.switched);
  const swRt = rt(sw);
  const repRt = rt(rep);
  const rev = pairs.filter((p) => p.t.reversed);
  const norm = pairs.filter((p) => !p.t.reversed);
  return {
    sorted: pairs.length,
    correct: correct.length,
    wrong: pairs.length - correct.length - missed,
    missed,
    accuracy: pairs.length ? round((correct.length / pairs.length) * 100) : 0,
    medianRtMs: Math.round(median(rt(pairs))),
    speedBonus: pairs.reduce((s, p) => s + p.a.bonus, 0),
    switchAccuracy: pct(sw.map((p) => p.a.correct)),
    repeatAccuracy: pct(rep.map((p) => p.a.correct)),
    switchCostMs: swRt.length && repRt.length ? Math.round(median(swRt) - median(repRt)) : null,
    reversedAccuracy: rev.length ? pct(rev.map((p) => p.a.correct)) : null,
    normalAccuracy: pct(norm.map((p) => p.a.correct)),
    forgotReverse: rev.filter((p) => !p.a.correct && p.a.pile === matchPile(p.t.card, p.t.rule)).length,
  };
}

/** "3 orange triangles" for the log and screen readers. */
export function cardText(c: Card): string {
  return `${c.count} ${COLOR_NAMES[c.color]} ${(c.count === 1 ? SHAPE_NAMES : SHAPE_PLURALS)[c.shape]}`;
}
