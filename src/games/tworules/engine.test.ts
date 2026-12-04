import { describe, expect, it } from 'vitest';
import { answer, answerFor, arrangeFlags, buildTrials, cardText, createGame, currentStreak, currentTrial, hasRun, isDone, MAX_RUN, summarize, timeout, type Trial, type TwoRulesState } from './engine';
import { describeSettings, normalizeSettings, TIMED_DECK } from './settings';

/** Deterministic RNG (mulberry32) so decks are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('arrangeFlags', () => {
  it('has exactly the share asked for and no run over the cap, even for long decks', () => {
    for (const steps of [23, 47, TIMED_DECK - 1]) {
      for (const pct of [25, 50, 75]) {
        for (let seed = 0; seed < 20; seed++) {
          const want = Math.round((steps * pct) / 100);
          const f = arrangeFlags(steps, want, seeded(seed * 7 + pct));
          expect(f).toHaveLength(steps);
          expect(f.filter(Boolean)).toHaveLength(want);
          expect(hasRun(f, MAX_RUN + 1)).toBe(false);
        }
      }
    }
  });
});

describe('switch order', () => {
  it('does not make a switch easier to predict from the step before', () => {
    for (const pct of [25, 50, 75]) {
      const after = { s: [0, 0], r: [0, 0] };
      const second = [0, 0];
      for (let seed = 0; seed < 2000; seed++) {
        const f = arrangeFlags(47, Math.round((47 * pct) / 100), seeded(seed + pct * 10000));
        for (let i = 1; i < f.length; i++) {
          const k = f[i - 1] ? after.s : after.r;
          k[0] += f[i] ? 1 : 0;
          k[1]++;
        }
        second[0] += f[0] ? 1 : 0;
        second[1]++;
      }
      const pS = after.s[0] / after.s[1];
      const pR = after.r[0] / after.r[1];
      // A shuffle of a fixed count is itself slightly anti-correlated, and the run cap adds a little
      // at 25% and 75%. With alternating runs of 1–4 the gap was 0.25 at 50% and 0.28 at 75%.
      expect(Math.abs(pS - pR)).toBeLessThan(pct === 50 ? 0.05 : 0.1);
      // The first step is no more likely to switch than any other.
      expect(Math.abs(second[0] / second[1] - pct / 100)).toBeLessThan(0.05);
    }
  });
});

describe('buildTrials', () => {
  it('switches halves exactly where marked, and every answer matches its half', () => {
    const t = buildTrials(48, 50, seeded(1));
    expect(t[0].switched).toBe(false);
    expect(t.filter((x) => x.switched)).toHaveLength(Math.round(47 / 2));
    t.forEach((x, i) => {
      if (i > 0) expect(x.half !== t[i - 1].half).toBe(x.switched);
      expect(x.answer).toBe(answerFor(x.half, x.letter, x.number));
      expect(x.congruent).toBe((x.number % 2 === 0) === ['A', 'E', 'U'].includes(x.letter));
    });
  });
  it('makes yes and no about equally likely for both questions', () => {
    const t = buildTrials(TIMED_DECK, 50, seeded(2));
    const share = (f: (x: Trial) => boolean) => t.filter(f).length / t.length;
    expect(share((x) => x.number % 2 === 0)).toBeGreaterThan(0.4);
    expect(share((x) => x.number % 2 === 0)).toBeLessThan(0.6);
    expect(share((x) => ['A', 'E', 'U'].includes(x.letter))).toBeGreaterThan(0.4);
    expect(share((x) => ['A', 'E', 'U'].includes(x.letter))).toBeLessThan(0.6);
    expect(share((x) => x.half === 'top')).toBeGreaterThan(0.3);
  });
  it('deals a fixed deck for card rounds and a long one for timed rounds', () => {
    expect(createGame(normalizeSettings({ length: '24' }), seeded(3))).toMatchObject({ fixedLength: true });
    expect(createGame(normalizeSettings({ length: '24' }), seeded(3)).trials).toHaveLength(24);
    const timed = createGame(normalizeSettings({ length: '90s' }), seeded(3));
    expect(timed.fixedLength).toBe(false);
    expect(timed.trials).toHaveLength(TIMED_DECK);
  });
});

describe('answer and timeout', () => {
  it('scores each card by its half and ends after the last card', () => {
    let s = createGame(normalizeSettings({ length: '24' }), seeded(4));
    const first = currentTrial(s)!;
    const r = answer(s, first.answer, 640.4);
    expect(r.response).toEqual({ result: 'correct', said: first.answer, rtMs: 640 });
    s = r.state;
    const t = currentTrial(s)!;
    const w = answer(s, !t.answer, 300);
    expect(w.response?.result).toBe('wrong');
    expect(currentStreak(w.state.responses)).toBe(0);
    s = timeout(w.state).state;
    expect(s.responses.at(-1)).toEqual({ result: 'miss', said: null, rtMs: null });
    while (!isDone(s)) s = answer(s, currentTrial(s)!.answer, 500).state;
    expect(answer(s, true, 1).done).toBe(true);
    expect(timeout(s).response).toBeUndefined();
  });
});

describe('summarize', () => {
  const card = (switched: boolean): Trial => ({ half: 'top', letter: 'A', number: 2, answer: true, switched, congruent: true });
  it('works out the switch cost, leaving the first card out of both kinds', () => {
    const state: TwoRulesState = {
      fixedLength: true,
      trials: [card(false), card(false), card(true), card(false), card(true), card(true)],
      responses: [
        { result: 'correct', said: true, rtMs: 300 },
        { result: 'correct', said: true, rtMs: 600 },
        { result: 'correct', said: true, rtMs: 900 },
        { result: 'correct', said: true, rtMs: 700 },
        { result: 'wrong', said: false, rtMs: 400 },
        { result: 'correct', said: true, rtMs: 1100 },
      ],
    };
    expect(summarize(state)).toEqual({
      answered: 6,
      correct: 5,
      wrong: 1,
      misses: 0,
      accuracy: 83,
      medianRtMs: 700,
      switchRtMs: 1000,
      repeatRtMs: 650,
      switchCostMs: 350,
      switchAccuracy: 67,
      repeatAccuracy: 100,
      bestStreak: 4,
      streakBonuses: 0,
    });
  });
  it('counts streak bonuses and reports no cost without both kinds', () => {
    const state: TwoRulesState = { fixedLength: true, trials: Array.from({ length: 10 }, () => card(false)), responses: Array.from({ length: 10 }, () => ({ result: 'correct' as const, said: true, rtMs: 500 })) };
    expect(summarize(state)).toMatchObject({ streakBonuses: 2, bestStreak: 10, switchCostMs: 0, switchRtMs: 0 });
  });
});

describe('settings and labels', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ length: '30', switchPct: 10 })).toEqual({ length: '48', switchPct: 50 });
    expect(normalizeSettings({ length: '60s', switchPct: '75' })).toEqual({ length: '60s', switchPct: 75 });
    expect(describeSettings(normalizeSettings(undefined))).toBe('48 cards · 50% switches');
  });
  it('writes a card for the log', () => {
    expect(cardText({ letter: 'G', number: 7, half: 'top' })).toBe('G7 top');
  });
});
