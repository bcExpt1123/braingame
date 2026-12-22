import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  buildTimeline,
  createGame,
  currentPassage,
  cursorAt,
  finishPassage,
  isOver,
  layoutLines,
  MAX_WPM,
  nextWpm,
  pick,
  stepIndex,
  summarize,
  wordsPerMinute,
} from './engine';
import { PASSAGE_LENGTHS, PASSAGES, passagesFor, wordCount } from './passages';
import { normalizeSettings, PASSAGES_PER_GAME, SPEED_STEPS } from './settings';

describe('passages', () => {
  it('has enough passages of every length for a game', () => {
    for (const l of PASSAGE_LENGTHS) expect(passagesFor(l).length).toBeGreaterThanOrEqual(PASSAGES_PER_GAME);
  });

  it('is well formed and roughly the advertised length', () => {
    const ids = new Set<string>();
    const target = { short: [80, 140], medium: [150, 240], long: [240, 360] } as const;
    for (const p of PASSAGES) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      const words = wordCount(p.text);
      expect(words).toBeGreaterThanOrEqual(target[p.length][0]);
      expect(words).toBeLessThanOrEqual(target[p.length][1]);
      expect(p.questions).toHaveLength(3);
      for (const q of p.questions) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
      }
    }
  });
});

describe('layout', () => {
  it('wraps words without passing the line width', () => {
    const lines = layoutLines('one two three four five six seven eight nine ten', 14);
    expect(lines.map((l) => l.words.join(' '))).toEqual(['one two three', 'four five six', 'seven eight', 'nine ten']);
    for (const l of lines) expect(l.words.join(' ').length).toBeLessThanOrEqual(14);
  });

  it('starts every paragraph on a new line and marks it', () => {
    const lines = layoutLines('aa bb\n\ncc dd ee\n\nff', 80);
    expect(lines.map((l) => l.words.join(' '))).toEqual(['aa bb', 'cc dd ee', 'ff']);
    expect(lines.map((l) => l.paraStart)).toEqual([false, true, true]);
    expect(lines.map((l) => l.para)).toEqual([0, 1, 2]);
  });

  it('gives a word longer than the line a line of its own', () => {
    const lines = layoutLines('a extraordinarily b', 6);
    expect(lines.map((l) => l.words.join(' '))).toEqual(['a', 'extraordinarily', 'b']);
  });

  it('keeps every word of a real passage in order', () => {
    for (const p of PASSAGES.slice(0, 4)) {
      const lines = layoutLines(p.text, 40);
      expect(lines.flatMap((l) => l.words)).toEqual(p.text.split(/\s+/).filter(Boolean));
    }
  });
});

describe('timing', () => {
  const lines = layoutLines('I am here\n\nreading slowly', 16);

  it('takes exactly words × 60000 / wpm for the passage', () => {
    const tl = buildTimeline(lines, 300);
    expect(tl.words).toBe(5);
    expect(tl.totalMs).toBeCloseTo(1000);
    expect(buildTimeline(lines, 150).totalMs).toBeCloseTo(2000);
  });

  it('gives longer words more time, in proportion to length + 1', () => {
    const tl = buildTimeline(lines, 300);
    // Weights: I 2, am 3, here 5, reading 8, slowly 7 = 25 units over 1000 ms → 40 ms a unit.
    expect(tl.starts.flat()).toEqual([0, 80, 200, 400, 720].map((x) => expect.closeTo(x, 6)));
    expect(tl.lineStarts[1]).toBeCloseTo(400);
  });

  it('finds the word the pacer is on', () => {
    const tl = buildTimeline(lines, 300);
    expect(cursorAt(tl, -50)).toEqual({ line: 0, word: 0, done: false });
    expect(cursorAt(tl, 79)).toEqual({ line: 0, word: 0, done: false });
    expect(cursorAt(tl, 80)).toEqual({ line: 0, word: 1, done: false });
    expect(cursorAt(tl, 399)).toEqual({ line: 0, word: 2, done: false });
    expect(cursorAt(tl, 400)).toEqual({ line: 1, word: 0, done: false });
    expect(cursorAt(tl, 999)).toEqual({ line: 1, word: 1, done: false });
    expect(cursorAt(tl, 1000)).toEqual({ line: 1, word: 1, done: true });
  });

  it('measures words per minute', () => {
    expect(wordsPerMinute(200, 60000)).toBe(200);
    expect(wordsPerMinute(100, 20000)).toBe(300);
    expect(wordsPerMinute(100, 0)).toBe(0);
  });
});

