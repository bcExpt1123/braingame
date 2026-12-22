import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  GOOD_SHARE,
  buildTimeline,
  chunkAt,
  chunkText,
  chunkWeight,
  createGame,
  currentPassage,
  finishPassage,
  isOver,
  nextWpm,
  pauseAfter,
  pick,
  stepIndex,
  summarize,
  wordWeight,
} from './engine';
import { DIFFICULTIES, PASSAGES, passagesFor, wordCount } from './passages';
import { DEFAULT_SETTINGS, PASSAGE_COUNTS, SPEED_STEPS, START_SPEEDS, normalizeSettings } from './settings';

describe('passages', () => {
  it('has enough passages of each difficulty for the longest game, with unique ids', () => {
    for (const d of DIFFICULTIES) expect(passagesFor(d).length).toBeGreaterThanOrEqual(Math.max(...PASSAGE_COUNTS));
    expect(new Set(PASSAGES.map((p) => p.id)).size).toBe(PASSAGES.length);
  });

  it('gets longer with difficulty and has three questions with four distinct options', () => {
    const mean = (d: (typeof DIFFICULTIES)[number]) => passagesFor(d).reduce((s, p) => s + wordCount(p.text), 0) / passagesFor(d).length;
    expect(mean('easy')).toBeLessThan(mean('medium'));
    expect(mean('medium')).toBeLessThan(mean('hard'));
    for (const p of PASSAGES) {
      expect(p.questions).toHaveLength(3);
      for (const q of p.questions) expect(new Set(q.options).size).toBe(4);
    }
  });
});

describe('chunks', () => {
  it('reads pauses from punctuation', () => {
    expect(pauseAfter('end.')).toBe('sentence');
    expect(pauseAfter('really?”')).toBe('sentence');
    expect(pauseAfter('then,')).toBe('clause');
    expect(pauseAfter('word')).toBe('none');
  });

  it('groups up to n words, ending early at punctuation and paragraphs', () => {
    const text = 'One two three four five, six. Seven\n\nEight nine';
    expect(chunkText(text, 1).map((c) => c.words.join(' '))).toEqual(['One', 'two', 'three', 'four', 'five,', 'six.', 'Seven', 'Eight', 'nine']);
    const three = chunkText(text, 3);
    expect(three.map((c) => c.words.join(' '))).toEqual(['One two three', 'four five,', 'six.', 'Seven', 'Eight nine']);
    expect(three.map((c) => c.pause)).toEqual(['none', 'clause', 'sentence', 'paragraph', 'paragraph']);
  });

  it('keeps every word of every passage, in order', () => {
    for (const p of PASSAGES)
      for (const n of [1, 2, 3]) {
        const ch = chunkText(p.text, n);
        expect(ch.flatMap((c) => c.words)).toEqual(p.text.split(/\s+/).filter(Boolean));
        expect(Math.max(...ch.map((c) => c.words.length))).toBeLessThanOrEqual(n);
      }
  });
});

describe('timing', () => {
  it('gives long words and sentence ends more weight', () => {
    expect(wordWeight('cat')).toBe(1);
    expect(wordWeight('extraordinary')).toBeGreaterThan(1);
    expect(wordWeight('internationalization')).toBeCloseTo(1.6);
    expect(chunkWeight({ words: ['cat.'], pause: 'sentence' })).toBeGreaterThan(chunkWeight({ words: ['cat'], pause: 'none' }));
  });

  it('takes exactly words × 60000 / wpm in total, chunk after chunk', () => {
    const ch = chunkText(PASSAGES[0].text, 2);
    const tl = buildTimeline(ch, 300);
    expect(tl.words).toBe(wordCount(PASSAGES[0].text));
    expect(tl.totalMs).toBeCloseTo((tl.words * 60000) / 300);
    expect(tl.durations.reduce((s, d) => s + d, 0)).toBeCloseTo(tl.totalMs);
    for (let i = 1; i < tl.starts.length; i++) expect(tl.starts[i]).toBeCloseTo(tl.starts[i - 1] + tl.durations[i - 1]);
  });

  it('holds a sentence end longer than a plain word of the same length', () => {
    const ch = chunkText('Big dog ran. Big dog ran', 1);
    const tl = buildTimeline(ch, 200);
    expect(tl.durations[2]).toBeGreaterThan(tl.durations[1]);
    expect(tl.durations[2] / tl.durations[1]).toBeCloseTo(2);
  });

  it('finds the chunk on screen at any time, then the end', () => {
    const ch = chunkText('a b c d', 1);
    const tl = buildTimeline(ch, 60);
    expect(chunkAt(tl, -5)).toBe(0);
    expect(chunkAt(tl, 0)).toBe(0);
    expect(chunkAt(tl, tl.starts[2])).toBe(2);
    expect(chunkAt(tl, tl.starts[2] - 1)).toBe(1);
    expect(chunkAt(tl, tl.totalMs)).toBe(ch.length);
  });
});

