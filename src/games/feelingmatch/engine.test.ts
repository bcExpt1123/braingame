import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { BONUS_MS, buildRound, createGame, currentRound, EXPRESSIONS, isOver, LOOKALIKES, makePeople, MAX_BONUS, pick, speedBonus, summarize } from './engine';
import { canChoose, CHOICE_COUNTS, DEFAULT_SETTINGS, EXPRESSION_SETS, normalizeSettings, ROUNDS, setOf } from './settings';

describe('feeling match rounds', () => {
  it('shows one match among different people with different expressions', () => {
    const rng = seededRng(1);
    for (const set of EXPRESSION_SETS) {
      for (const choices of CHOICE_COUNTS.filter((n) => canChoose(set.id, n))) {
        for (const e of set.expressions) {
          const r = buildRound(e, normalizeSettings({ set: set.id, choices }), rng);
          expect(r.choices).toHaveLength(choices);
          expect(r.choices[r.answer].expression).toBe(e);
          expect(new Set(r.choices.map((c) => c.expression)).size).toBe(choices);
          for (const c of r.choices) expect(set.expressions).toContain(c.expression);
          const people = [r.target, ...r.choices].map((c) => `${c.person.hair}-${c.person.skin}`);
          expect(new Set(people).size).toBe(choices + 1);
        }
      }
    }
  });
  it('always offers a look-alike expression when the set has one', () => {
    const rng = seededRng(2);
    const s = normalizeSettings({ set: 'subtle', choices: 3 });
    for (const e of EXPRESSIONS) {
      for (let i = 0; i < 20; i++) {
        expect(buildRound(e, s, rng).choices.some((c) => LOOKALIKES[e].includes(c.expression))).toBe(true);
      }
    }
  });
  it('makes people who differ in hair or skin', () => {
    const people = makePeople(7, seededRng(3));
    expect(new Set(people.map((p) => `${p.hair}-${p.skin}`)).size).toBe(7);
  });
  it('meets every expression about equally often', () => {
    const s = createGame(DEFAULT_SETTINGS, seededRng(4));
    expect(s.rounds).toHaveLength(ROUNDS);
    const counts = setOf('wide').expressions.map((e) => s.rounds.filter((r) => r.target.expression === e).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });
  it('puts the match in every position', () => {
    const rng = seededRng(5);
    const at = new Set(Array.from({ length: 100 }, () => buildRound('sad', DEFAULT_SETTINGS, rng).answer));
    expect(at.size).toBe(DEFAULT_SETTINGS.choices);
  });
});

describe('feeling match picks', () => {
  it('gives a speed bonus that falls to zero', () => {
    expect(speedBonus(0)).toBe(MAX_BONUS);
    expect(speedBonus(BONUS_MS / 2)).toBe(Math.round(MAX_BONUS / 2));
    expect(speedBonus(BONUS_MS + 1)).toBe(0);
  });
  it('plays a full round and sums it up', () => {
    let s = createGame(DEFAULT_SETTINGS, seededRng(6));
    while (!isOver(s)) {
      const r = currentRound(s)!;
      const wrong = s.picks.length === 5;
      s = pick(s, wrong ? (r.answer + 1) % r.choices.length : r.answer, 2000).state;
    }
    const sum = summarize(s.picks);
    expect(sum).toMatchObject({ rounds: ROUNDS, correct: ROUNDS - 1, accuracy: 95, bestStreak: ROUNDS - 6, medianRtMs: 2000, bonus: (ROUNDS - 1) * speedBonus(2000) });
    const miss = s.picks[5];
    expect(miss).toMatchObject({ correct: false, bonus: 0, expected: s.rounds[5].target.expression });
    expect(sum.mixUp).toBe(`${miss.expected} → ${miss.said}`);
    expect(sum.byExpression.reduce((n, e) => n + e.total, 0)).toBe(ROUNDS);
    expect(pick(s, 0, 10).pick).toBeUndefined();
  });
  it('ignores picks out of range', () => {
    const s = createGame(DEFAULT_SETTINGS, seededRng(7));
    expect(pick(s, 4, 10).pick).toBeUndefined();
    expect(pick(s, -1, 10).pick).toBeUndefined();
    expect(summarize([])).toMatchObject({ accuracy: 0, mixUp: null, byExpression: [] });
  });
});

describe('feeling match settings', () => {
  it('normalizes unknown values', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ set: 'x', choices: 5, showMs: 1 })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ set: 'subtle', choices: '6', showMs: 500 })).toEqual({ set: 'subtle', choices: 6, showMs: 500 });
  });
  it('never asks for more choices than the set has expressions', () => {
    expect(normalizeSettings({ set: 'basic', choices: 6 }).choices).toBe(4);
    for (const s of EXPRESSION_SETS) expect(canChoose(s.id, DEFAULT_SETTINGS.choices)).toBe(true);
  });
});
