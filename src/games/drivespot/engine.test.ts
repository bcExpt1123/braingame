import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  advance,
  CAR_Y,
  createGame,
  finishDrive,
  isOver,
  laneOffset,
  LEAD_MS,
  makeLook,
  nearestLiveSign,
  PASS_BEHIND,
  ROAD_HALF,
  roadCenter,
  sameLook,
  SIGN_OFFSET,
  SIGN_R,
  STEER_EXTRA,
  summarize,
  tapSign,
  VIEW_W,
  type DriveState,
  type Look,
} from './engine';
import { normalizeSettings, REDUCED_MOTION_SPEED, speedOf } from './settings';

const settings = normalizeSettings({ speed: 'medium', lengthSec: 60, frequency: 'medium' });

/** Drives `ms` steering toward the road's middle (a perfect driver). */
function drive(state: DriveState, ms: number, rng = seededRng(99), opts: { capped?: boolean } = {}) {
  let st = state;
  const events = [];
  for (let t = 0; t < ms; t += 10) {
    const off = st.x - roadCenter(st, st.s);
    const r = advance(st, 10, Math.abs(off) < 1 ? 0 : -Math.sign(off), settings, { rng, capped: opts.capped });
    st = r.state;
    events.push(...r.events);
  }
  return { state: st, events };
}

describe('drive & spot settings', () => {
  it('fills defaults and drops bad values', () => {
    expect(normalizeSettings({ speed: 'warp', lengthSec: 5, frequency: 'always' })).toEqual({ speed: 'medium', lengthSec: 60, frequency: 'medium' });
    expect(normalizeSettings({ speed: 'fast', lengthSec: '120', frequency: 'high' })).toEqual({ speed: 'fast', lengthSec: 120, frequency: 'high' });
  });
  it('caps the speed with reduced motion', () => {
    expect(speedOf(normalizeSettings({ speed: 'fast' }), true)).toBe(REDUCED_MOTION_SPEED);
    expect(speedOf(normalizeSettings({ speed: 'fast' }))).toBe(175);
  });
});

describe('drive & spot road', () => {
  it('starts straight and stays on screen with room for signs', () => {
    const st = createGame(settings, seededRng(1));
    expect(roadCenter(st, 0)).toBe(VIEW_W / 2);
    for (let z = 0; z < 50_000; z += 7) {
      const c = roadCenter(st, z);
      expect(c - SIGN_OFFSET - SIGN_R).toBeGreaterThan(0);
      expect(c + SIGN_OFFSET + SIGN_R).toBeLessThan(VIEW_W);
    }
  });
  it('never bends faster than the car can steer, at any speed', () => {
    const st = createGame(settings, seededRng(2));
    let maxSlope = 0;
    for (let z = 0; z < 50_000; z += 1) maxSlope = Math.max(maxSlope, Math.abs(roadCenter(st, z + 1) - roadCenter(st, z)));
    // Lateral speed needed = slope × speed; the car steers at speed + STEER_EXTRA.
    expect(maxSlope).toBeLessThan(1);
    expect(maxSlope * 175).toBeLessThan(175 + STEER_EXTRA);
  });
  it('is different each drive', () => {
    const a = createGame(settings, seededRng(3));
    const b = createGame(settings, seededRng(4));
    expect(roadCenter(a, 2000)).not.toBeCloseTo(roadCenter(b, 2000));
  });
});