describe('speed steps', () => {
  it('covers every starting speed', () => {
    for (const s of START_SPEEDS) expect(SPEED_STEPS).toContain(s);
    expect(stepIndex(260)).toBe(SPEED_STEPS.indexOf(250));
  });

  it('goes up after a perfect passage, holds after one wrong, drops after more', () => {
    expect(nextWpm(300, 3, 3)).toBe(350);
    expect(nextWpm(300, 2, 3)).toBe(300);
    expect(nextWpm(300, 1, 3)).toBe(275);
    expect(nextWpm(SPEED_STEPS[SPEED_STEPS.length - 1], 3, 3)).toBe(SPEED_STEPS[SPEED_STEPS.length - 1]);
    expect(nextWpm(SPEED_STEPS[0], 0, 3)).toBe(SPEED_STEPS[0]);
  });
});

describe('game', () => {
  it('deals distinct passages of the chosen difficulty with the answer tracked through the shuffle', () => {
    const g = createGame({ ...DEFAULT_SETTINGS, difficulty: 'hard', passages: 5 }, seededRng(3));
    expect(g.passages).toHaveLength(5);
    expect(new Set(g.passages.map((p) => p.id)).size).toBe(5);
    for (const p of g.passages) {
      expect(p.difficulty).toBe('hard');
      const src = PASSAGES.find((x) => x.id === p.id)!;
      p.questions.forEach((q, i) => expect(q.options[q.answer]).toBe(src.questions[i].options[0]));
    }
  });

  it('plays through, adapting the speed, and summarizes', () => {
    let s = createGame({ ...DEFAULT_SETTINGS, startWpm: 300, passages: 3 }, seededRng(1));
    const play = (rights: boolean[]) => {
      const p = currentPassage(s)!;
      rights.forEach((ok, i) => {
        const q = p.questions[i];
        s = pick(s, ok ? q.answer : (q.answer + 1) % 4).state;
      });
      expect(pick(s, 0).correct).toBeUndefined();
      s = finishPassage(s, true).state;
    };
    play([true, true, true]);
    expect(s.wpm).toBe(350);
    play([false, false, true]);
    expect(s.wpm).toBe(300);
    play([true, false, true]);
    expect(isOver(s)).toBe(true);
    const sum = summarize(s.results);
    expect(sum).toMatchObject({ passages: 3, right: 6, questions: 9, wpm: Math.round((300 + 350 + 300) / 3), topGoodWpm: 300 });
    expect(sum.share).toBeCloseTo(6 / 9);
  });

  it('keeps the speed fixed with adaptive off, and does not finish a passage early', () => {
    let s = createGame({ ...DEFAULT_SETTINGS, startWpm: 200 }, seededRng(2));
    expect(finishPassage(s, false).result).toBeUndefined();
    for (const q of currentPassage(s)!.questions) s = pick(s, q.answer).state;
    s = finishPassage(s, false).state;
    expect(s.wpm).toBe(200);
  });

  it('counts the fastest speed with at least two thirds right', () => {
    expect(GOOD_SHARE).toBeCloseTo(2 / 3);
    expect(summarize([{ wpm: 500, right: 1, questions: 3 }, { wpm: 400, right: 2, questions: 3 }]).topGoodWpm).toBe(400);
    expect(summarize([{ wpm: 500, right: 1, questions: 3 }]).topGoodWpm).toBe(0);
  });
});

describe('settings', () => {
  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ startWpm: 333, chunk: 5, passages: 9, difficulty: 'x', adaptive: 'yes' })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ startWpm: 600, chunk: 3, passages: 5, difficulty: 'hard', adaptive: false })).toEqual({
      startWpm: 600,
      chunk: 3,
      passages: 5,
      difficulty: 'hard',
      adaptive: false,
    });
  });
});
