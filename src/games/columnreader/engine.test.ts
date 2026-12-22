import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { PASSAGES, passagesFor } from '../wordstream/passages';
import { breakLines, breakScore, createGame, currentPassage, finishPassage, isOver, lineAt, nextWidth, pick, summarize, wpmFor } from './engine';
import { DEFAULT_SETTINGS, MAX_WIDTH, MIN_WIDTH, PASSAGES_PER_GAME, START_WIDTHS, normalizeSettings } from './settings';

const words = (t: string) => t.split(/\s+/).filter(Boolean);

describe('line breaking', () => {
  it('keeps every word in order and each line within one word of the width', () => {
    for (const p of PASSAGES)
      for (let w = MIN_WIDTH; w <= MAX_WIDTH; w++) {
        const lines = breakLines(p.text, w);
        expect(lines.flatMap((l) => l.words)).toEqual(words(p.text));
        for (const l of lines) expect(l.words.length).toBeLessThanOrEqual(w === 1 ? 1 : w + 1);
        const paraLasts = new Set(lines.map((_, i) => (i + 1 === lines.length || lines[i + 1].paraStart ? i : -1)));
        lines.forEach((l, i) => {
          if (!paraLasts.has(i)) expect(l.words.length).toBeGreaterThanOrEqual(Math.max(1, w - 1));
        });
      }
  });

  it('averages close to the set width', () => {
    for (const w of START_WIDTHS) {
      const all = PASSAGES.flatMap((p) => breakLines(p.text, w));
      const mean = all.reduce((s, l) => s + l.words.length, 0) / all.length;
      expect(Math.abs(mean - w)).toBeLessThan(w === 1 ? 0.01 : 0.6);
    }
  });

  it('prefers breaking after punctuation and before a phrase', () => {
    expect(breakLines('The cat sat, and then the dog ran home.', 3).map((l) => l.words.join(' '))).toEqual(['The cat sat,', 'and then', 'the dog ran home.']);
    expect(breakScore(['big', 'red', 'cup,'], 'then', 3, 3)).toBeGreaterThan(breakScore(['big', 'red', 'cup'], 'fell', 3, 3));
    expect(breakScore(['big', 'red'], 'and', 3, 3)).toBeGreaterThan(breakScore(['big', 'red'], 'cup', 3, 3));
    expect(breakScore(['saw', 'the'], 'cup', 3, 3)).toBeLessThan(breakScore(['saw', 'it'], 'cup', 3, 3));
  });

  it('starts each paragraph on a new line, marked after the first', () => {
    const lines = breakLines('One two three.\n\nFour five six.', 2);
    expect(lines.map((l) => [l.words.join(' '), l.paraStart])).toEqual([
      ['One two three.', false],
      ['Four five six.', true],
    ]);
  });
});

describe('timing and width', () => {
  it('moves through the lines at the pace', () => {
    expect(lineAt(10, 1000, -1)).toBe(-1);
    expect(lineAt(10, 1000, 0)).toBe(0);
    expect(lineAt(10, 1000, 2999)).toBe(2);
    expect(lineAt(10, 1000, 10000)).toBe(10);
    expect(lineAt(10, 1000, 99999)).toBe(10);
    expect(wpmFor(4, 1200)).toBe(200);
  });

  it('widens after a perfect passage, holds after one wrong, narrows after more, within limits', () => {
    expect(nextWidth(3, 3, 3)).toBe(4);
    expect(nextWidth(3, 2, 3)).toBe(3);
    expect(nextWidth(3, 1, 3)).toBe(2);
    expect(nextWidth(MAX_WIDTH, 3, 3)).toBe(MAX_WIDTH);
    expect(nextWidth(MIN_WIDTH, 0, 3)).toBe(MIN_WIDTH);
  });
});

describe('game', () => {
  it('deals passages of the length’s difficulty', () => {
    const g = createGame({ ...DEFAULT_SETTINGS, length: 'long' }, seededRng(4));
    expect(g.passages).toHaveLength(PASSAGES_PER_GAME);
    for (const p of g.passages) expect(passagesFor('hard').map((x) => x.id)).toContain(p.id);
  });

  it('plays through with an adaptive width and summarizes', () => {
    let s = createGame({ ...DEFAULT_SETTINGS, startWidth: 3 }, seededRng(1));
    const play = (rights: boolean[]) => {
      const p = currentPassage(s)!;
      rights.forEach((ok, i) => (s = pick(s, ok ? p.questions[i].answer : (p.questions[i].answer + 1) % 4).state));
      s = finishPassage(s, true).state;
    };
    play([true, true, true]);
    expect(s.width).toBe(4);
    play([true, true, false]);
    expect(s.width).toBe(4);
    play([false, false, true]);
    expect(isOver(s)).toBe(true);
    expect(summarize(s.results)).toMatchObject({ width: 3.7, right: 6, questions: 9, topGoodWidth: 4 });
  });

  it('keeps the width with adaptive off', () => {
    let s = createGame({ ...DEFAULT_SETTINGS, startWidth: 5 }, seededRng(2));
    for (const q of currentPassage(s)!.questions) s = pick(s, q.answer).state;
    expect(finishPassage(s, false).state.width).toBe(5);
  });
});

describe('settings', () => {
  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ startWidth: 9, pace: 'x', length: 'y', adaptive: 1 })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ startWidth: 6, pace: 'brisk', length: 'long', adaptive: false })).toEqual({ startWidth: 6, pace: 'brisk', length: 'long', adaptive: false });
  });
});
