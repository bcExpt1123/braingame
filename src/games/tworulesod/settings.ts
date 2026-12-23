/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

/** Time to answer before a card counts as missed. */
export const RESPONSE_MS = 3000;
/** Blank gap before each card. */
export const GAP_MS = 300;
/** Cards dealt for a round: more than anyone can answer (90 s / 300 ms gap is 300). */
export const DECK = 320;

export interface TwoRulesOverdriveSettings {
  durationSec: number;
  /** Show each quadrant's question while playing, or only before the start and while paused. */
  showRules: boolean;
}

export const DEFAULT_SETTINGS: TwoRulesOverdriveSettings = { durationSec: 60, showRules: true };

export function normalizeSettings(raw: unknown): TwoRulesOverdriveSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof TwoRulesOverdriveSettings, unknown>>;
  const d = Number(r.durationSec);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.durationSec,
    showRules: typeof r.showRules === 'boolean' ? r.showRules : DEFAULT_SETTINGS.showRules,
  };
}

export function describeSettings(s: TwoRulesOverdriveSettings): string {
  return `${s.durationSec} s · rules ${s.showRules ? 'shown' : 'hidden'}`;
}
