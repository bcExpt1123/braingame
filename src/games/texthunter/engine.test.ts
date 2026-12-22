import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  createGame,
  currentRound,
  findSpans,
  isOver,
  makeRounds,
  normToken,
  parMs,
  passageById,
  passageTokens,
  speedBonus,
  summarize,
  tap,
  timeout,
  tokenize,
  wordCandidates,
} from './engine';
import { PASSAGE_LENGTHS, PASSAGES, passagesFor } from './passages';
import { normalizeSettings } from './settings';

describe('passages', () => {
  it('has passages of every length with enough facts', () => {
    for (const l of PASSAGE_LENGTHS) expect(passagesFor(l).length).toBeGreaterThanOrEqual(5);
    for (const p of PASSAGES) expect(p.facts.length).toBeGreaterThanOrEqual(3);
  });

  it('is roughly the advertised length', () => {
    const target = { short: [45, 85], medium: [95, 150], long: [180, 260] } as const;
    for (const p of PASSAGES) {
      const n = tokenize(p.text).length;
      expect(n, p.id).toBeGreaterThanOrEqual(target[p.length][0]);
      expect(n, p.id).toBeLessThanOrEqual(target[p.length][1]);
    }
  });

  it('has every fact answer exactly once in its passage', () => {
    const ids = new Set<string>();
    for (const p of PASSAGES) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      for (const f of p.facts) expect(findSpans(passageTokens(p), f.a), `${p.id}: ${f.a}`).toHaveLength(1);
    }
  });

  it('has plenty of word targets in every passage', () => {
    for (const p of PASSAGES) expect(wordCandidates(passageTokens(p)).length, p.id).toBeGreaterThanOrEqual(8);
  });
});

describe('text', () => {
  it('normalizes words for matching', () => {
    expect(normToken('Pepper,')).toBe('pepper');
    expect(normToken('“The')).toBe('the');
    expect(normToken('16:40.')).toBe('16:40');
    expect(normToken('600,000')).toBe('600,000');
    expect(normToken('Mrs.')).toBe('mrs');
  });

  it('splits paragraphs and line breaks', () => {
    const t = tokenize('One two.\n\nThree\nfour five');
    expect(t.map((x) => x.text)).toEqual(['One', 'two.', 'Three', 'four', 'five']);
    expect(t.map((x) => x.para)).toEqual([0, 0, 1, 1, 1]);
    expect(t.map((x) => x.br)).toEqual([false, false, false, true, false]);
  });

  it('finds answer positions word by word, across punctuation', () => {
    const t = tokenize('Call Jonas on Monday, 3 April. Jonas knows.');
    expect(findSpans(t, 'Monday 3 April')).toEqual([[3, 5]]);
    expect(findSpans(t, 'jonas')).toEqual([
      [1, 1],
      [6, 6],
    ]);
    expect(findSpans(t, 'Tuesday')).toEqual([]);
  });

  it('only offers word targets that are long, plain and unique', () => {
    const t = tokenize('The harbor and the harbor wall, near Ellen’s boat-house, opened 1962 because nothing else.');
    const words = wordCandidates(t).map((i) => t[i].norm);
    expect(words).toContain('opened');
    expect(words).toContain('nothing');
    expect(words).not.toContain('harbor'); // twice
    expect(words).not.toContain('because'); // common
    expect(words).not.toContain('1962');
    expect(words).not.toContain('boat-house');
  });
});

describe('par and bonus', () => {
  it('sets par by passage length, longer for facts', () => {
    expect(parMs(60, 'word')).toBe(2200);
    expect(parMs(60, 'fact')).toBe(3300);
    expect(parMs(220, 'fact')).toBe(8100);
  });

  it('gives 50 for an instant find, 25 at par and nothing at twice par', () => {
    expect(speedBonus(0, 2000)).toBe(50);
    expect(speedBonus(2000, 2000)).toBe(25);
    expect(speedBonus(4000, 2000)).toBe(0);
    expect(speedBonus(9000, 2000)).toBe(0);
  });
});

