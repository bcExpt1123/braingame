import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { ballAt, checkAnswer, dealNumbers, expectedAnswer, HIGH_PEAK_Y, LOW_PEAK_Y, planJuggle, REST_MS, REST_Y, SETTLE_MS, slotX, summarize } from './engine';
import { BALL_COUNTS, describeSettings, JUGGLE_TIMES, normalizeSettings, studyMs } from './settings';

describe('settings', () => {
  it('fills defaults and rejects values out of range', () => {
    expect(normalizeSettings(undefined)).toEqual({ balls: 5, juggleSec: 6, order: 'forward' });
    expect(normalizeSettings({ balls: 9, juggleSec: 4, order: 'sideways' })).toEqual({ balls: 5, juggleSec: 6, order: 'forward' });
    expect(normalizeSettings({ balls: '8', juggleSec: 10, order: 'reverse' })).toEqual({ balls: 8, juggleSec: 10, order: 'reverse' });
    expect(describeSettings(normalizeSettings({ balls: 3, juggleSec: 3, order: 'reverse' }))).toBe('3 balls · 3 s · reverse');
  });
  it('gives more time to study more balls', () => {
    expect(studyMs(3)).toBe(2800);
    expect(studyMs(8)).toBe(5800);
  });
});

describe('numbers', () => {
  it('deals different digits', () => {
    const rng = seededRng(1);
    for (let k = 0; k < 200; k++) {
      const n = BALL_COUNTS[k % BALL_COUNTS.length];
      const nums = dealNumbers(n, rng);
      expect(nums).toHaveLength(n);
      expect(new Set(nums).size).toBe(n);
      expect(nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 9)).toBe(true);
    }
  });
  it('asks for the numbers as shown or backwards', () => {
    expect(expectedAnswer([4, 7, 1], 'forward')).toEqual([4, 7, 1]);
    expect(expectedAnswer([4, 7, 1], 'reverse')).toEqual([1, 7, 4]);
  });
});

describe('juggle plan', () => {
  const plans = BALL_COUNTS.flatMap((n) => JUGGLE_TIMES.map((sec, k) => planJuggle(n, sec * 1000, seededRng(n * 10 + k))));

  it('trades places in pairs and ends with every ball in its own slot', () => {
    for (const plan of plans) {
      expect(plan.throws.length % 2).toBe(0);
      expect([...plan.finalSlots].sort()).toEqual(plan.finalSlots.map((_, i) => i));
      // Following the throws ball by ball gives the final slots.
      const slots = plan.finalSlots.map((_, i) => i);
      for (const th of plan.throws) {
        expect(th.from).toBe(slots[th.ball]);
        slots[th.ball] = th.to;
        expect(th.to).not.toBe(th.from);
      }
      expect(slots).toEqual(plan.finalSlots);
    }
  });
  it('never throws a ball that is still in the air, and lets it rest between flights', () => {
    for (const plan of plans) {
      for (let b = 0; b < plan.balls; b++) {
        const own = plan.throws.filter((t) => t.ball === b);
        for (let i = 1; i < own.length; i++) expect(own[i].start).toBeGreaterThanOrEqual(own[i - 1].end + REST_MS);
      }
    }
  });
  it('lands everything before the juggle ends, and never ends where it began', () => {
    for (const plan of plans) {
      expect(plan.throws.length).toBeGreaterThan(0);
      for (const th of plan.throws) expect(th.end).toBeLessThanOrEqual(plan.durationMs - SETTLE_MS);
      expect(plan.finalSlots.some((s, i) => s !== i)).toBe(true);
    }
  });
  it('has several pairs in the air at once with more balls', () => {
    const plan = planJuggle(8, 10000, seededRng(5));
    const busiest = Math.max(...plan.throws.map((a) => plan.throws.filter((b) => b.start <= a.start && a.start < b.end).length));
    expect(busiest).toBeGreaterThanOrEqual(4);
    // 10 s of juggling with 8 balls is a lot of trades.
    expect(plan.throws.length / 2).toBeGreaterThan(15);
  });
  it('flies each pair on one high and one low arc', () => {
    for (const plan of plans) {
      for (let i = 0; i < plan.throws.length; i++) {
        const a = plan.throws[i];
        const partner = plan.throws.find((b) => b !== a && b.start === a.start && b.from === a.to && b.to === a.from)!;
        expect(partner).toBeDefined();
        expect(partner.high).toBe(!a.high);
      }
    }
  });
});

describe('ball positions', () => {
  const plan = planJuggle(5, 6000, seededRng(3));
  it('starts in order, ends in the final slots', () => {
    for (let b = 0; b < 5; b++) {
      expect(ballAt(plan, b, 0).flight === null || ballAt(plan, b, 0).progress === 0).toBe(true);
      const end = ballAt(plan, b, plan.durationMs);
      expect(end).toMatchObject({ x: slotX(plan.finalSlots[b], 5), y: REST_Y, flight: null });
    }
  });
  it('rises to the arc’s peak halfway and lands on the slot it was thrown to', () => {
    const th = plan.throws[0];
    const mid = ballAt(plan, th.ball, (th.start + th.end) / 2);
    expect(mid.y).toBeCloseTo(th.high ? HIGH_PEAK_Y : LOW_PEAK_Y);
    expect(mid.x).toBeCloseTo((slotX(th.from, 5) + slotX(th.to, 5)) / 2);
    const landed = ballAt(plan, th.ball, th.end);
    expect(landed.x).toBeCloseTo(slotX(th.to, 5));
    expect(landed.y).toBe(REST_Y);
  });
  it('moves without jumps', () => {
    for (let b = 0; b < 5; b++) {
      let prev = ballAt(plan, b, 0);
      for (let t = 10; t <= plan.durationMs; t += 10) {
        const cur = ballAt(plan, b, t);
        expect(Math.hypot(cur.x - prev.x, cur.y - prev.y)).toBeLessThan(0.05);
        prev = cur;
      }
    }
  });
});

describe('answers', () => {
  it('counts a number only in its own place', () => {
    expect(checkAnswer([4, 7, 1, 9], [4, 7, 1, 9], 'forward')).toMatchObject({ correct: 4, perfect: true });
    expect(checkAnswer([4, 7, 1, 9], [7, 4, 1, 9], 'forward')).toMatchObject({ correct: 2, perfect: false });
    expect(checkAnswer([4, 7, 1, 9], [9, 1, 7, 4], 'reverse')).toMatchObject({ correct: 4, perfect: true, expected: [9, 1, 7, 4] });
    expect(checkAnswer([4, 7, 1, 9], [4, 7, 1, 9], 'reverse').correct).toBe(0);
  });
  it('sums rounds and shows which places go wrong', () => {
    const s = summarize([checkAnswer([1, 2, 3], [1, 2, 3], 'forward'), checkAnswer([4, 5, 6], [4, 6, 5], 'forward')]);
    expect(s).toEqual({ rounds: 2, perfect: 1, correct: 4, total: 6, accuracy: 67, byPlace: [100, 50, 50] });
    expect(summarize([])).toEqual({ rounds: 0, perfect: 0, correct: 0, total: 0, accuracy: 0, byPlace: [] });
  });
});
