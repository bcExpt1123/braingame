import { mean, median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { featureSetOf, GAP_MAX_MS, GAP_MIN_MS, switchOf, type CardRulesSettings } from './settings';

export const COLORS = ['red', 'blue', 'green', 'gold'] as const;
export const SHAPES = ['circle', 'square', 'triangle', 'star'] as const;
export const FILLS = ['solid', 'outline', 'striped'] as const;
export type Feature = 'color' | 'shape' | 'fill';
export const VALUES: Record<Feature, readonly string[]> = { color: COLORS, shape: SHAPES, fill: FILLS };

export interface Card {
  color: number;
  shape: number;
  fill: number;
}

export interface Rule {
  feature: Feature;
  value: number;
}

export interface Trial {
  card: Card;
  rule: Rule;
  /** First card under a new rule: the rule is shown first. */
  newRule: boolean;
  /** The card fits the rule: press. */
  match: boolean;
  /** A non-matching card that fits the previous rule: pressing it means the old rule stuck. */
  lure: boolean;
  gapMs: number;
}

export type TrialResult = 'hit' | 'miss' | 'false_alarm' | 'correct_rejection';
export interface Response {
  result: TrialResult;
  rtMs: number | null;
}

export interface CardRulesState {
  trials: Trial[];
  responses: Response[];
  /** Presses in the blank gap; tracked, worth nothing. */
  early: number;
}

/** Share of cards that fit the rule. */
export const MATCH_SHARE = 0.4;

export const fits = (card: Card, rule: Rule) => card[rule.feature] === rule.value;

export function ruleText(rule: Rule): string {
  const v = VALUES[rule.feature][rule.value];
  if (rule.feature === 'color') return `${v} cards`;
  if (rule.feature === 'shape') return `${v}s`;
  return v === 'outline' ? 'outlined cards' : `${v} cards`;
}

export function cardName(c: Card): string {
  return `${FILLS[c.fill]} ${COLORS[c.color]} ${SHAPES[c.shape]}`;
}

function otherValue(feature: Feature, not: number, rng: Rng): number {
  const n = VALUES[feature].length;
  return (not + 1 + randomInt(n - 1, rng)) % n;
}

/** The next rule: never the same as the last one, and when possible it moves to another feature more often than not. */
export function nextRule(features: readonly Feature[], prev: Rule | null, rng: Rng = Math.random): Rule {
  let feature = features[randomInt(features.length, rng)];
  if (prev && features.length > 1) {
    const others = features.filter((f) => f !== prev.feature);
    feature = rng() < 0.65 ? others[randomInt(others.length, rng)] : prev.feature;
  }
  const n = VALUES[feature].length;
  const value = prev && prev.feature === feature ? otherValue(feature, prev.value, rng) : randomInt(n, rng);
  return { feature, value };
}

function makeCard(rule: Rule, match: boolean, lureOf: Rule | null, rng: Rng): Card {
  const card: Card = { color: randomInt(COLORS.length, rng), shape: randomInt(SHAPES.length, rng), fill: randomInt(FILLS.length, rng) };
  if (lureOf) card[lureOf.feature] = lureOf.value;
  if (match) card[rule.feature] = rule.value;
  else if (card[rule.feature] === rule.value) card[rule.feature] = otherValue(rule.feature, rule.value, rng);
  return card;
}

/**
 * Rule blocks of a random length from the switch setting. Each block has round(length × 40%) matching cards (at least one),
 * shuffled. Half of the other cards in a block after the first fit the previous rule instead, to catch a rule that sticks.
 */
export function buildTrials(settings: CardRulesSettings, rng: Rng = Math.random): Trial[] {
  const { min, max } = switchOf(settings.switchEvery);
  const features = featureSetOf(settings.features).features;
  const trials: Trial[] = [];
  let prev: Rule | null = null;
  while (trials.length < settings.trials) {
    const rule = nextRule(features, prev, rng);
    let len = min + randomInt(max - min + 1, rng);
    const left = settings.trials - trials.length;
    // Don't leave a stub block at the end: fold it into this one.
    if (left - len < min) len = left;
    len = Math.min(len, left);
    const matches = Math.max(1, Math.round(len * MATCH_SHARE));
    const flags = shuffle(
      Array.from({ length: len }, (_, i) => i < matches),
      rng,
    );
    flags.forEach((match, i) => {
      const lure = !match && prev != null && rng() < 0.5;
      const card = makeCard(rule, match, lure ? prev : null, rng);
      trials.push({ card, rule, newRule: i === 0, match, lure: lure && fits(card, prev!), gapMs: GAP_MIN_MS + randomInt(GAP_MAX_MS - GAP_MIN_MS + 1, rng) });
    });
    prev = rule;
  }
  return trials;
}

export function createGame(settings: CardRulesSettings, rng: Rng = Math.random): CardRulesState {
  return { trials: buildTrials(settings, rng), responses: [], early: 0 };
}

export const currentTrial = (s: CardRulesState): Trial | undefined => s.trials[s.responses.length];
export const isDone = (s: CardRulesState) => s.responses.length >= s.trials.length;

function record(state: CardRulesState, response: Response) {
  const next = { ...state, responses: [...state.responses, response] };
  return { state: next, response, done: isDone(next) };
}

/** A press while a card is up. */
export function press(state: CardRulesState, rtMs: number) {
  const t = currentTrial(state);
  if (!t) return { state, response: undefined, done: true };
  return record(state, { result: t.match ? 'hit' : 'false_alarm', rtMs: Math.max(0, Math.round(rtMs)) });
}

/** The card's time ran out with no press. */
export function timeout(state: CardRulesState) {
  const t = currentTrial(state);
  if (!t) return { state, response: undefined, done: true };
  return record(state, { result: t.match ? 'miss' : 'correct_rejection', rtMs: null });
}

export function earlyPress(state: CardRulesState): CardRulesState {
  return isDone(state) ? state : { ...state, early: state.early + 1 };
}

export interface CardRulesSummary {
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  /** False presses on cards that fit the previous rule. */
  oldRulePresses: number;
  /** Percent of cards answered right (press or hold). */
  accuracy: number;
  rules: number;
  early: number;
  meanRtMs: number;
  medianRtMs: number;
}

export function summarize(state: CardRulesState): CardRulesSummary {
  const count = (r: TrialResult) => state.responses.filter((x) => x.result === r).length;
  const hits = count('hit');
  const correctRejections = count('correct_rejection');
  const rts = state.responses.filter((r) => r.result === 'hit').map((r) => r.rtMs ?? 0);
  const n = state.responses.length;
  return {
    hits,
    misses: count('miss'),
    falseAlarms: count('false_alarm'),
    correctRejections,
    oldRulePresses: state.responses.filter((r, i) => r.result === 'false_alarm' && state.trials[i].lure).length,
    accuracy: n ? round(((hits + correctRejections) / n) * 100) : 0,
    rules: state.trials.slice(0, Math.max(1, n)).filter((t) => t.newRule).length,
    early: state.early,
    meanRtMs: Math.round(mean(rts)),
    medianRtMs: Math.round(median(rts)),
  };
}
