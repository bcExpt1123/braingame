import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { byPart, easySum, editDistance, makeList, matchRecall, summarize, typoAllowance } from './engine';
import { ALL_WORDS, TOPICS, wordTopic } from './words';

describe('words', () => {
  it('are distinct and never within one letter of each other', () => {
    expect(new Set(ALL_WORDS).size).toBe(ALL_WORDS.length);
    for (let i = 0; i < ALL_WORDS.length; i++)
      for (let j = i + 1; j < ALL_WORDS.length; j++) expect(editDistance(ALL_WORDS[i], ALL_WORDS[j]), `${ALL_WORDS[i]} / ${ALL_WORDS[j]}`).toBeGreaterThan(1);
  });
  it('long words are never within two letters of each other either', () => {
    // A 7+ letter word accepts two-letter typos; make sure that can't reach another word.
    for (const a of ALL_WORDS) for (const b of ALL_WORDS) if (a !== b && (typoAllowance(a) === 2 || typoAllowance(b) === 2)) expect(editDistance(a, b), `${a} / ${b}`).toBeGreaterThan(2);
  });
});

describe('makeList', () => {
  it('grouped lists split evenly over four topics', () => {
    for (const n of [8, 12, 16, 20]) {
      const l = makeList(n, 'grouped', seededRng(n));
      expect(new Set(l).size).toBe(n);
      const counts = new Map<string, number>();
      for (const w of l) counts.set(wordTopic(w)!, (counts.get(wordTopic(w)!) ?? 0) + 1);
      expect(counts.size).toBe(4);
      expect(Math.max(...counts.values()) - Math.min(...counts.values())).toBeLessThanOrEqual(1);
    }
  });
  it('unrelated lists spread over as many topics as they can', () => {
    for (const n of [8, 12, 16, 20]) {
      const l = makeList(n, 'unrelated', seededRng(n + 1));
      expect(new Set(l).size).toBe(n);
      const counts = new Map<string, number>();
      for (const w of l) counts.set(wordTopic(w)!, (counts.get(wordTopic(w)!) ?? 0) + 1);
      expect(Math.max(...counts.values())).toBe(Math.ceil(n / Object.keys(TOPICS).length));
    }
  });
});

describe('matchRecall', () => {
  const list = ['banana', 'tiger', 'helicopter', 'saw', 'pear'];
  const none = new Set<string>();
  it('takes exact words, any case and spacing', () => {
    expect(matchRecall('  Tiger ', list, none)).toEqual({ kind: 'hit', word: 'tiger', typo: false });
  });
  it('accepts small typos that can only mean one list word', () => {
    expect(matchRecall('banna', list, none)).toEqual({ kind: 'hit', word: 'banana', typo: true });
    expect(matchRecall('helicoptr', list, none)).toEqual({ kind: 'hit', word: 'helicopter', typo: true });
    expect(matchRecall('helcoptar', list, none)).toEqual({ kind: 'hit', word: 'helicopter', typo: true });
    // Three-letter words take no typos.
    expect(matchRecall('sow', list, none)).toEqual({ kind: 'intrusion', typed: 'sow' });
  });
  it('treats another known word as an intrusion, even when it is close', () => {
    // A word we know that is not on the list counts against you, however close it is.
    expect(matchRecall('peach', list, none)).toEqual({ kind: 'intrusion', typed: 'peach' });
    expect(matchRecall('zebra', list, none)).toEqual({ kind: 'intrusion', typed: 'zebra' });
  });
  it('spots repeats, typos included, and ignores empty answers', () => {
    const got = new Set(['tiger']);
    expect(matchRecall('tiger', list, got)).toEqual({ kind: 'repeat', word: 'tiger' });
    expect(matchRecall('tigr', list, got)).toEqual({ kind: 'repeat', word: 'tiger' });
    expect(matchRecall('   ', list, got)).toEqual({ kind: 'empty' });
  });
});

describe('summary', () => {
  const list = ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3'];
  const tries = [
    { recalled: ['a1', 'a2', 'c3'], intrusions: ['zz'], repeats: 0, typos: 0 },
    { recalled: ['a1', 'a2', 'a3', 'b2', 'c3', 'c2'], intrusions: [], repeats: 1, typos: 1 },
  ];
  it('shows which part of the list stuck best', () => {
    expect(byPart(list, tries)).toEqual([
      { label: 'Start', pct: 83 },
      { label: 'Middle', pct: 17 },
      { label: 'End', pct: 50 },
    ]);
  });
  it('counts words per try and intrusions', () => {
    expect(summarize(list, tries)).toMatchObject({ tries: 2, perTry: [3, 6], recalled: 9, intrusions: 1, best: 6 });
  });
});

describe('easySum', () => {
  it('labels each sum right and never shows a negative answer', () => {
    const rng = seededRng(3);
    for (let i = 0; i < 1000; i++) {
      const s = easySum(rng);
      const [lhs, shown] = s.text.split(' = ');
      const v = Function(`return ${lhs.replace('−', '-')}`)() as number;
      expect(v === Number(shown)).toBe(s.correct);
      expect(Number(shown)).toBeGreaterThanOrEqual(0);
    }
  });
});
