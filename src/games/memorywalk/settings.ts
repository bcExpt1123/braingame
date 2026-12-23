export const STOP_COUNTS = [5, 8, 12, 16, 20] as const;
/** How long each stop's item shows on the walk, ms. */
export const STOP_TIMES = [2000, 4000, 6000] as const;
export type RecallOrder = 'forward' | 'backward' | 'random';
export const RECALL_ORDERS: { id: RecallOrder; label: string }[] = [
  { id: 'forward', label: 'Forward' },
  { id: 'backward', label: 'Backward' },
  { id: 'random', label: 'Random' },
];
export type AnswerMode = 'pick' | 'type';
export const ANSWER_MODES: { id: AnswerMode; label: string }[] = [
  { id: 'pick', label: 'Pick' },
  { id: 'type', label: 'Type' },
];

export interface MemoryWalkSettings {
  stops: number;
  stopMs: number;
  order: RecallOrder;
  answer: AnswerMode;
}

export const DEFAULT_SETTINGS: MemoryWalkSettings = { stops: 8, stopMs: 4000, order: 'forward', answer: 'pick' };

export function normalizeSettings(raw: unknown): MemoryWalkSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (v: unknown, list: readonly number[], d: number) => (list.includes(Number(v)) ? Number(v) : d);
  return {
    stops: pick(r.stops, STOP_COUNTS, DEFAULT_SETTINGS.stops),
    stopMs: pick(r.stopMs, STOP_TIMES, DEFAULT_SETTINGS.stopMs),
    order: RECALL_ORDERS.some((o) => o.id === r.order) ? (r.order as RecallOrder) : DEFAULT_SETTINGS.order,
    answer: ANSWER_MODES.some((a) => a.id === r.answer) ? (r.answer as AnswerMode) : DEFAULT_SETTINGS.answer,
  };
}

export function describeSettings(s: MemoryWalkSettings): string {
  return `${s.stops} stops · ${s.stopMs / 1000} s each · ${s.order} · ${s.answer}`;
}
