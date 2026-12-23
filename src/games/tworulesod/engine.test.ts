import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, answerFor, buildTrials, createGame, currentStreak, currentTrial, isCapital, isVowel, QUADRANTS, summarize, SWITCH_SHARE, timeout, type OverdriveState } from './engine';

describe('rules', () => {
  it('answers each corner by its own question', () => {
    expect(answerFor('tl', 'a', 4)).toBe(true);
    expect(answerFor('tl', 'a', 5)).toBe(false);
    expect(answerFor('tr', 'e', 3)).toBe(true);
    expect(answerFor('tr', 'G', 3)).toBe(false);
    expect(answerFor('bl', 'G', 6)).toBe(true);
    expect(answerFor('bl', 'G', 5)).toBe(false);
    expect(answerFor('br', 'H', 2)).toBe(true);
    expect(answerFor('br', 'h', 2)).toBe(false);
    expect(isVowel('a') && isVowel('E') && !isVowel('r')).toBe(true);
    expect(isCapital('B') && !isCapital('b')).toBe(true);
  });
});

describe('buildTrials', () => {
  const trials = buildTrials(4000, seededRng(7));
  it('uses every corner, moves on about 60% of cards and labels each card right', () => {
    const steps = trials.slice(1);
    expect(steps.filter((t) => t.switched).length).toBe(Math.round(steps.length * SWITCH_SHARE));
    expect(trials[0].switched).toBe(false);
    for (let i = 1; i < trials.length; i++) {
      expect(trials[i].switched).toBe(trials[i].quadrant !== trials[i - 1].quadrant);
      expect(trials[i].answer).toBe(answerFor(trials[i].quadrant, trials[i].letter, trials[i].number));
      expect(trials[i].sameAsPrevRule).toBe(trials[i].switched && answerFor(trials[i - 1].quadrant, trials[i].letter, trials[i].number) === trials[i].answer);
    }
    for (const q of QUADRANTS) {
      const share = trials.filter((t) => t.quadrant === q).length / trials.length;
      expect(share).toBeGreaterThan(0.2);
      expect(share).toBeLessThan(0.3);
    }
  });
  it('makes every question yes about half the time', () => {
    for (const q of QUADRANTS) {
      const yes = trials.filter((t) => answerFor(q, t.letter, t.number)).length / trials.length;
      expect(Math.abs(yes - 0.5)).toBeLessThan(0.04);
    }
  });
});

describe('answering and summary', () => {
  it('records right, wrong and missed cards, streaks and per-corner results', () => {
    let s: OverdriveState = createGame(seededRng(3));
    for (let i = 0; i < 10; i++) s = answer(s, currentTrial(s)!.answer, 600 + i).state;
    expect(currentStreak(s.responses)).toBe(10);
    s = answer(s, !currentTrial(s)!.answer, 700).state;
    s = timeout(s).state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ answered: 12, correct: 10, wrong: 1, misses: 1, bestStreak: 10, streakBonuses: 2 });
    expect(QUADRANTS.reduce((t, q) => t + sum.byQuadrant[q].total, 0)).toBe(12);
    expect(sum.medianRtMs).toBe(605);
  });
});