describe('adaptive speed', () => {
  it('snaps to the nearest step', () => {
    expect(SPEED_STEPS[stepIndex(200)]).toBe(200);
    expect(SPEED_STEPS[stepIndex(270)]).toBe(250);
    expect(SPEED_STEPS[stepIndex(10000)]).toBe(MAX_WPM);
  });

  it('goes up after a perfect passage, holds after one wrong, goes down after more', () => {
    expect(nextWpm(250, 3, 3)).toBe(300);
    expect(nextWpm(250, 2, 3)).toBe(250);
    expect(nextWpm(250, 1, 3)).toBe(225);
    expect(nextWpm(250, 0, 3)).toBe(225);
  });

  it('stays inside the steps', () => {
    expect(nextWpm(700, 3, 3)).toBe(700);
    expect(nextWpm(100, 0, 3)).toBe(100);
  });
});

describe('game', () => {
  const answerAll = (s: ReturnType<typeof createGame>, right: number) => {
    const p = currentPassage(s)!;
    return p.questions.reduce((st, q, i) => pick(st, i < right ? q.answer : (q.answer + 1) % q.options.length).state, s);
  };

  it('deals distinct passages of the chosen length with shuffled options', () => {
    const g = createGame(normalizeSettings({ length: 'medium' }), seededRng(3));
    expect(g.passages).toHaveLength(PASSAGES_PER_GAME);
    expect(new Set(g.passages.map((p) => p.id)).size).toBe(PASSAGES_PER_GAME);
    for (const p of g.passages) {
      expect(p.length).toBe('medium');
      const src = PASSAGES.find((x) => x.id === p.id)!;
      p.questions.forEach((q, i) => expect(q.options[q.answer]).toBe(src.questions[i].options[0]));
    }
  });

  it('ignores bad answers and answers past the last question', () => {
    let g = createGame(normalizeSettings({}), seededRng(1));
    expect(pick(g, 7).state).toBe(g);
    g = answerAll(g, 3);
    expect(pick(g, 0).state).toBe(g);
  });

  it('only finishes a passage once every question is answered, and adapts the speed', () => {
    let g = createGame(normalizeSettings({ startWpm: 200 }), seededRng(2));
    expect(finishPassage(g, 200, 30000, true).result).toBeUndefined();
    g = answerAll(g, 3);
    const r = finishPassage(g, 200, 30000, true);
    expect(r.result).toEqual({ wpm: 200, readMs: 30000, right: 3, questions: 3 });
    expect(r.state.wpm).toBe(225);
    expect(r.state.picks).toEqual([]);
    const fixed = finishPassage(g, 200, 30000, false);
    expect(fixed.state.wpm).toBe(200);
  });

  it('caps the counted speed and summarizes', () => {
    let g = createGame(normalizeSettings({ startWpm: 300 }), seededRng(4));
    const speeds = [300, 5000, 150];
    const rights = [3, 1, 2];
    for (let i = 0; i < 3; i++) g = finishPassage(answerAll(g, rights[i]), speeds[i], 1000, false).state;
    expect(isOver(g)).toBe(true);
    expect(g.results.map((r) => r.wpm)).toEqual([300, MAX_WPM, 150]);
    expect(summarize(g.results)).toEqual({ passages: 3, right: 6, questions: 9, wpm: Math.round((300 + MAX_WPM + 150) / 3), share: 6 / 9, topWpm: MAX_WPM });
  });
});
