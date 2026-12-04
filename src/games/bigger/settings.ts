export const OP_SETS = [
  { id: 'addsub', label: '+ −', name: 'Add and subtract' },
  { id: 'muldiv', label: '× ÷', name: 'Multiply and divide' },
  { id: 'all', label: '+ − × ÷', name: 'All four' },
] as const;
export type OpSet = (typeof OP_SETS)[number]['id'];

export const RANGES = [
  { id: 'small', label: 'Small', hint: '+ − up to 20, × ÷ up to 9' },
  { id: 'medium', label: 'Medium', hint: '+ − up to 99, × ÷ up to 12' },
  { id: 'large', label: 'Large', hint: '+ − up to 499, × ÷ up to 25' },
] as const;
export type NumberRange = (typeof RANGES)[number]['id'];

/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

export interface BiggerSettings {
  ops: OpSet;
  range: NumberRange;
  durationSec: number;
  /** When on, some pairs are equal and an Equal answer is offered. */
  allowEqual: boolean;
}

export const DEFAULT_SETTINGS: BiggerSettings = {
  ops: 'all',
  range: 'medium',
  durationSec: 60,
  allowEqual: true,
};

export function opSetName(id: OpSet): string {
  return OP_SETS.find((o) => o.id === id)?.name ?? id;
}

export function normalizeSettings(raw: unknown): BiggerSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<BiggerSettings>;
  const duration = Number(r.durationSec);
  return {
    ops: OP_SETS.some((o) => o.id === r.ops) ? (r.ops as OpSet) : DEFAULT_SETTINGS.ops,
    range: RANGES.some((x) => x.id === r.range) ? (r.range as NumberRange) : DEFAULT_SETTINGS.range,
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    allowEqual: typeof r.allowEqual === 'boolean' ? r.allowEqual : DEFAULT_SETTINGS.allowEqual,
  };
}

export function describeSettings(s: BiggerSettings): string {
  return `${OP_SETS.find((o) => o.id === s.ops)?.label ?? s.ops} · ${s.range} · ${s.durationSec} s · Equal ${s.allowEqual ? 'on' : 'off'}`;
}
