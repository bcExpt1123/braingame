import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { DICTIONARY, WORDS } from '../anagram/words';
import { checkWord, choosePrefix, clean, suggestions, summarize, wordCount, wordPoints } from './engine';
import { describeSettings, effectiveMin, normalizeSettings } from './settings';
import { BUILT_FROM, PREFIXES, WORDS_FOR } from './wordList';

const base = normalizeSettings({});

describe('wordList', () => {
  it('was built from the current Anagram Rush list (if not, run scripts/build-word-starts-list.mjs)', () => {
    const words = [...new Set(Object.values(WORDS).flat())];
    let checksum = 0;
    for (const c of words.join(' ')) checksum = (Math.imul(checksum, 31) + c.charCodeAt(0)) >>> 0;
    expect({ words: words.length, checksum }).toEqual(BUILT_FROM);
  });
  it('has plenty of words for every prefix, including every Anagram Rush word that fits', () => {
    for (const p of [...PREFIXES[2], ...PREFIXES[3]]) {
      expect(PREFIXES[p.length as 2 | 3]).toContain(p);
      const set = WORDS_FOR[p];
      expect(wordCount(p, { prefixLength: p.length as 2 | 3, minLength: 6 })).toBeGreaterThan(20);
      for (const w of DICTIONARY) if (w.startsWith(p)) expect(set.has(w), w).toBe(true);
      for (const w of set) expect(w).toMatch(new RegExp(`^${p}[a-z]+$`));
    }
    expect(WORDS_FOR.pre.has('pretty')).toBe(true);
  });
});

describe('checkWord', () => {
  const found = new Set(['press']);
  it('accepts the rest of a word, or the whole word', () => {
    expect(checkWord('pre', 'tty', found, base)).toEqual({ verdict: 'ok', word: 'pretty' });
    expect(checkWord('pre', ' PreTend ', found, base)).toEqual({ verdict: 'ok', word: 'pretend' });
  });
  it('turns away repeats, short words and words not in the list', () => {
    expect(checkWord('pre', 'ss', found, base).verdict).toBe('repeat');
    expect(checkWord('pre', 'p', found, { prefixLength: 3, minLength: 5 })).toEqual({ verdict: 'short', word: 'prep' });
    expect(checkWord('pre', 'p', found, { prefixLength: 3, minLength: 3 }).verdict).toBe('ok');
    expect(checkWord('pre', 'zzlo', found, base)).toEqual({ verdict: 'unknown', word: 'prezzlo' });
    expect(checkWord('pre', '!!', found, base).verdict).toBe('empty');
  });
  it('cleans input', () => {
    expect(clean("Don't 1x")).toBe('dontx');
  });
});

describe('words and points', () => {
  it('scores 10 per letter beyond two', () => {
    expect(wordPoints('cart')).toBe(20);
    expect(wordPoints('present')).toBe(50);
  });
  it('deals a prefix of the set length, not the one to avoid', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 50; i++) {
      const p = choosePrefix({ prefixLength: 2 }, rng, 'co');
      expect(p).toHaveLength(2);
      expect(p).not.toBe('co');
    }
  });
  it('suggests everyday words not found yet', () => {
    const s = suggestions('pre', new Set(['present']), base, 5, seededRng(2));
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((w) => DICTIONARY.has(w) && w.startsWith('pre') && w !== 'present' && w.length >= 4)).toBe(true);
  });
  it('summarizes', () => {
    expect(summarize(['press', 'present', 'prey'], 2, 1)).toEqual({ words: 3, points: 30 + 50 + 20, longest: 'present', meanLength: 5.3, repeats: 2, rejected: 1 });
  });
});

describe('settings', () => {
  it('keeps words longer than the prefix', () => {
    expect(effectiveMin({ prefixLength: 3, minLength: 3 })).toBe(4);
    expect(effectiveMin({ prefixLength: 2, minLength: 3 })).toBe(3);
  });
  it('normalizes bad input', () => {
    expect(normalizeSettings({ durationSec: 10, prefixLength: '2', minLength: 9 })).toEqual({ durationSec: 90, prefixLength: 2, minLength: 4 });
    expect(describeSettings(base)).toBe('90 s · 3-letter start · 4+ letters');
  });
});
