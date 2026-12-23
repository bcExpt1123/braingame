export type MapSize = 'small' | 'medium' | 'large';
export type Slack = 'tight' | 'normal' | 'roomy';

export const MAP_SIZES: readonly MapSize[] = ['small', 'medium', 'large'];
export const ITEM_COUNTS = [2, 3, 4, 5, 6] as const;
/** Van capacity; 0 means no limit. */
export const CAPACITIES = [1, 2, 3, 0] as const;
export const SLACKS: readonly Slack[] = ['tight', 'normal', 'roomy'];

export interface PickupRouteSettings {
  size: MapSize;
  items: number;
  capacity: number;
  slack: Slack;
}

export const DEFAULT_SETTINGS: PickupRouteSettings = { size: 'medium', items: 4, capacity: 2, slack: 'normal' };

export function normalizeSettings(raw: unknown): PickupRouteSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const items = Number(r.items);
  const capacity = Number(r.capacity);
  return {
    size: MAP_SIZES.includes(r.size as MapSize) ? (r.size as MapSize) : DEFAULT_SETTINGS.size,
    items: (ITEM_COUNTS as readonly number[]).includes(items) ? items : DEFAULT_SETTINGS.items,
    capacity: (CAPACITIES as readonly number[]).includes(capacity) ? capacity : DEFAULT_SETTINGS.capacity,
    slack: SLACKS.includes(r.slack as Slack) ? (r.slack as Slack) : DEFAULT_SETTINGS.slack,
  };
}

export const capacityLabel = (c: number) => (c === 0 ? 'any load' : `holds ${c}`);

export function describeSettings(s: PickupRouteSettings): string {
  return `${s.size} map · ${s.items} items · ${capacityLabel(s.capacity)} · ${s.slack} fuel`;
}
