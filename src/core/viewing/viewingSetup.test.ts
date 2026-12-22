import { beforeEach, describe, expect, it, vi } from 'vitest';

// Tests run without a DOM: give them an in-memory localStorage.
const mem = new Map<string, string>();
const storage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
};
vi.stubGlobal('window', { localStorage: storage, addEventListener: () => {}, removeEventListener: () => {} });
vi.stubGlobal('localStorage', storage);
import {
  CARD_WIDTH_MM,
  clearViewingSetup,
  currentPxPerMm,
  eccentricityDeg,
  formatDistance,
  formatDistanceShort,
  isValidSetup,
  loadViewingSetup,
  pxForEccentricity,
  pxPerMmFromCard,
  saveViewingSetup,
  sizeDeg,
  subscribeViewingSetup,
  type ViewingSetup,
} from './viewingSetup';

const setup: ViewingSetup = { pxPerMm: 4, distanceCm: 57.3, dpr: 1 };

describe('degrees from screen size', () => {
  it('turns the card width into pixels per mm', () => {
    expect(pxPerMmFromCard(CARD_WIDTH_MM * 4)).toBeCloseTo(4);
  });
  it('gives about 1° per cm at 57.3 cm', () => {
    // 10 mm = 40 px at 4 px/mm.
    expect(eccentricityDeg(40, setup)).toBeCloseTo(1, 2);
    expect(sizeDeg(40, setup)).toBeCloseTo(1, 2);
  });
  it('round-trips pixels and degrees', () => {
    for (const deg of [0.5, 3, 10, 25]) expect(eccentricityDeg(pxForEccentricity(deg, setup), setup)).toBeCloseTo(deg, 6);
  });
  it('grows with distance on screen and shrinks as you sit further back', () => {
    expect(eccentricityDeg(200, setup)).toBeGreaterThan(eccentricityDeg(100, setup));
    expect(eccentricityDeg(200, { ...setup, distanceCm: 100 })).toBeLessThan(eccentricityDeg(200, setup));
  });
  it('follows browser zoom through devicePixelRatio', () => {
    // Zoomed to 200%: a CSS pixel is twice as big, so there are half as many per mm.
    expect(currentPxPerMm(setup, 2)).toBeCloseTo(2);
    expect(eccentricityDeg(20, setup, 2)).toBeCloseTo(eccentricityDeg(40, setup, 1), 6);
  });
  it('labels distances in degrees, or as a share of the screen without a setup', () => {
    expect(formatDistance(40, setup, 1000)).toBe('1.0°');
    expect(formatDistance(180, null, 1000)).toBe('18% of screen width');
    expect(formatDistanceShort(180, null, 1000)).toBe('18%W');
  });
});

describe('saved setup', () => {
  beforeEach(() => {
    localStorage.clear();
    clearViewingSetup();
  });
  it('checks values', () => {
    expect(isValidSetup(setup)).toBe(true);
    expect(isValidSetup({ ...setup, distanceCm: 5 })).toBe(false);
    expect(isValidSetup({ ...setup, pxPerMm: Number.NaN })).toBe(false);
    expect(isValidSetup(null)).toBe(false);
  });
  it('saves, loads, tells listeners and forgets', () => {
    let calls = 0;
    const off = subscribeViewingSetup(() => calls++);
    expect(loadViewingSetup()).toBeNull();
    expect(saveViewingSetup(setup)).toBe(true);
    expect(loadViewingSetup()).toEqual(setup);
    clearViewingSetup();
    expect(loadViewingSetup()).toBeNull();
    expect(calls).toBe(2);
    off();
  });
  it('refuses a bad setup', () => {
    expect(saveViewingSetup({ ...setup, distanceCm: 500 })).toBe(false);
    expect(loadViewingSetup()).toBeNull();
  });
});
