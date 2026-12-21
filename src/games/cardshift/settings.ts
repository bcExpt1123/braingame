export const TRIAL_COUNTS = [30, 50, 80] as const;

/** Share of cards (after the first) whose cue differs from the one before. */
export const SWITCH_RATES = [
  { id: 'low', label: 'Sometimes', share: 0.25 },
  { id: 'medium', label: 'Often', share: 0.45 },
  { id: 'high', label: 'Very often', share: 0.65 },
] as const;
export type SwitchRate = (typeof SWITCH_RATES)[number]['id'];

/** With reversals on, this share of cards goes on the opposite pile. */
export const REVERSAL_SHARE = 0.25;

/** No answer this long after the card appears is a miss. */
export const ANSWER_MS = 3000;
/** How long the right/wrong mark stays up before the next card. */
export const FEEDBACK_MS = 450;
/** A blank pause between cards, so the next cue is seen as new. */
export const GAP_MS = 250;

export interface CardShiftSettings {
  trials: number;
  switchRate: SwitchRate;
  reversals: boolean;
}

export const DEFAULT_SETTINGS: CardShiftSettings = {
  trials: 50,
  switchRate: 'medium',
  reversals: true,
};

export function switchShare(id: SwitchRate): number {
  return SWITCH_RATES.find((r) => r.id === id)?.share ?? SWITCH_RATES[1].share;
}

export function normalizeSettings(raw: unknown): CardShiftSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof CardShiftSettings, unknown>>;
  const t = Number(r.trials);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
    switchRate: SWITCH_RATES.some((s) => s.id === r.switchRate) ? (r.switchRate as SwitchRate) : DEFAULT_SETTINGS.switchRate,
    reversals: typeof r.reversals === 'boolean' ? r.reversals : DEFAULT_SETTINGS.reversals,
  };
}

export function describeSettings(s: CardShiftSettings): string {
  return `${s.trials} cards · switches ${SWITCH_RATES.find((r) => r.id === s.switchRate)?.label.toLowerCase()}${s.reversals ? ' · reversals' : ''}`;
}
