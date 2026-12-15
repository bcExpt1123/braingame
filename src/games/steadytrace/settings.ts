/** The arena is a fixed 400 × 300 space, scaled to fit the screen. */
export const ARENA_W = 400;
export const ARENA_H = 300;

export const RING_SIZES = [
  { id: 'large', label: 'Large', radius: 44 },
  { id: 'medium', label: 'Medium', radius: 36 },
  { id: 'small', label: 'Small', radius: 28 },
  { id: 'smaller', label: 'Smaller', radius: 22 },
  { id: 'smallest', label: 'Smallest', radius: 16 },
] as const;
export type RingSizeId = (typeof RING_SIZES)[number]['id'];

/** Starting cruise speed of the ring, arena units per second. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', unitsPerSec: 45 },
  { id: 'medium', label: 'Medium', unitsPerSec: 65 },
  { id: 'fast', label: 'Fast', unitsPerSec: 90 },
  { id: 'faster', label: 'Faster', unitsPerSec: 115 },
  { id: 'fastest', label: 'Fastest', unitsPerSec: 145 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];

export const DURATIONS = [30, 60, 90] as const;

export const CONTROLS = [
  { id: 'pointer', label: 'Mouse / touch', hint: 'Keep the pointer or your finger inside the ring' },
  { id: 'keys', label: 'Arrow keys', hint: 'Steer a dot with the arrow keys and keep it inside the ring' },
] as const;
export type ControlId = (typeof CONTROLS)[number]['id'];

export interface SteadyTraceSettings {
  size: RingSizeId;
  speed: SpeedId;
  /** Round length, seconds. */
  durationSec: number;
  control: ControlId;
}

export const DEFAULT_SETTINGS: SteadyTraceSettings = {
  size: 'large',
  speed: 'medium',
  durationSec: 60,
  control: 'pointer',
};

export function normalizeSettings(raw: unknown): SteadyTraceSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SteadyTraceSettings>;
  const d = Number(r.durationSec);
  return {
    size: RING_SIZES.some((s) => s.id === r.size) ? (r.size as RingSizeId) : DEFAULT_SETTINGS.size,
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
    durationSec: (DURATIONS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.durationSec,
    control: CONTROLS.some((c) => c.id === r.control) ? (r.control as ControlId) : DEFAULT_SETTINGS.control,
  };
}

export function sizeOf(id: RingSizeId) {
  return RING_SIZES.find((s) => s.id === id) ?? RING_SIZES[0];
}

export function speedOf(id: SpeedId) {
  return SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
}

export function describeSettings(s: SteadyTraceSettings): string {
  return `${sizeOf(s.size).label.toLowerCase()} ring · ${speedOf(s.speed).label.toLowerCase()} · ${s.durationSec} s${s.control === 'keys' ? ' · arrow keys' : ''}`;
}
