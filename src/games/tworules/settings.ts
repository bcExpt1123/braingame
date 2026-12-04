/** A round is a set number of trials, or as many as you can answer in a set time. */
export const LENGTHS = [
  { id: '24', label: '24 cards', trials: 24, sec: 0 },
  { id: '48', label: '48 cards', trials: 48, sec: 0 },
  { id: '60s', label: '60 s', trials: 0, sec: 60 },
  { id: '90s', label: '90 s', trials: 0, sec: 90 },
] as const;
export type LengthId = (typeof LENGTHS)[number]['id'];

/** Share of cards that land in the other half from the one before (a rule switch), in percent. */
export const SWITCH_RATES = [25, 50, 75] as const;
export type SwitchRate = (typeof SWITCH_RATES)[number];

/** Time to answer before a card counts as missed. */
export const RESPONSE_MS = 3000;
/** Blank gap before each card. */
export const GAP_MS = 350;
/** Cards dealt for a timed round: more than anyone can answer (90 s / 350 ms gap is about 257). */
export const TIMED_DECK = 300;

export interface TwoRulesSettings {
  length: LengthId;
  switchPct: SwitchRate;
}

export const DEFAULT_SETTINGS: TwoRulesSettings = {
  length: '48',
  switchPct: 50,
};

export function lengthOf(id: LengthId) {
  return LENGTHS.find((l) => l.id === id) ?? LENGTHS[1];
}

export function isTimed(s: TwoRulesSettings): boolean {
  return lengthOf(s.length).sec > 0;
}

export function normalizeSettings(raw: unknown): TwoRulesSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof TwoRulesSettings, unknown>>;
  const length = String(r.length);
  const pct = Number(r.switchPct);
  return {
    length: LENGTHS.some((l) => l.id === length) ? (length as LengthId) : DEFAULT_SETTINGS.length,
    switchPct: (SWITCH_RATES as readonly number[]).includes(pct) ? (pct as SwitchRate) : DEFAULT_SETTINGS.switchPct,
  };
}

export function describeSettings(s: TwoRulesSettings): string {
  return `${lengthOf(s.length).label} · ${s.switchPct}% switches`;
}
