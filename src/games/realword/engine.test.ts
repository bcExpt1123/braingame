import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { DICTIONARY, WORDS } from '../anagram/words';
import { answer, createGame, isListedWord, makeFake, MAX_RUN, summarize, type Answer } from './engine';
import { BUILT_FROM, OTHER_WORDS } from './otherWords';
import { isPronounceable, sameKind } from './phonics';
import { CLOSENESS, describeSettings, LENGTHS, LETTERS_CHANGED, normalizeSettings } from './settings';

const ALL = Object.values(WORDS).flat();
const base = normalizeSettings({});

describe('otherWords', () => {
  it('was built from the current Anagram Rush list (if not, run scripts/build-real-word-list.mjs)', () => {
    const words = [...new Set(ALL)];
    let checksum = 0;
    for (const c of words.join(' ')) checksum = (Math.imul(checksum, 31) + c.charCodeAt(0)) >>> 0;
    expect({ words: words.length, checksum }).toEqual(BUILT_FROM);
  });
  it('knows common words that are not in the Anagram Rush list', () => {
    for (const w of ['bird', 'cart', 'lane', 'mane', 'mice', 'paris']) expect(isListedWord(w)).toBe(true);
    for (const w of ['plomet', 'celd', 'whess']) expect(isListedWord(w)).toBe(false);
    expect([...OTHER_WORDS].every((w) => /^[a-z]{4,8}$/.test(w) && !DICTIONARY.has(w))).toBe(true);
  });
});

describe('makeFake', () => {
  it('never makes a listed word, and changes exactly the set number of letters, each for one of its kind', () => {
    for (const closeness of CLOSENESS) {
      const count = LETTERS_CHANGED[closeness];
      const rng = seededRng(count);
      let made = 0;
      for (const word of ALL) {
        const fake = makeFake(word, count, rng);
        if (fake == null) continue;
        made++;
        expect(isListedWord(fake), fake).toBe(false);
        expect(isPronounceable(fake)).toBe(true);
        expect(fake).toHaveLength(word.length);
        const changed = [...fake].flatMap((c, i) => (c === word[i] ? [] : [i]));
        expect(changed).toHaveLength(count);
        for (const i of changed) expect(sameKind(fake[i])).toBe(sameKind(word[i]));
      }
      // The few words with no such change are skipped for another one.
      expect(made / ALL.length).toBeGreaterThan(0.9);
    }
  });
});

describe('a round', () => {
  it('mixes real and made-up words evenly, without repeats or long runs', () => {
    for (const length of LENGTHS) {
      const settings = { ...base, length };
      const rng = seededRng(length === 'mixed' ? 99 : length);
      let s = createGame(settings, rng);
      for (let i = 0; i < 200; i++) s = answer(s, settings, true, 500, rng).state;
      const texts = s.answers.map((a) => a.text);
      expect(new Set(texts).size).toBe(200);
      if (length !== 'mixed') expect(texts.every((t) => t.length === length)).toBe(true);
      const real = s.answers.filter((a) => a.real);
      expect(real.length).toBeGreaterThan(75);
      expect(real.length).toBeLessThan(125);
      expect(s.answers.every((a) => a.real === DICTIONARY.has(a.text))).toBe(true);
      let run = 0;
      s.answers.forEach((a, i) => {
        run = i > 0 && s.answers[i - 1].real === a.real ? run + 1 : 1;
        expect(run).toBeLessThanOrEqual(MAX_RUN);
      });
    }
  });
  it('carries on after every word has been used', () => {
    const settings = { ...base, length: 8 as const };
    const rng = seededRng(4);
    let s = createGame(settings, rng);
    for (let i = 0; i < 400; i++) s = answer(s, settings, true, 100, rng).state;
    expect(s.answers).toHaveLength(400);
  });
  it('marks answers right or wrong', () => {
    const s = createGame(base, seededRng(1));
    expect(answer(s, base, s.current.real, 432.6).answer).toMatchObject({ correct: true, rtMs: 433 });
    expect(answer(s, base, !s.current.real, 300).answer.correct).toBe(false);
  });
});

describe('summarize', () => {
  const a = (real: boolean, correct: boolean, rtMs: number): Answer => ({ text: 'x', real, said: real === correct, correct, rtMs });
  it('gives the median time for real and made-up words from right answers only', () => {
    expect(summarize([a(true, true, 400), a(true, true, 600), a(false, true, 700), a(false, false, 100), a(true, true, 800)], 45)).toEqual({
      answered: 5, correct: 4, wrong: 1, accuracy: 80, perMinute: 5.3, medianRealMs: 600, medianFakeMs: 700, bestStreak: 3,
    });
    expect(summarize([], 60)).toMatchObject({ answered: 0, accuracy: 0, medianRealMs: 0, medianFakeMs: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ length: 9, closeness: 'odd', durationSec: 10 })).toEqual({ length: 'mixed', closeness: 'medium', durationSec: 60 });
    expect(normalizeSettings({ length: '5', closeness: 'far', durationSec: '90' })).toEqual({ length: 5, closeness: 'far', durationSec: 90 });
    expect(describeSettings(normalizeSettings(null))).toBe('60 s · 4–8 letters · medium');
  });
});
