import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  adapt,
  createGame,
  distractorCandidates,
  isOver,
  letterTweaks,
  normPhrase,
  pickDistractors,
  redeal,
  respond,
  splitWords,
  summarize,
  trialPoints,
  wordsMatched,
} from './engine';
import { LOOKALIKES, MAX_WORDS, MIN_WORDS, PHRASES, lookalikesOf } from './phrases';
import { MAX_FLASH_MS, MIN_FLASH_MS, normalizeSettings } from './settings';

/** Words that differ between two phrases of the same length, position by position. */
const wordDiffs = (a: string, b: string) => {
  const x = splitWords(a);
  const y = splitWords(b);
  return x.filter((w, i) => w !== y[i]).length;
};

describe('phrases', () => {
  it('has phrases of every length, each with exactly that many words', () => {
    for (let n = MIN_WORDS; n <= MAX_WORDS; n++) {
      expect(PHRASES[n].length).toBeGreaterThanOrEqual(12);
      for (const p of PHRASES[n]) expect(splitWords(p)).toHaveLength(n);
      expect(new Set(PHRASES[n]).size).toBe(PHRASES[n].length);
    }
  });

  it('keeps lookalike words the same length or one letter off', () => {
    for (const g of LOOKALIKES) for (const w of g) expect(Math.abs(w.length - g[0].length)).toBeLessThanOrEqual(2);
    expect(lookalikesOf('cat')).toContain('cot');
    expect(lookalikesOf('cat')).not.toContain('cat');
  });

  it('can make three wrong choices for every phrase', () => {
    for (let n = MIN_WORDS; n <= MAX_WORDS; n++) for (const p of PHRASES[n]) expect(distractorCandidates(p).length).toBeGreaterThanOrEqual(3);
  });
});

describe('distractors', () => {
  it('changes letters inside a word, keeping the first and last', () => {
    const t = letterTweaks('garden');
    expect(t).toContain('gadren'); // r and d swapped
    expect(t).toContain('gerden'); // a → e
    for (const w of letterTweaks('pocket')) {
      expect(w).toHaveLength(6);
      expect(w).not.toBe('pocket');
    }
    expect(letterTweaks('of')).toEqual([]);
  });

  it('keeps a capital letter when it changes a word', () => {
    for (const d of distractorCandidates('Saturday')) expect(d.text[0]).toBe('S');
  });

  it('changes exactly one word, or swaps two neighbors, and never repeats the phrase', () => {
    const phrase = 'the red kite flew over the field';
    for (const d of distractorCandidates(phrase)) {
      expect(normPhrase(d.text)).not.toBe(normPhrase(phrase));
      if (d.kind === 'order') expect(wordDiffs(phrase, d.text)).toBe(2);
      else expect(wordDiffs(phrase, d.text)).toBe(1);
    }
  });

  it('picks distinct choices that change different words, real words first', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const phrase = 'warm bread';
      const picked = pickDistractors(phrase, 3, seededRng(seed));
      expect(picked).toHaveLength(3);
      expect(new Set(picked.map(normPhrase)).size).toBe(3);
      expect(picked).not.toContain(phrase);
    }
    // One-word phrases with plenty of lookalikes: all three are real words from the list.
    const one = pickDistractors('pocket', 3, seededRng(5));
    for (const d of one) expect(lookalikesOf('pocket')).toContain(d);
  });
});

describe('typed answers', () => {
  it('counts words typed right and in order, ignoring case and punctuation', () => {
    expect(wordsMatched('The cat, sat down!', 'the cat sat down')).toBe(4);
    expect(wordsMatched('the cot sat down', 'the cat sat down')).toBe(3);
    expect(wordsMatched('down sat', 'the cat sat down')).toBe(1);
    expect(wordsMatched('', 'the cat sat down')).toBe(0);
    expect(wordsMatched('the the the cat', 'the cat')).toBe(2);
  });
});

describe('points', () => {
  it('pays more per word at shorter flashes', () => {
    expect(trialPoints(1, 500)).toBe(10);
    expect(trialPoints(1, 125)).toBe(20);
    expect(trialPoints(4, 1000)).toBe(28);
    expect(trialPoints(0, 100)).toBe(0);
    expect(trialPoints(3, 200)).toBeGreaterThan(trialPoints(3, 300));
  });
});

