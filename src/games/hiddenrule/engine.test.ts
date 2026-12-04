import { describe, expect, it } from 'vitest';
import { attributesIn, buildDeck, cardText, createGame, currentCard, drawTarget, isDone, keyCards, keyFor, ruleTimeline, sortCard, summarize, type Attribute, type HiddenRuleState } from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so decks are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sorts the current card by a rule (right if that rule is in force). */
const by = (s: HiddenRuleState, rule: Attribute, rng = seeded(99)) => sortCard(s, keyFor(currentCard(s)!, rule), 500, rng);

describe('cards', () => {
  it('has key cards that differ in every way', () => {
    expect(keyCards(3)).toEqual([
      { color: 0, shape: 0, count: 1 },
      { color: 1, shape: 1, count: 2 },
      { color: 2, shape: 2, count: 3 },
      { color: 3, shape: 3, count: 4 },
    ]);
    expect(keyCards(2).every((k) => k.count === 1)).toBe(true);
  });
  it('deals cards that point to a different key under every rule, never twice the same in a row', () => {
    for (const attributes of [2, 3] as const) {
      const deck = buildDeck(500, attributes, seeded(attributes));
      for (const [i, c] of deck.entries()) {
        const keys = attributesIn(attributes).map((r) => keyFor(c, r));
        expect(new Set(keys).size).toBe(keys.length);
        if (attributes === 2) expect(c.count).toBe(1);
        const p = deck[i - 1];
        if (p) expect(p.color === c.color && p.shape === c.shape && p.count === c.count).toBe(false);
      }
      // Every color, shape and count turns up.
      expect(new Set(deck.map((c) => c.color)).size).toBe(4);
      expect(new Set(deck.map((c) => c.count)).size).toBe(attributes === 3 ? 4 : 1);
    }
  });
  it('reads as text', () => {
    expect(cardText({ color: 2, shape: 1, count: 3 })).toBe('3 amber stars');
    expect(cardText({ color: 0, shape: 3, count: 1 })).toBe('1 red circle');
    expect(cardText({ color: 3, shape: 2, count: 4 })).toBe('4 blue crosses');
  });
});

describe('sortCard', () => {
  it('needs a run of the setting give or take one, drawn afresh for each rule', () => {
    const rng = seeded(11);
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) seen.add(drawTarget(8, rng));
    expect([...seen].sort()).toEqual([7, 8, 9]);
  });
  it('changes the rule after its run of right sorts in a row, to a different rule', () => {
    let s = createGame(normalizeSettings({ cards: 64, switchAfter: 5, attributes: 3 }), seeded(1));
    const first = s.rule;
    const target = s.target;
    expect(target).toBeGreaterThanOrEqual(4);
    expect(target).toBeLessThanOrEqual(6);
    for (let i = 0; i < target - 1; i++) {
      const r = by(s, s.rule);
      expect(r.sort?.correct).toBe(true);
      expect(r.ruleChanged).toBe(false);
      s = r.state;
    }
    expect(s.run).toBe(target - 1);
    const fifth = by(s, s.rule);
    expect(fifth.ruleChanged).toBe(true);
    expect(fifth.sort?.categoryDone).toBe(true);
    s = fifth.state;
    expect(s.rule).not.toBe(first);
    expect(s.prevRule).toBe(first);
    expect(s.run).toBe(0);
  });
  it('marks going on with the old rule after a "wrong" as perseverative, but not the first wrong after a change', () => {
    let s = createGame(normalizeSettings({ cards: 48, switchAfter: 5, attributes: 3 }), seeded(2));
    // A wrong sort before any change is never perseverative.
    const other = attributesIn(3).find((a) => a !== s.rule)!;
    const early = by(s, other);
    expect(early.sort).toMatchObject({ correct: false, perseverative: false });
    s = early.state;
    while (s.prevRule == null) s = by(s, s.rule).state;
    const old = s.prevRule!;
    // The first wrong after the change is how you find out: not perseverative.
    const discovery = by(s, old);
    expect(discovery.sort).toMatchObject({ correct: false, perseverative: false });
    s = discovery.state;
    const persev = by(s, old);
    expect(persev.sort).toMatchObject({ correct: false, perseverative: true });
    s = persev.state;
    const third = attributesIn(3).find((a) => a !== s.rule && a !== old)!;
    expect(by(s, third).sort).toMatchObject({ correct: false, perseverative: false });
    // With 3 rules one key matches nothing.
    const card = currentCard(s)!;
    const nothing = [0, 1, 2, 3].find((k) => !attributesIn(3).some((r) => keyFor(card, r) === k))!;
    expect(sortCard(s, nothing, 100).sort).toMatchObject({ correct: false, perseverative: false });
  });
  it('alternates between color and shape with two rules, and stops at the end of the deck', () => {
    let s = createGame(normalizeSettings({ cards: 32, switchAfter: 5, attributes: 2 }), seeded(3));
    const rules: Attribute[] = [];
    while (!isDone(s)) {
      if (rules.at(-1) !== s.rule) rules.push(s.rule);
      s = by(s, s.rule).state;
    }
    // 32 cards, a change after every 4–6.
    expect(rules.length).toBeGreaterThanOrEqual(6);
    expect(rules.length).toBeLessThanOrEqual(9);
    rules.forEach((r, i) => i > 0 && expect(r).not.toBe(rules[i - 1]));
    expect(sortCard(s, 0, 1).sort).toBeUndefined();
    expect(sortCard(createGame(normalizeSettings({}), seeded(4)), 4, 1).sort).toBeUndefined();
  });
});

