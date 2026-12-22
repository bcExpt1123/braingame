import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { buildLineup, createGame, currentRound, differences, FEATURE_KEYS, FEATURES, faceKey, pick, randomFace, summarize, variantOf, variationsFor } from './engine';
import { normalizeSettings } from './settings';

describe('face recall engine', () => {
  it('builds faces inside each feature range', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 50; i++) {
      const f = randomFace(rng);
      for (const k of FEATURE_KEYS) {
        expect(f[k]).toBeGreaterThanOrEqual(0);
        expect(f[k]).toBeLessThan(FEATURES[k]);
      }
    }
  });

  it('changes exactly the asked number of features', () => {
    const rng = seededRng(2);
    const target = randomFace(rng);
    for (const n of [1, 2, 3]) {
      for (let i = 0; i < 30; i++) expect(differences(target, variantOf(target, n, rng))).toHaveLength(n);
    }
  });

  it('builds distinct look-alikes, none equal to the target', () => {
    const rng = seededRng(3);
    const target = randomFace(rng);
    for (const changed of [1, 2, 3]) {
      const others = buildLineup(target, 9, changed, rng);
      expect(others).toHaveLength(8);
      const keys = new Set([faceKey(target), ...others.map(faceKey)]);
      expect(keys.size).toBe(9);
      for (const f of others) expect(differences(target, f)).toHaveLength(changed);
    }
  });

  it('starts with two plain rounds, then mixes the variations evenly', () => {
    const v = variationsFor(17, seededRng(4));
    expect(v).toHaveLength(17);
    expect(v.slice(0, 2)).toEqual(['none', 'none']);
    const rest = v.slice(2);
    expect(rest.filter((x) => x === 'turn')).toHaveLength(5);
    expect(rest.filter((x) => x === 'detail')).toHaveLength(5);
  });

  it('puts the target in the lineup and keeps pose the same for everyone', () => {
    const settings = normalizeSettings({ lineup: 6, similarity: 'high', rounds: 20 });
    const s = createGame(settings, seededRng(5));
    expect(s.rounds).toHaveLength(20);
    for (const r of s.rounds) {
      expect(r.lineup).toHaveLength(6);
      expect(faceKey(r.lineup[r.answer])).toBe(faceKey(r.target));
      if (r.variation === 'none') expect(r.lineupView).toEqual(r.studyView);
      if (r.variation === 'turn') expect(r.lineupView.turn).not.toBe(0);
      if (r.variation === 'detail') {
        const changed = Number(r.lineupView.glasses !== r.studyView.glasses) + Number(r.lineupView.smile !== r.studyView.smile);
        expect(changed).toBe(1);
      }
    }
  });

  it('scores picks and ends after the last round', () => {
    let s = createGame(normalizeSettings({ rounds: 10, lineup: 4 }), seededRng(6));
    for (let i = 0; i < 10; i++) {
      const r = currentRound(s)!;
      const idx = i < 7 ? r.answer : (r.answer + 1) % 4;
      const res = pick(s, idx, 800 + i);
      expect(res.pick?.correct).toBe(i < 7);
      s = res.state;
    }
    expect(s.over).toBe(true);
    expect(pick(s, 0, 100).pick).toBeUndefined();
    const sum = summarize(s.picks);
    expect(sum.correct).toBe(7);
    expect(sum.accuracy).toBe(70);
    expect(sum.bestStreak).toBe(7);
    expect(sum.medianRtMs).toBe(803);
  });

  it('ignores picks out of range', () => {
    const s = createGame(normalizeSettings({ lineup: 4 }), seededRng(7));
    expect(pick(s, 4, 10).pick).toBeUndefined();
    expect(pick(s, -1, 10).pick).toBeUndefined();
  });

  it('normalizes bad settings', () => {
    expect(normalizeSettings({ lineup: 5, delayMs: 'x', similarity: 'huge', rounds: 3 })).toEqual(normalizeSettings({}));
  });
});
