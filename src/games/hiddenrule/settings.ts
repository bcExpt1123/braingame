/** Cards to sort in a game. */
export const CARD_COUNTS = [32, 48, 64] as const;
/** The rule changes after about this many right sorts in a row (give or take one, drawn for each rule). */
export const SWITCH_AFTER = [5, 8, 10] as const;
export type SwitchAfter = (typeof SWITCH_AFTER)[number];

export const ATTRIBUTE_SETS = [
  { id: 2, label: 'Color, shape', hint: 'Every card has one symbol; the rule is color or shape' },
  { id: 3, label: 'Color, shape, count', hint: 'Cards have 1 to 4 symbols; the rule is color, shape or count' },
] as const;
export type AttributeCount = (typeof ATTRIBUTE_SETS)[number]['id'];

/** How long the sorted card and right/wrong stay up before the next card. */
export const FEEDBACK_MS = 750;

export interface HiddenRuleSettings {
  cards: number;
  switchAfter: SwitchAfter;
  attributes: AttributeCount;
}

export const DEFAULT_SETTINGS: HiddenRuleSettings = {
  cards: 48,
  switchAfter: 8,
  attributes: 3,
};

export function normalizeSettings(raw: unknown): HiddenRuleSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof HiddenRuleSettings, unknown>>;
  const cards = Number(r.cards);
  const after = Number(r.switchAfter);
  const attrs = Number(r.attributes);
  return {
    cards: (CARD_COUNTS as readonly number[]).includes(cards) ? cards : DEFAULT_SETTINGS.cards,
    switchAfter: (SWITCH_AFTER as readonly number[]).includes(after) ? (after as SwitchAfter) : DEFAULT_SETTINGS.switchAfter,
    attributes: ATTRIBUTE_SETS.some((a) => a.id === attrs) ? (attrs as AttributeCount) : DEFAULT_SETTINGS.attributes,
  };
}

export function describeSettings(s: HiddenRuleSettings): string {
  return `${s.cards} cards · switch after ~${s.switchAfter} · ${s.attributes === 3 ? 'color, shape, count' : 'color, shape'}`;
}