describe('summarize and timeline', () => {
  it('counts sorts, rules worked out, old-rule errors and cards to the first rule', () => {
    let s = createGame(normalizeSettings({ cards: 32, switchAfter: 5, attributes: 3 }), seeded(5));
    const firstRule = s.rule;
    const wrongRule = attributesIn(3).find((a) => a !== s.rule)!;
    const target = s.target;
    s = by(s, wrongRule).state; // 1 wrong
    for (let i = 0; i < target; i++) s = by(s, s.rule).state; // rule 1 found at card target + 1
    const second = s.rule;
    s = by(s, s.prevRule!).state; // the first wrong after the change: not perseverative
    s = by(s, s.prevRule!).state; // perseverative
    s = by(s, s.prevRule!).state; // perseverative
    for (let i = 0; i < 2; i++) s = by(s, s.rule).state;
    const n = target + 6;
    s.sorts = s.sorts.map((x, i) => ({ ...x, rtMs: 400 + i * 10 }));
    expect(summarize(s)).toEqual({
      sorted: n,
      correct: target + 2,
      wrong: 4,
      perseverative: 2,
      categories: 1,
      accuracy: Math.round(((target + 2) / n) * 100),
      toFirstCategory: target + 1,
      medianRtMs: 400 + ((n - 1) / 2) * 10,
    });
    expect(ruleTimeline(s)).toBe(`${firstRule} (1–${target + 1} ✓) → ${second} (${target + 2}–${n})`);
  });
  it('is empty before any sort', () => {
    const s = createGame(normalizeSettings({}), seeded(6));
    expect(summarize(s)).toMatchObject({ sorted: 0, accuracy: 0, toFirstCategory: 0, medianRtMs: 0 });
    expect(ruleTimeline(s)).toBe('');
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ cards: 10, switchAfter: 3, attributes: 4 })).toEqual({ cards: 48, switchAfter: 8, attributes: 3 });
    expect(normalizeSettings({ cards: '64', switchAfter: '5', attributes: '2' })).toEqual({ cards: 64, switchAfter: 5, attributes: 2 });
    expect(describeSettings(normalizeSettings(null))).toBe('48 cards · switch after ~8 · color, shape, count');
  });
});
