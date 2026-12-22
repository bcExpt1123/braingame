export const DISPLAYS = [
  { id: 'bags', label: 'Bags', hint: 'Two bags of marbles: draw one without looking' },
  { id: 'spinners', label: 'Spinners', hint: 'Two spinners with equal slices: spin once' },
  { id: 'cards', label: 'Cards', hint: 'Two piles of cards: draw one face down' },
  { id: 'mixed', label: 'Mixed', hint: 'Bags, spinners and cards take turns' },
] as const;
export type Display = (typeof DISPLAYS)[number]['id'];
export type RoundDisplay = Exclude<Display, 'mixed'>;

export const CLOSENESS = [
  { id: 'easy', label: 'Easy', hint: 'The chances differ by 20 points or more' },
  { id: 'normal', label: 'Normal', hint: 'The chances differ by 8–20 points' },
  { id: 'hard', label: 'Hard', hint: 'The chances differ by 2–8 points' },
] as const;
export type Closeness = (typeof CLOSENESS)[number]['id'];

export const ROUNDS = [10, 15, 20] as const;

export interface OddsOnSettings {
  display: Display;
  closeness: Closeness;
  rounds: number;
}

export const DEFAULT_SETTINGS: OddsOnSettings = { display: 'bags', closeness: 'normal', rounds: 15 };

export function normalizeSettings(raw: unknown): OddsOnSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<OddsOnSettings>;
  const rounds = Number(r.rounds);
  return {
    display: DISPLAYS.some((d) => d.id === r.display) ? (r.display as Display) : DEFAULT_SETTINGS.display,
    closeness: CLOSENESS.some((c) => c.id === r.closeness) ? (r.closeness as Closeness) : DEFAULT_SETTINGS.closeness,
    rounds: (ROUNDS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
  };
}

export function describeSettings(s: OddsOnSettings): string {
  return `${s.display} · ${s.closeness} · ${s.rounds} rounds`;
}
