import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { BASE_BAND, closeness, createGame, isOver, newPlant, RESPAWN_MS, step, tapsOn, toggle, type GhState, type Plant } from './engine';
import { maxTaps, normalizeSettings } from './settings';

const settings = normalizeSettings({ pots: 3, durationSec: 60, speed: 'normal', band: 'normal' });

/** A game with a known plant in pot 0. */
function withPlant(plant: Partial<Plant>): GhState {
  const s = createGame(settings, seededRng(1));
  s.pots[0].plant = { id: 99, fill: 0.2, lo: 0.5, hi: 0.6, patienceMs: 10000, waitedMs: 0, level: 0, ...plant };
  return s;
}

describe('newPlant', () => {
  it('gets faster, narrower and less patient as the round goes on', () => {
    const rng = seededRng(5);
    const early = Array.from({ length: 300 }, () => newPlant(1, 0, 'normal', 'normal', rng));
    const late = Array.from({ length: 300 }, () => newPlant(1, 1, 'normal', 'normal', rng));
    const avg = (xs: Plant[], f: (p: Plant) => number) => xs.reduce((s, p) => s + f(p), 0) / xs.length;
    expect(avg(late, (p) => p.fill)).toBeGreaterThan(avg(early, (p) => p.fill) * 1.4);
    expect(avg(late, (p) => p.hi - p.lo)).toBeCloseTo(BASE_BAND.normal * 0.65, 5);
    expect(avg(early, (p) => p.hi - p.lo)).toBeCloseTo(BASE_BAND.normal, 5);
    expect(avg(late, (p) => p.patienceMs)).toBeLessThan(avg(early, (p) => p.patienceMs));
    for (const p of [...early, ...late]) {
      expect(p.lo).toBeGreaterThan(0.3);
      expect(p.hi).toBeLessThan(0.95);
    }
  });
});

describe('taps', () => {
  it('allows one fewer tap than pots', () => {
    expect([2, 3, 4, 5].map(maxTaps)).toEqual([1, 2, 3, 4]);
    let s = createGame(settings, seededRng(2));
    s = toggle(s, 0).state;
    s = toggle(s, 1).state;
    expect(tapsOn(s)).toBe(2);
    const r = toggle(s, 2);
    expect(r.event?.kind).toBe('busy');
    expect(tapsOn(r.state)).toBe(2);
  });
  it('blooms when stopped inside the band, with a closeness bonus', () => {
    let s = withPlant({ level: 0.55 });
    s = toggle(s, 0).state;
    const r = toggle(s, 0);
    expect(r.event).toMatchObject({ kind: 'bloom', points: 75, closeness: 1 });
    expect(r.state.blooms).toBe(1);
    expect(r.state.pots[0].plant).toBeNull();
    expect(r.state.pots[0].respawnMs).toBe(RESPAWN_MS);
    expect(closeness({ ...r.event!.plant!, level: 0.5 })).toBeCloseTo(0, 6);
  });
  it('just waits when stopped below the band', () => {
    let s = withPlant({ level: 0.3 });
    s = toggle(s, 0).state;
    const r = toggle(s, 0);
    expect(r.event?.kind).toBe('stop');
    expect(r.state.pots[0].plant?.id).toBe(99);
  });
  it('pays a growing streak bonus and resets it on a loss', () => {
    let s = withPlant({ level: 0.55 });
    s.streak = 2;
    s = toggle(toggle(s, 0).state, 0).state;
    expect(s.bloomPoints).toBe(75 + 20);
    expect(s.streak).toBe(3);
  });
  it('caps the streak bonus', () => {
    let s = withPlant({ level: 0.55 });
    s.streak = 25;
    s = toggle(toggle(s, 0).state, 0).state;
    expect(s.bloomPoints).toBe(75 + 100);
    expect(s.bestStreak).toBe(26);
  });
});

describe('step', () => {
  it('fills from elapsed time, not from how often it is called', () => {
    const a = step(toggle(withPlant({ fill: 0.1 }), 0).state, 2000).state;
    let b = toggle(withPlant({ fill: 0.1 }), 0).state;
    for (let i = 0; i < 125; i++) b = step(b, 16).state;
    expect(a.pots[0].plant!.level).toBeCloseTo(0.2, 6);
    expect(b.pots[0].plant!.level).toBeCloseTo(0.2, 6);
  });
  it('drowns a plant watered past its band, even in one long step', () => {
    const r = step(toggle(withPlant({ fill: 0.5, lo: 0.5, hi: 0.6 }), 0).state, 5000);
    expect(r.events.map((e) => e.kind)).toContain('drown');
    expect(r.state.drowned).toBe(1);
    expect(r.state.streak).toBe(0);
  });
  it('wilts a plant left waiting and brings a new one after a short wait', () => {
    const s = withPlant({ patienceMs: 1000 });
    s.pots[1].plant!.patienceMs = 60000;
    s.pots[2].plant!.patienceMs = 60000;
    const r = step(s, 1000);
    expect(r.events).toEqual([expect.objectContaining({ kind: 'wilt', pot: 0 })]);
    expect(r.state.pots[0].plant).toBeNull();
    const later = step(r.state, RESPAWN_MS + 20).state;
    expect(later.pots[0].plant).not.toBeNull();
    expect(later.pots[0].plant!.level).toBe(0);
  });
  it('does not use patience while watering', () => {
    const s = step(toggle(withPlant({ fill: 0.01, patienceMs: 500 }), 0).state, 3000).state;
    expect(s.pots[0].plant!.waitedMs).toBe(0);
    expect(s.wilted).toBeLessThanOrEqual(2);
  });
  it('stops at the end of the round', () => {
    const s = step(createGame(settings, seededRng(3)), 120000).state;
    expect(s.elapsedMs).toBe(60000);
    expect(isOver(s)).toBe(true);
    expect(toggle(s, 0).event).toBeNull();
  });
});
