export const TRIAL_COUNTS = [16, 24, 40] as const;

export const ANGLE_MODES = [
  { id: 'right', label: '90° steps', name: '90° steps', hint: '0°, 90°, 180° or 270°' },
  { id: 'any', label: 'Any angle', name: 'any angle', hint: 'steps of 30°' },
] as const;
export type AngleMode = (typeof ANGLE_MODES)[number]['id'];

export const SHAPES = [
  { id: 'hand', label: 'Hands', name: 'hand', question: 'a left or a right hand?', hint: 'Back of the hand, nails showing' },
  { id: 'foot', label: 'Feet', name: 'foot', question: 'a left or a right foot?', hint: 'Footprint seen from above' },
  { id: 'figure', label: 'Figures', name: 'figure', question: 'is the raised arm the left or the right one?', hint: 'Seen from behind' },
  { id: 'car', label: 'Cars', name: 'car', question: 'is the driver on the left or the right?', hint: 'Seen from above' },
] as const;
export type ShapeKind = (typeof SHAPES)[number]['id'];
export const SHAPE_IDS = SHAPES.map((s) => s.id) as ShapeKind[];

export interface LeftRightSettings {
  trials: number;
  angles: AngleMode;
  /** At least one; kept in the order of SHAPES. */
  shapes: ShapeKind[];
}

export const DEFAULT_SETTINGS: LeftRightSettings = {
  trials: 24,
  angles: 'any',
  shapes: [...SHAPE_IDS],
};

export function angleModeName(mode: AngleMode): string {
  return ANGLE_MODES.find((m) => m.id === mode)?.name ?? mode;
}

export function shapeLabel(kind: ShapeKind): string {
  return SHAPES.find((s) => s.id === kind)?.label ?? kind;
}

export function normalizeSettings(raw: unknown): LeftRightSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof LeftRightSettings, unknown>>;
  const trials = Number(r.trials);
  const picked = Array.isArray(r.shapes) ? SHAPE_IDS.filter((id) => (r.shapes as unknown[]).includes(id)) : [];
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    angles: ANGLE_MODES.some((m) => m.id === r.angles) ? (r.angles as AngleMode) : DEFAULT_SETTINGS.angles,
    shapes: picked.length ? picked : [...DEFAULT_SETTINGS.shapes],
  };
}

export function describeShapes(shapes: readonly ShapeKind[]): string {
  return shapes.length === SHAPE_IDS.length ? 'all shapes' : shapes.map(shapeLabel).join(', ').toLowerCase();
}

export function describeSettings(s: LeftRightSettings): string {
  return `${s.trials} trials · ${angleModeName(s.angles)} · ${describeShapes(s.shapes)}`;
}