describe('adaptive flash time and length', () => {
  it('shortens the flash after a right answer and adds a word after two in a row', () => {
    let l = { length: 2, flashMs: 500, streak: 0 };
    l = adapt(l, true, true);
    expect(l).toEqual({ length: 2, flashMs: 430, streak: 1 });
    l = adapt(l, true, true);
    expect(l).toEqual({ length: 3, flashMs: 370, streak: 0 });
  });

  it('lengthens the flash and drops a word after a wrong answer', () => {
    expect(adapt({ length: 4, flashMs: 300, streak: 1 }, false, true)).toEqual({ length: 3, flashMs: 360, streak: 0 });
  });

  it('keeps a fixed flash fixed and stays inside the limits', () => {
    expect(adapt({ length: 3, flashMs: 200, streak: 1 }, true, false)).toEqual({ length: 4, flashMs: 200, streak: 0 });
    expect(adapt({ length: MAX_WORDS, flashMs: MIN_FLASH_MS, streak: 1 }, true, true)).toEqual({ length: MAX_WORDS, flashMs: MIN_FLASH_MS, streak: 0 });
    expect(adapt({ length: MIN_WORDS, flashMs: MAX_FLASH_MS, streak: 0 }, false, true)).toEqual({ length: MIN_WORDS, flashMs: MAX_FLASH_MS, streak: 0 });
  });

  it('settles at the floor after many right answers', () => {
    let l = { length: 1, flashMs: 500, streak: 0 };
    for (let i = 0; i < 40; i++) l = adapt(l, true, true);
    expect(l.flashMs).toBe(MIN_FLASH_MS);
    expect(l.length).toBe(MAX_WORDS);
  });
});

describe('game', () => {
  it('deals a phrase of the starting length with four shuffled choices', () => {
    const g = createGame(normalizeSettings({ startLength: 3, flashMs: 0 }), seededRng(1));
    expect(g.trial!.words).toBe(3);
    expect(g.trial!.flashMs).toBe(500);
    expect(g.trial!.options).toHaveLength(4);
    expect(g.trial!.options[g.trial!.answer]).toBe(g.trial!.phrase);
  });

  it('plays a full pick game and grows the phrases while answers are right', () => {
    const rng = seededRng(2);
    let g = createGame(normalizeSettings({ startLength: 1, flashMs: 0, trials: 20 }), rng);
    let n = 0;
    while (!isOver(g)) {
      const t = g.trial!;
      const right = n % 5 !== 4;
      g = respond(g, right ? t.answer : (t.answer + 1) % 4, t.flashMs, 900, rng).state;
      n++;
    }
    expect(n).toBe(20);
    expect(g.trial).toBeNull();
    const s = summarize(g.records);
    expect(s.correct).toBe(16);
    expect(s.longest).toBeGreaterThan(1);
    expect(s.points).toBe(g.records.reduce((a, r) => a + r.points, 0));
    expect(respond(g, 0, 100, 100).record).toBeUndefined();
  });

  it('scores typed words even when the phrase is not fully right', () => {
    let g = createGame(normalizeSettings({ answer: 'type', startLength: 4, flashMs: 200 }), seededRng(3));
    const phrase = g.trial!.phrase;
    const words = splitWords(phrase);
    const r = respond(g, [...words.slice(0, 3), 'zzz'].join(' '), 200, 2000);
    expect(r.record).toMatchObject({ correct: false, wordsRight: 3, points: trialPoints(3, 200) });
    expect(r.state.level.length).toBe(3);
    g = createGame(normalizeSettings({ answer: 'type', startLength: 2, flashMs: 200 }), seededRng(4));
    expect(respond(g, g.trial!.phrase.toUpperCase() + '.', 200, 1).record!.correct).toBe(true);
    expect(respond(g, 2, 200, 1).record).toBeUndefined();
  });

  it('does not repeat a phrase while fresh ones are left, and redeals after a pause', () => {
    let g = createGame(normalizeSettings({ answer: 'type', startLength: 2, flashMs: 1000, trials: 10 }), seededRng(5));
    const seen = new Set<string>();
    while (!isOver(g)) {
      const t = g.trial!;
      expect(seen.has(t.phrase)).toBe(false);
      seen.add(t.phrase);
      // Always wrong at length 2 → 1 → 1…: the pools are big enough.
      g = respond(g, 'nothing', 1000, 1000).state;
    }
    const h = createGame(normalizeSettings({ startLength: 1 }), seededRng(6));
    const again = redeal(h, seededRng(7));
    expect(again.trial!.phrase).not.toBe(h.trial!.phrase);
    expect(again.trial!.words).toBe(1);
  });
});
