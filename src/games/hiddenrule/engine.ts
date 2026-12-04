import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { AttributeCount, HiddenRuleSettings } from './settings';

export type Attribute = 'color' | 'shape' | 'count';
export const ATTRIBUTES: readonly Attribute[] = ['color', 'shape', 'count'];

export const COLOR_NAMES = ['red', 'green', 'amber', 'blue'] as const;
export const SHAPE_NAMES = ['triangle', 'star', 'cross', 'circle'] as const;
const SHAPE_PLURALS = ['triangles', 'stars', 'crosses', 'circles'] as const;

/** A card: index 0–3 into the colors and shapes, and how many symbols it shows (1–4). */
export interface Card {
  color: number;
  shape: number;
  count: number;
}

/** Key card i is color i, shape i, and shows i + 1 symbols (just one when count is not in play). */
export function keyCards(attributes: AttributeCount): Card[] {
  return [0, 1, 2, 3].map((i) => ({ color: i, shape: i, count: attributes === 3 ? i + 1 : 1 }));
}

/** The key card a card belongs under by the given rule. */
export function keyFor(card: Card, rule: Attribute): number {
  return rule === 'count' ? card.count - 1 : card[rule];
}

export function attributesIn(n: AttributeCount): readonly Attribute[] {
  return n === 3 ? ATTRIBUTES : ATTRIBUTES.slice(0, 2);
}

/**
 * A deck where every card points to a different key under each rule in play, so right or wrong
 * always tells the rules apart. With three rules one key matches nothing.
 */
export function buildDeck(count: number, attributes: AttributeCount, rng: Rng = Math.random): Card[] {
  const deck: Card[] = [];
  for (let i = 0; i < count; i++) {
    for (;;) {
      const [color, shape, n] = shuffle([0, 1, 2, 3], rng);
      const card: Card = { color, shape, count: attributes === 3 ? n + 1 : 1 };
      const prev = deck[i - 1];
      // Never the very same card twice in a row.
      if (!prev || prev.color !== card.color || prev.shape !== card.shape || prev.count !== card.count) {
        deck.push(card);
        break;
      }
    }
  }
  return deck;
}

/** The run a rule needs varies by up to this much around the setting, so counting can't tell exactly when it changes. */
export const RUN_SPREAD = 1;

/** Right sorts in a row the next rule needs: the setting, give or take {@link RUN_SPREAD}. */
export function drawTarget(switchAfter: number, rng: Rng = Math.random): number {
  return switchAfter - RUN_SPREAD + randomInt(RUN_SPREAD * 2 + 1, rng);
}

export interface Sort {
  /** Key card chosen, 0–3. */
  key: number;
  /** The rule in force for this card. */
  rule: Attribute;
  correct: boolean;
  /**
   * Wrong, and the card went where the previous rule would have put it, after already being told
   * "wrong" under the new rule. The first wrong sort after a change can't be avoided (it is how you
   * find out), so it never counts.
   */
  perseverative: boolean;
  /** This sort completed a run of right answers, so the rule changes after it. */
  categoryDone: boolean;
  rtMs: number;
}

export interface HiddenRuleState {
  attributes: AttributeCount;
  switchAfter: number;
  deck: Card[];
  sorts: Sort[];
  rule: Attribute;
  /** The rule before the last change, or null before the first change. */
  prevRule: Attribute | null;
  /** Right sorts in a row under the current rule. */
  run: number;
  /** Right sorts in a row this rule needs before it changes. */
  target: number;
  /** Wrong sorts since the rule last changed. */
  wrongSinceChange: number;
}

export function createGame(settings: HiddenRuleSettings, rng: Rng = Math.random): HiddenRuleState {
  const attrs = attributesIn(settings.attributes);
  return {
    attributes: settings.attributes,
    switchAfter: settings.switchAfter,
    deck: buildDeck(settings.cards, settings.attributes, rng),
    sorts: [],
    rule: attrs[randomInt(attrs.length, rng)],
    prevRule: null,
    run: 0,
    target: drawTarget(settings.switchAfter, rng),
    wrongSinceChange: 0,
  };
}

export function currentCard(state: HiddenRuleState): Card | undefined {
  return state.deck[state.sorts.length];
}

export function isDone(state: HiddenRuleState): boolean {
  return state.sorts.length >= state.deck.length;
}

/**
 * Puts the current card under a key card. After `target` right sorts in a row (about
 * `switchAfter`) the rule changes, without warning, to another rule in play.
 */
export function sortCard(state: HiddenRuleState, key: number, rtMs: number, rng: Rng = Math.random): { state: HiddenRuleState; sort?: Sort; ruleChanged?: boolean } {
  const card = currentCard(state);
  if (!card || key < 0 || key > 3) return { state };
  const correct = keyFor(card, state.rule) === key;
  const perseverative = !correct && state.prevRule != null && state.wrongSinceChange > 0 && keyFor(card, state.prevRule) === key;
  const run = correct ? state.run + 1 : 0;
  const categoryDone = run >= state.target;
  const sort: Sort = { key, rule: state.rule, correct, perseverative, categoryDone, rtMs: Math.max(0, Math.round(rtMs)) };
  let next: HiddenRuleState = { ...state, sorts: [...state.sorts, sort], run, wrongSinceChange: state.wrongSinceChange + (correct ? 0 : 1) };
  if (categoryDone) {
    const others = attributesIn(state.attributes).filter((a) => a !== state.rule);
    next = { ...next, prevRule: state.rule, rule: others[randomInt(others.length, rng)], run: 0, target: drawTarget(state.switchAfter, rng), wrongSinceChange: 0 };
  }
  return { state: next, sort, ruleChanged: categoryDone };
}

export interface HiddenRuleSummary {
  sorted: number;
  correct: number;
  wrong: number;
  perseverative: number;
  /** Rules worked out: runs of right sorts that ended in a change. */
  categories: number;
  accuracy: number;
  /** Cards it took to finish the first rule (0 if never). */
  toFirstCategory: number;
  medianRtMs: number;
}

export function summarize(state: HiddenRuleState): HiddenRuleSummary {
  const s = state.sorts;
  const correct = s.filter((x) => x.correct).length;
  const first = s.findIndex((x) => x.categoryDone);
  return {
    sorted: s.length,
    correct,
    wrong: s.length - correct,
    perseverative: s.filter((x) => x.perseverative).length,
    categories: s.filter((x) => x.categoryDone).length,
    accuracy: s.length ? round((correct / s.length) * 100) : 0,
    toFirstCategory: first >= 0 ? first + 1 : 0,
    medianRtMs: Math.round(median(s.map((x) => x.rtMs))),
  };
}

/** "3 amber stars" for the log and screen readers. */
export function cardText(c: Card): string {
  return `${c.count} ${COLOR_NAMES[c.color]} ${(c.count === 1 ? SHAPE_NAMES : SHAPE_PLURALS)[c.shape]}`;
}

/** "color (cards 1–9) → shape (10–17 ✓) …": each rule in turn, which cards it covered, ✓ when worked out. */
export function ruleTimeline(state: HiddenRuleState): string {
  const parts: string[] = [];
  let start = 0;
  state.sorts.forEach((s, i) => {
    const last = i === state.sorts.length - 1;
    if (s.categoryDone || last || state.sorts[i + 1].rule !== s.rule) {
      parts.push(`${s.rule} (${start + 1}–${i + 1}${s.categoryDone ? ' ✓' : ''})`);
      start = i + 1;
    }
  });
  return parts.join(' → ');
}
