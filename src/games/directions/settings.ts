export const ROUTE_COUNTS = [5, 8, 12] as const;
export const MIN_STEPS = 3;
export const MAX_STEPS = 10;
/** Streets each way (crossings per side of the map). */
export const GRID_SIZES = [5, 6, 7] as const;

export const VOICES = [
  { id: 'written', label: 'Written', hint: 'Each direction is shown as text, one at a time' },
  { id: 'spoken', label: 'Spoken', hint: 'Each direction is read aloud, one at a time (needs sound)' },
] as const;
export type Voice = (typeof VOICES)[number]['id'];

export interface DirectionsSettings {
  routes: number;
  /** Directions per route. */
  steps: number;
  grid: number;
  voice: Voice;
  /** Keep the map on screen while the directions are given. Off: follow them from memory. */
  showMap: boolean;
}

export const DEFAULT_SETTINGS: DirectionsSettings = {
  routes: 8,
  steps: 5,
  grid: 6,
  voice: 'written',
  showMap: true,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (value == null || value === '' || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): DirectionsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof DirectionsSettings, unknown>>;
  const routes = Number(r.routes);
  const grid = Number(r.grid);
  return {
    routes: (ROUTE_COUNTS as readonly number[]).includes(routes) ? routes : DEFAULT_SETTINGS.routes,
    steps: clampInt(r.steps, MIN_STEPS, MAX_STEPS, DEFAULT_SETTINGS.steps),
    grid: (GRID_SIZES as readonly number[]).includes(grid) ? grid : DEFAULT_SETTINGS.grid,
    voice: VOICES.some((v) => v.id === r.voice) ? (r.voice as Voice) : DEFAULT_SETTINGS.voice,
    showMap: typeof r.showMap === 'boolean' ? r.showMap : DEFAULT_SETTINGS.showMap,
  };
}

export function describeSettings(s: DirectionsSettings): string {
  return `${s.routes} routes · ${s.steps} steps · ${s.grid}×${s.grid} streets · ${s.voice} · ${s.showMap ? 'map shown' : 'map hidden'}`;
}