describe('drive & spot signs', () => {
  it('makes about a third targets, and most others share a feature with the target', () => {
    const target: Look = { shape: 'triangle', color: 'blue' };
    const rng = seededRng(5);
    const looks = Array.from({ length: 4000 }, () => makeLook(target, rng));
    const targets = looks.filter((l) => sameLook(l, target)).length / looks.length;
    expect(targets).toBeGreaterThan(0.31);
    expect(targets).toBeLessThan(0.39);
    const others = looks.filter((l) => !sameLook(l, target));
    const sharing = others.filter((l) => l.shape === target.shape || l.color === target.color).length / others.length;
    expect(sharing).toBeGreaterThan(0.8);
  });

  it('waits 1.5 s before the first sign, then spawns them at the set rate', () => {
    let st = createGame(settings, seededRng(6));
    st = drive(st, LEAD_MS - 20).state;
    expect(st.nextId).toBe(1);
    st = drive(st, 40).state;
    expect(st.nextId).toBe(2);
    // Medium: one every 1.8–2.6 s.
    st = drive(st, 20_000).state;
    const made = st.nextId - 1;
    expect(made).toBeGreaterThanOrEqual(1 + Math.floor(20 / 2.6));
    expect(made).toBeLessThanOrEqual(1 + Math.ceil(20 / 1.8));
  });

  it('counts targets that go by untapped as missed and others as ignored', () => {
    const r = drive(createGame(settings, seededRng(7)), 30_000);
    const st = r.state;
    const missed = r.events.filter((e) => e.type === 'sign' && e.result === 'missed').length;
    const ignored = r.events.filter((e) => e.type === 'sign' && e.result === 'ignored').length;
    expect(missed).toBe(st.missed);
    expect(ignored).toBe(st.ignored);
    expect(st.missed + st.ignored + st.signs.length).toBe(st.nextId - 1);
    for (const sg of st.signs) expect(st.s - sg.z).toBeLessThanOrEqual(PASS_BEHIND);
  });

  it('catches a live target and marks a wrong tap; each sign only once', () => {
    let st = drive(createGame(settings, seededRng(8)), 12_000).state;
    const sg = nearestLiveSign(st)!;
    expect(sg).toBeDefined();
    const r = tapSign(st, sg.id);
    expect(r.event?.type).toBe('sign');
    st = r.state;
    if (sg.isTarget) {
      expect(st.caught).toBe(1);
      expect(st.catchMs).toHaveLength(1);
    } else expect(st.wrong).toBe(1);
    expect(tapSign(st, sg.id).state).toBe(st);
    expect(tapSign(st, 9999).state).toBe(st);
    // A tapped sign is not counted again when it goes by: every sign ends up counted exactly once.
    const after = drive(st, 6000).state;
    expect(after.signs.find((x) => x.id === sg.id)).toBeUndefined();
    const live = after.signs.filter((x) => x.status === 'live').length;
    expect(after.missed + after.ignored + after.caught + after.wrong + live).toBe(after.nextId - 1);
  });

  it('picks the sign nearest the car that is on screen', () => {
    const st = drive(createGame(settings, seededRng(9)), 15_000).state;
    const n = nearestLiveSign(st);
    const onScreen = st.signs.filter((s) => s.status === 'live' && CAR_Y - (s.z - st.s) >= SIGN_R);
    if (onScreen.length) expect(n!.z).toBe(Math.min(...onScreen.map((s) => s.z)));
  });
});

describe('drive & spot driving', () => {
  it('scrolls by speed × time and stops at the end', () => {
    let st = createGame(settings, seededRng(10));
    st = advance(st, 1000, 0, settings, { rng: seededRng(1) }).state;
    expect(st.s).toBeCloseTo(130);
    expect(st.playedMs).toBeCloseTo(1000);
    st = advance(st, 1000, 0, settings, { capped: true, rng: seededRng(1) }).state;
    expect(st.s).toBeCloseTo(130 + REDUCED_MOTION_SPEED);
    st = { ...st, playedMs: 59_990 };
    st = advance(st, 100, 0, settings).state;
    expect(st.playedMs).toBeCloseTo(60_000);
    expect(isOver(st, settings)).toBe(true);
  });

  it('a careful driver stays on the road the whole way', () => {
    const r = drive(createGame(normalizeSettings({ speed: 'fast' }), seededRng(11)), 30_000);
    expect(r.state.exits).toBe(0);
    expect(summarize(r.state).onRoadPct).toBe(100);
  });

  it('counts leaving the road and the time off it', () => {
    let st = createGame(settings, seededRng(12));
    const events = [];
    // Hard left for 1 s: off the road (the road starts straight).
    for (let i = 0; i < 100; i++) {
      const r = advance(st, 10, -1, settings, { rng: seededRng(i) });
      st = r.state;
      events.push(...r.events);
    }
    expect(st.offRoad).toBe(true);
    expect(st.exits).toBe(1);
    expect(Math.abs(laneOffset(st))).toBeGreaterThan(1);
    expect(events.filter((e) => e.type === 'left_road')).toHaveLength(1);
    const back = drive(st, 3000);
    const onRoadEvent = back.events.find((e) => e.type === 'back_on_road');
    expect(onRoadEvent).toBeDefined();
    expect(back.state.exits).toBe(1);
    const s = summarize(back.state);
    expect(s.onRoadPct).toBeLessThan(100);
    expect(s.onRoadPct).toBeGreaterThan(50);
  });

  it('keeps the car inside the view', () => {
    let st = createGame(settings, seededRng(13));
    for (let i = 0; i < 300; i++) st = advance(st, 10, 1, settings, { rng: seededRng(i) }).state;
    expect(st.x).toBeLessThanOrEqual(VIEW_W);
    expect(st.x - roadCenter(st, st.s)).toBeGreaterThan(ROAD_HALF);
  });

  it('closes an off-road stretch at the end', () => {
    const st = { ...createGame(settings, seededRng(14)), offRoad: true, offSinceMs: 1000, playedMs: 4000 };
    const r = finishDrive(st);
    expect(r.state.offRoad).toBe(false);
    expect(r.events).toEqual([{ type: 'back_on_road', offMs: 3000 }]);
    expect(finishDrive(r.state).events).toEqual([]);
  });

  it('summarizes catches and the median catch time', () => {
    const st = { ...createGame(settings), caught: 3, missed: 1, wrong: 2, catchMs: [900, 400, 1200], playedMs: 1000, onRoadMs: 750 };
    expect(summarize(st)).toEqual({ caught: 3, targets: 4, missed: 1, wrong: 2, catchRate: 75, onRoadPct: 75, exits: 0, medianCatchMs: 900 });
  });
});