describe('rounds', () => {
  it('points each round at the right words', () => {
    for (const target of ['word', 'fact', 'mixed'] as const) {
      for (const length of PASSAGE_LENGTHS) {
        const rounds = makeRounds(normalizeSettings({ target, length, rounds: 15 }), seededRng(9));
        expect(rounds).toHaveLength(15);
        for (const r of rounds) {
          const p = passageById(r.passageId)!;
          expect(p.length).toBe(length);
          const toks = passageTokens(p).slice(r.span[0], r.span[1] + 1);
          expect(toks.map((t) => t.norm).join(' ')).toBe(r.answer.split(/\s+/).map(normToken).join(' '));
          expect(r.words).toBe(passageTokens(p).length);
          expect(r.parMs).toBe(parMs(r.words, r.kind));
        }
      }
    }
  });

  it('never asks the same target twice in a game', () => {
    const rounds = makeRounds(normalizeSettings({ target: 'fact', length: 'short', rounds: 15 }), seededRng(4));
    const keys = rounds.map((r) => `${r.passageId}:${r.span[0]}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('falls back to words when a passage runs out of facts, and mixes kinds', () => {
    // 5 short passages with 3 facts each: 15 fact rounds fit exactly; mixed alternates.
    const facts = makeRounds(normalizeSettings({ target: 'fact', length: 'short', rounds: 15 }), seededRng(1));
    expect(facts.every((r) => r.kind === 'fact')).toBe(true);
    const mixed = makeRounds(normalizeSettings({ target: 'mixed', rounds: 10 }), seededRng(2));
    expect(mixed.filter((r) => r.kind === 'fact')).toHaveLength(5);
    for (let i = 1; i < mixed.length; i++) expect(mixed[i].kind).not.toBe(mixed[i - 1].kind);
    const words = makeRounds(normalizeSettings({ target: 'word', rounds: 5 }), seededRng(3));
    expect(words.every((r) => r.kind === 'word' && r.prompt.startsWith('Find the word'))).toBe(true);
  });
});

describe('game', () => {
  it('counts wrong taps once per word, then ends the round on a hit', () => {
    let g = createGame(normalizeSettings({ rounds: 5 }), seededRng(7));
    const r = currentRound(g)!;
    const wrong = r.span[0] === 0 ? r.span[1] + 1 : 0;
    g = tap(g, wrong, 500).state;
    g = tap(g, wrong, 600).state;
    expect(g.wrong).toEqual([wrong]);
    expect(tap(g, -1, 700).state).toBe(g);
    const hit = tap(g, r.span[1], 1000);
    expect(hit.hit).toBe(true);
    expect(hit.result).toEqual({ found: true, ms: 1000, parMs: r.parMs, wrongTaps: 1, bonus: speedBonus(1000, r.parMs) });
    expect(hit.state.wrong).toEqual([]);
    expect(currentRound(hit.state)).toBe(hit.state.rounds[1]);
  });

  it('plays to the end with finds and timeouts and sums it up', () => {
    let g = createGame(normalizeSettings({ rounds: 5, length: 'medium' }), seededRng(8));
    let k = 0;
    while (!isOver(g)) {
      const r = currentRound(g)!;
      g = k === 2 ? timeout(g, 20000).state : tap(g, r.span[0], k === 0 ? r.parMs : 500).state;
      k++;
    }
    expect(k).toBe(5);
    const s = summarize(g.results);
    expect(s).toMatchObject({ rounds: 5, finds: 4, wrongTaps: 0, underPar: 4 });
    expect(s.bonus).toBe(g.results.reduce((a, r) => a + r.bonus, 0));
    expect(g.results[2]).toMatchObject({ found: false, bonus: 0 });
    expect(tap(g, 0, 1).state).toBe(g);
    expect(timeout(g, 1).result).toBeUndefined();
  });
});
