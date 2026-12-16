import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  cardLabel,
  cardWithRelation,
  createGame,
  currentIndex,
  deal,
  expectedAnswer,
  isDone,
  optionsFor,
  relationCounts,
  relationOf,
  sameCard,
  summarize,
  trialCount,
  type CardBackState,
} from './engine';
import { describeSettings, normalizeSettings, type Dimension } from './settings';

const DIMS: Dimension[] = ['suit', 'rank', 'both'];

/** Answers every card, right unless `wrong(i)` says otherwise. */
function play(s: CardBackState, wrong: (i: number) => boolean = () => false) {
  while (!isDone(s)) {
    const i = currentIndex(s);
    const expected = expectedAnswer(s.dimension, relationOf(s.cards[i], s.cards[i - s.n]));
    const said = wrong(i) ? optionsFor(s.dimension).find((o) => o !== expected)! : expected;
    s = answer(s, said, 500 + i).state;
  }
  return s;
}

describe('relations and answers', () => {
  it('reads how two cards relate', () => {
    expect(relationOf({ rank: 3, suit: 1 }, { rank: 3, suit: 1 })).toBe('both');
    expect(relationOf({ rank: 3, suit: 1 }, { rank: 5, suit: 1 })).toBe('suit');
    expect(relationOf({ rank: 3, suit: 1 }, { rank: 3, suit: 2 })).toBe('rank');
    expect(relationOf({ rank: 3, suit: 1 }, { rank: 4, suit: 2 })).toBe('none');
  });
  it('maps a relation to the right answer for each dimension', () => {
    expect(expectedAnswer('suit', 'suit')).toBe('match');
    expect(expectedAnswer('suit', 'both')).toBe('match');
    expect(expectedAnswer('suit', 'rank')).toBe('none');
    expect(expectedAnswer('rank', 'rank')).toBe('match');
    expect(expectedAnswer('rank', 'suit')).toBe('none');
    expect(expectedAnswer('both', 'suit')).toBe('suit');
    expect(expectedAnswer('both', 'none')).toBe('none');
    expect(optionsFor('suit')).toEqual(['none', 'match']);
    expect(optionsFor('both')).toEqual(['none', 'suit', 'rank', 'both']);
  });
  it('builds a card with exactly the asked relation, and avoids repeating the card just before', () => {
    const rng = seededRng(11);
    const back = { rank: 7, suit: 2 };
    for (const r of ['both', 'suit', 'rank', 'none'] as const) {
      for (let k = 0; k < 50; k++) {
        const prev = { rank: 7, suit: k % 4 };
        const c = cardWithRelation(back, r, prev, rng);
        expect(relationOf(c, back)).toBe(r);
        if (r !== 'both') expect(sameCard(c, prev)).toBe(false);
      }
    }
  });
});

describe('deal', () => {
  it('splits the cards into exact shares that add up', () => {
    expect(relationCounts('suit', 30)).toEqual({ suit: 12, rank: 9, both: 0, none: 9 });
    expect(relationCounts('rank', 20)).toEqual({ rank: 8, suit: 6, both: 0, none: 6 });
    expect(relationCounts('both', 40)).toEqual({ suit: 10, rank: 10, both: 6, none: 14 });
    for (const d of DIMS) for (const t of [20, 30, 40]) {
      const c = relationCounts(d, t);
      expect(c.suit + c.rank + c.both + c.none).toBe(t);
    }
  });
  it('deals N + trials cards whose relation to the card N back follows the list', () => {
    for (const dimension of DIMS) {
      for (let n = 1; n <= 4; n++) {
        const settings = normalizeSettings({ n, dimension, trials: 30 });
        const { cards, relations } = deal(settings, seededRng(n * 7 + dimension.length));
        expect(cards).toHaveLength(n + 30);
        // The first N are all different.
        for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) expect(sameCard(cards[i], cards[j])).toBe(false);
        relations.forEach((r, k) => expect(relationOf(cards[n + k], cards[k])).toBe(r));
        const counts = relationCounts(dimension, 30);
        for (const r of ['suit', 'rank', 'both', 'none'] as const) expect(relations.filter((x) => x === r)).toHaveLength(counts[r]);
      }
    }
  });
});

