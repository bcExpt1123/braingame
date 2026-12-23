import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { AFFIX_SETS, parse, PREFIXES, stems, SUFFIXES } from './affixes';
import { applyAffix, checkWord, chooseRoots, MIN_WORDS, playableRoots, summarize, wordPoints, wordsFor } from './engine';
import { ROOTS } from './roots';
import { describeSettings, normalizeSettings } from './settings';

describe('parse', () => {
  it('splits words into prefixes, root and suffixes, with spelling changes', () => {
    expect(parse('unhelpful', 'help', 'core')).toEqual({ prefixes: ['un'], suffixes: ['ful'] });
    expect(parse('usable', 'use', 'core')).toEqual({ prefixes: [], suffixes: ['able'] });
    expect(parse('carelessly', 'care', 'extended')).toEqual({ prefixes: [], suffixes: ['less', 'ly'] });
    expect(parse('comfortably', 'comfort', 'extended')).toEqual({ prefixes: [], suffixes: ['able', 'ly'] });
    expect(parse('wrapped', 'wrap', 'all')).toEqual({ prefixes: [], suffixes: ['ed'] });
    expect(parse('rediscover', 'cover', 'core')).toEqual({ prefixes: ['re', 'dis'], suffixes: [] });
  });
  it('turns away words that need affixes outside the set, or have none', () => {
    expect(parse('help', 'help', 'all')).toBeNull();
    expect(parse('helping', 'help', 'core')).toBeNull();
    expect(parse('helpline', 'help', 'all')).toBeNull();
    expect(parse('us', 'use', 'all')).toBeNull();
  });
  it('spells stems', () => {
    expect(stems('use')).toEqual(['use', 'us']);
    expect(stems('wrap')).toEqual(['wrap', 'wrapp']);
    expect(stems('joy')).toEqual(['joy', 'joi']);
  });
});

describe('word list', () => {
  it('has words for every root, all built from it with listed affixes', () => {
    for (const root of ROOTS) {
      const all = wordsFor(root, 'all');
      expect(all.size, root).toBeGreaterThan(0);
      for (const [w, affixes] of all) {
        expect(affixes.length).toBeGreaterThan(0);
        const p = parse(w, root, 'all');
        expect(p, w).not.toBeNull();
      }
    }
  });
  it('gets smaller with fewer affixes, and only deals roots with enough words', () => {
    for (const root of ROOTS) {
      expect(wordsFor(root, 'core').size).toBeLessThanOrEqual(wordsFor(root, 'extended').size);
      expect(wordsFor(root, 'extended').size).toBeLessThanOrEqual(wordsFor(root, 'all').size);
    }
    for (const set of AFFIX_SETS) {
      expect(playableRoots(set).length).toBeGreaterThanOrEqual(8);
      expect(playableRoots(set).every((r) => wordsFor(r, set).size >= MIN_WORDS)).toBe(true);
    }
    for (const [, affixes] of wordsFor('help', 'core'))
      for (const a of affixes) expect([...PREFIXES.core.map((p) => `${p}-`), ...SUFFIXES.core.map((s) => `-${s}`)]).toContain(a);
  });
  it('deals different roots', () => {
    const r = chooseRoots(8, 'core', seededRng(3));
    expect(new Set(r).size).toBe(8);
  });
});

describe('checkWord', () => {
  const words = wordsFor('help', 'extended');
  it('accepts built words and explains the rest', () => {
    expect(checkWord('help', ' UnHelpful ', new Set(), words)).toEqual({ verdict: 'ok', word: 'unhelpful', affixes: ['un-', '-ful'] });
    expect(checkWord('help', 'helper', new Set(['helper']), words).verdict).toBe('repeat');
    expect(checkWord('help', 'help', new Set(), words).verdict).toBe('root');
    expect(checkWord('help', 'helpdesk', new Set(), words).verdict).toBe('unknown');
    expect(checkWord('help', '', new Set(), words).verdict).toBe('empty');
  });
  it('builds words from affix chips', () => {
    expect(applyAffix('', 'help', '-ful')).toBe('helpful');
    expect(applyAffix('helpful', 'help', 'un-')).toBe('unhelpful');
  });
});

describe('points and summary', () => {
  it('scores 5 per letter and 15 per affix', () => {
    expect(wordPoints('helper', 1)).toBe(45);
    expect(wordPoints('unhelpful', 2)).toBe(75);
  });
  it('summarizes', () => {
    expect(
      summarize([
        { root: 'help', found: ['helper', 'unhelpful'], points: 120, possible: 10, mostAffixes: 2 },
        { root: 'use', found: ['useful'], points: 45, possible: 10, mostAffixes: 1 },
      ]),
    ).toEqual({ words: 3, points: 165, possible: 20, coverage: 15, longest: 'unhelpful', mostAffixes: 2 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ secondsPerRoot: 1, roots: '8', affixes: 'core' })).toEqual({ secondsPerRoot: 60, roots: 8, affixes: 'core' });
    expect(describeSettings(normalizeSettings(null))).toBe('5 roots · 60 s each · extended affixes');
  });
});
