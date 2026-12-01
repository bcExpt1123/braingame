import { describe, expect, it } from 'vitest';
import { answer, buildTrials, createGame, currentTrial, isCongruent, summarize, type Answer } from './engine';
import { normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so trial lists are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('buildTrials', () => {
  it('uses the exact mismatch share and only colors in play', () => {
    for (const [mismatchPct, expected] of [[50, 12], [75, 18]] as const) {
      const trials = buildTrials(normalizeSettings({ trials: 24, colors: 3, mismatchPct }), seeded(1));
      expect(trials).toHaveLength(24);
      expect(trials.filter((t) => !isCongruent(t))).toHaveLength(expected);
      const used = new Set(trials.flatMap((t) => [t.word, t.ink]));
      expect([...used].every((c) => ['red', 'blue', 'green'].includes(c))).toBe(true);
    }
  });
  it('never repeats the same word/ink pair back to back', () => {
    for (let seed = 0; seed < 50; seed++) {
      const trials = buildTrials(normalizeSettings({ trials: 48, colors: 3 }), seeded(seed));
      for (let i = 1; i < trials.length; i++) {
        expect(trials[i].word === trials[i - 1].word && trials[i].ink === trials[i - 1].ink).toBe(false);
      }
    }
  });
});

describe('answer', () => {
  it('advances on right and wrong answers and finishes on the last trial', () => {
    let s = createGame(normalizeSettings({ trials: 12, colors: 4 }), seeded(7));
    const first = currentTrial(s)!;
    const wrongColor = s.palette.find((c) => c !== first.ink)!;
    const miss = answer(s, wrongColor, 700);
    expect(miss.outcome).toBe('wrong');
    expect(miss.answer?.correct).toBe(false);
    s = miss.state;
    const outcomes: string[] = [];
    while (currentTrial(s)) {
      const r = answer(s, currentTrial(s)!.ink, 500);
      outcomes.push(r.outcome);
      s = r.state;
    }
    expect(outcomes.slice(0, -1).every((o) => o === 'correct')).toBe(true);
    expect(outcomes.at(-1)).toBe('done');
    expect(s.answers).toHaveLength(12);
  });
  it('ignores colors not in play and answers after the end', () => {
    let s = createGame(normalizeSettings({ trials: 12, colors: 3 }), seeded(3));
    expect(answer(s, 'orange', 400).outcome).toBe('ignored');
    while (currentTrial(s)) s = answer(s, currentTrial(s)!.ink, 400).state;
    expect(answer(s, 'red', 400).outcome).toBe('ignored');
  });
});

describe('summarize', () => {
  const a = (correct: boolean, congruent: boolean, rtMs: number): Answer => ({ picked: 'red', correct, congruent, rtMs });
  it('averages correct answers and measures interference', () => {
    const s = summarize([a(true, true, 500), a(true, true, 600), a(true, false, 700), a(true, false, 750), a(false, false, 300)]);
    expect(s).toEqual({
      answered: 5,
      correct: 4,
      errors: 1,
      accuracy: 80,
      meanRtMs: 638,
      congruentRtMs: 550,
      incongruentRtMs: 725,
      interferenceMs: 175,
    });
  });
  it('leaves interference unmeasured when one side has no correct answers', () => {
    const s = summarize([a(true, true, 500), a(false, false, 900)]);
    expect(s.incongruentRtMs).toBeNull();
    expect(s.interferenceMs).toBeNull();
    expect(summarize([]).accuracy).toBe(0);
  });
});
