export const KINDS = [
  { id: 'coins', label: 'Coins', hint: 'Groups of coins worth 1 to 100' },
  { id: 'tags', label: 'Price tags', hint: 'Groups of price tags from 0.50 to 9.90' },
  { id: 'mixed', label: 'Mixed', hint: 'Coins on some rounds, price tags on others' },
] as const;
export type Kind = (typeof KINDS)[number]['id'];
/** What one round shows. */
export type RoundKind = Exclude<Kind, 'mixed'>;

export const CLOSENESS = [
  { id: 'easy', label: 'Easy', hint: 'The best group is worth 25–80% more than the next' },
  { id: 'normal', label: 'Normal', hint: 'The best group is worth 10–25% more than the next' },
  { id: 'hard', label: 'Hard', hint: 'The best group is worth 2–10% more than the next' },
] as const;
export type Closeness = (typeof CLOSENESS)[number]['id'];

export const ITEM_COUNTS = [3, 4, 5, 6] as const;
export const GROUP_COUNTS = [2, 3] as const;
export const ROUNDS = [10, 15, 20] as const;

export interface BestDealSettings {
  kind: Kind;
  groups: number;
  items: number;
  closeness: Closeness;
  rounds: number;
}

export const DEFAULT_SETTINGS: BestDealSettings = { kind: 'coins', groups: 3, items: 4, closeness: 'normal', rounds: 15 };

const pick = <T,>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);

export function normalizeSettings(raw: unknown): BestDealSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<BestDealSettings>;
  return {
    kind: KINDS.some((k) => k.id === r.kind) ? (r.kind as Kind) : DEFAULT_SETTINGS.kind,
    groups: pick(GROUP_COUNTS as readonly number[], Number(r.groups), DEFAULT_SETTINGS.groups),
    items: pick(ITEM_COUNTS as readonly number[], Number(r.items), DEFAULT_SETTINGS.items),
    closeness: CLOSENESS.some((c) => c.id === r.closeness) ? (r.closeness as Closeness) : DEFAULT_SETTINGS.closeness,
    rounds: pick(ROUNDS as readonly number[], Number(r.rounds), DEFAULT_SETTINGS.rounds),
  };
}

export function describeSettings(s: BestDealSettings): string {
  const kind = KINDS.find((k) => k.id === s.kind)?.label.toLowerCase() ?? s.kind;
  return `${kind} · ${s.groups} groups of ${s.items} · ${s.closeness} · ${s.rounds} rounds`;
}