describe('answer and summarize', () => {
  it('scores 10 × N per right answer and nothing for a wrong one', () => {
    let s = createGame(normalizeSettings({ n: 3, dimension: 'suit', trials: 20 }), seededRng(5));
    expect(currentIndex(s)).toBe(3);
    const i = currentIndex(s);
    const expected = expectedAnswer('suit', relationOf(s.cards[i], s.cards[i - 3]));
    const right = answer(s, expected, 812.6);
    expect(right.record).toMatchObject({ correct: true, rtMs: 813, points: 30 });
    const wrong = answer(s, expected === 'match' ? 'none' : 'match', 400);
    expect(wrong.record).toMatchObject({ correct: false, points: 0 });
    s = right.state;
    expect(s.answers).toHaveLength(1);
  });
  it('ignores answers the round does not offer and answers after the end', () => {
    const s = createGame(normalizeSettings({ dimension: 'rank', trials: 20 }), seededRng(2));
    expect(answer(s, 'suit', 100).record).toBeUndefined();
    const end = play(s);
    expect(isDone(end)).toBe(true);
    expect(answer(end, 'match', 100).record).toBeUndefined();
  });
  it('sums up a round, with lure errors in suit and rank rounds', () => {
    const s = createGame(normalizeSettings({ n: 2, dimension: 'suit', trials: 30 }), seededRng(9));
    // Get every card that shares only the rank (a lure) wrong.
    const end = play(s, (i) => relationOf(s.cards[i], s.cards[i - 2]) === 'rank');
    const sum = summarize(end);
    expect(sum).toMatchObject({ answered: 30, correct: 21, wrong: 9, accuracy: 70, lureErrors: 9 });
    expect(sum.byExpected.match).toEqual({ correct: 12, total: 12 });
    expect(sum.byExpected.none).toEqual({ correct: 9, total: 18 });
    expect(sum.medianRtMs).toBeGreaterThan(500);

    const four = summarize(play(createGame(normalizeSettings({ dimension: 'both', trials: 40 }), seededRng(4))));
    expect(four).toMatchObject({ correct: 40, bestStreak: 40, lureErrors: 0 });
    expect(four.byExpected).toEqual({
      suit: { correct: 10, total: 10 },
      rank: { correct: 10, total: 10 },
      both: { correct: 6, total: 6 },
      none: { correct: 14, total: 14 },
    });
    expect(summarize(createGame(normalizeSettings({}))).accuracy).toBe(0);
  });
  it('counts the best streak', () => {
    const s = createGame(normalizeSettings({ n: 1, dimension: 'rank', trials: 20 }), seededRng(3));
    const end = play(s, (i) => i === 6 || i === 7);
    expect(summarize(end).bestStreak).toBe(13);
    expect(trialCount(end)).toBe(20);
  });
});

describe('settings and labels', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ n: 9, dimension: 'color', trials: 25 })).toEqual({ n: 4, dimension: 'suit', trials: 30 });
    expect(normalizeSettings({ n: 0 }).n).toBe(1);
    expect(normalizeSettings(null)).toEqual({ n: 2, dimension: 'suit', trials: 30 });
    expect(describeSettings(normalizeSettings({ n: 3, dimension: 'both', trials: 40 }))).toBe('3-back · suit & rank · 40 cards');
  });
  it('names cards', () => {
    expect(cardLabel({ rank: 0, suit: 0 })).toBe('A♠');
    expect(cardLabel({ rank: 9, suit: 1 })).toBe('10♥');
    expect(cardLabel({ rank: 12, suit: 3 })).toBe('K♣');
  });
});
