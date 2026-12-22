import type { Expression } from './engine';

/** Which expressions can come up. Each set adds to the one before; the last ones differ only a little. */
export const EXPRESSION_SETS = [
  { id: 'basic', label: 'Basic', expressions: ['happy', 'sad', 'angry', 'surprised'] },
  { id: 'wide', label: 'Wide', expressions: ['happy', 'sad', 'angry', 'surprised', 'scared', 'disgusted'] },
  { id: 'subtle', label: 'Subtle', expressions: ['happy', 'sad', 'angry', 'surprised', 'scared', 'disgusted', 'calm', 'smug', 'sleepy', 'worried'] },
] as const satisfies readonly { id: string; label: string; expressions: readonly Expression[] }[];
export type SetId = (typeof EXPRESSION_SETS)[number]['id'];

export const CHOICE_COUNTS = [3, 4, 6] as const;
/** How long the face to match is shown, ms. */
export const SHOW_TIMES = [500, 1000, 2000] as const;

export const ROUNDS = 20;

export interface FeelingMatchSettings {
  set: SetId;
  choices: number;
  showMs: number;
}

export const DEFAULT_SETTINGS: FeelingMatchSettings = {
  set: 'wide',
  choices: 4,
  showMs: 1000,
};

export function setOf(id: SetId) {
  return EXPRESSION_SETS.find((s) => s.id === id) ?? EXPRESSION_SETS[1];
}

/** Every choice shows a different expression, so there can't be more choices than expressions. */
export const canChoose = (set: SetId, choices: number) => choices <= setOf(set).expressions.length;

export function normalizeSettings(raw: unknown): FeelingMatchSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FeelingMatchSettings>;
  const set = EXPRESSION_SETS.some((s) => s.id === r.set) ? (r.set as SetId) : DEFAULT_SETTINGS.set;
  const choices = Number(r.choices);
  const showMs = Number(r.showMs);
  return {
    set,
    choices: (CHOICE_COUNTS as readonly number[]).includes(choices) && canChoose(set, choices) ? choices : DEFAULT_SETTINGS.choices,
    showMs: (SHOW_TIMES as readonly number[]).includes(showMs) ? showMs : DEFAULT_SETTINGS.showMs,
  };
}

export function describeSettings(s: FeelingMatchSettings): string {
  return `${setOf(s.set).label.toLowerCase()} expressions · ${s.choices} choices · ${s.showMs / 1000} s`;
}
