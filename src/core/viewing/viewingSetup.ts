import { readJSON, removeKey, writeJSON } from '../storage/localStore';

/*
 * One-time viewing setup, shared by games that size things by viewing angle. The player matches a box on
 * screen to a bank card (a standard ID-1 card, 85.6 × 53.98 mm), which gives CSS pixels per millimetre,
 * then enters how far from the screen they sit. With both, a distance on screen can be shown in degrees
 * of viewing angle. Without them, games fall back to a share of the screen width.
 */

export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 53.98;
export const MIN_DISTANCE_CM = 20;
export const MAX_DISTANCE_CM = 150;
export const DEFAULT_DISTANCE_CM = 50;

export interface ViewingSetup {
  /** CSS pixels per millimetre when it was saved. */
  pxPerMm: number;
  /** Eyes to screen, cm. */
  distanceCm: number;
  /** devicePixelRatio when it was saved: browser zoom changes it, so the scale can follow. */
  dpr: number;
}

const KEY = 'viewing-setup';

/** CSS pixels per millimetre from the width the card box was matched at. */
export const pxPerMmFromCard = (cardWidthPx: number) => cardWidthPx / CARD_WIDTH_MM;

export function isValidSetup(v: unknown): v is ViewingSetup {
  const s = v as ViewingSetup | null;
  return (
    !!s &&
    typeof s === 'object' &&
    Number.isFinite(s.pxPerMm) &&
    s.pxPerMm > 0.5 &&
    s.pxPerMm < 40 &&
    Number.isFinite(s.distanceCm) &&
    s.distanceCm >= MIN_DISTANCE_CM &&
    s.distanceCm <= MAX_DISTANCE_CM &&
    Number.isFinite(s.dpr) &&
    s.dpr > 0
  );
}

/**
 * Pixels per mm right now. Browser zoom changes devicePixelRatio and the size of a CSS pixel together,
 * so the saved scale is adjusted by the ratio of the two.
 */
export function currentPxPerMm(setup: ViewingSetup, dpr: number): number {
  return (setup.pxPerMm * setup.dpr) / (dpr > 0 ? dpr : setup.dpr);
}

/** Angle in degrees between looking at a point and looking `px` CSS pixels away from it. */
export function eccentricityDeg(px: number, setup: ViewingSetup, dpr = setup.dpr): number {
  const mm = px / currentPxPerMm(setup, dpr);
  return (Math.atan(mm / (setup.distanceCm * 10)) * 180) / Math.PI;
}

/** CSS pixels from the point you look at to a spot `deg` degrees away. */
export function pxForEccentricity(deg: number, setup: ViewingSetup, dpr = setup.dpr): number {
  return Math.tan((deg * Math.PI) / 180) * setup.distanceCm * 10 * currentPxPerMm(setup, dpr);
}

/** Viewing angle an object `px` wide covers, centred in view, degrees. */
export function sizeDeg(px: number, setup: ViewingSetup, dpr = setup.dpr): number {
  const mm = px / currentPxPerMm(setup, dpr);
  return (2 * Math.atan(mm / 2 / (setup.distanceCm * 10)) * 180) / Math.PI;
}

/** A distance on screen as a readable label: "6.2°" with a setup, else "18% of screen width". */
export function formatDistance(px: number, setup: ViewingSetup | null, screenWidthPx: number, dpr?: number): string {
  if (setup) return `${eccentricityDeg(px, setup, dpr).toFixed(1)}°`;
  return `${Math.round((px / Math.max(1, screenWidthPx)) * 100)}% of screen width`;
}

/** The same as a short label for stats and logs: "6.2°" or "18%W". */
export function formatDistanceShort(px: number, setup: ViewingSetup | null, screenWidthPx: number, dpr?: number): string {
  if (setup) return `${eccentricityDeg(px, setup, dpr).toFixed(1)}°`;
  return `${Math.round((px / Math.max(1, screenWidthPx)) * 100)}%W`;
}

/* ---------- storage, shared by every open game ---------- */

const listeners = new Set<() => void>();
let cached: ViewingSetup | null | undefined;

export function loadViewingSetup(): ViewingSetup | null {
  if (cached === undefined) {
    const raw = readJSON<unknown>(KEY, null);
    cached = isValidSetup(raw) ? raw : null;
  }
  return cached;
}

export function saveViewingSetup(setup: ViewingSetup): boolean {
  if (!isValidSetup(setup)) return false;
  const ok = writeJSON(KEY, setup);
  cached = setup;
  listeners.forEach((l) => l());
  return ok;
}

export function clearViewingSetup(): void {
  removeKey(KEY);
  cached = null;
  listeners.forEach((l) => l());
}

export function subscribeViewingSetup(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key == null || e.key.endsWith(KEY)) {
      cached = undefined;
      listener();
    }
  };
  const win = typeof window === 'undefined' ? null : window;
  win?.addEventListener?.('storage', onStorage);
  return () => {
    listeners.delete(listener);
    win?.removeEventListener?.('storage', onStorage);
  };
}
