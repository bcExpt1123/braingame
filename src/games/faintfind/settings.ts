export const STRIPES = [
  { id: 'fine', label: 'Fine', hint: 'Thin stripes, 5 px a cycle' },
  { id: 'medium', label: 'Medium', hint: 'Medium stripes, 10 px a cycle' },
  { id: 'coarse', label: 'Coarse', hint: 'Wide stripes, 20 px a cycle' },
] as const;
export type Stripe = (typeof STRIPES)[number]['id'];

/** One stripe cycle (a light and a dark band), in CSS pixels. */
export const STRIPE_PERIOD_PX: Record<Stripe, number> = { fine: 5, medium: 10, coarse: 20 };

/** How long the patch is up, ms (fading in and out included). */
export const FLASH_MS = [250, 500, 1000] as const;

export const LENGTHS = [
  { reversals: 6, label: 'Short' },
  { reversals: 8, label: 'Medium' },
  { reversals: 12, label: 'Long' },
] as const;

export interface FaintFindSettings {
  stripe: Stripe;
  flashMs: number;
  /** The game ends after this many staircase reversals. */
  reversals: number;
}

export const DEFAULT_SETTINGS: FaintFindSettings = { stripe: 'medium', flashMs: 500, reversals: 8 };

export function normalizeSettings(raw: unknown): FaintFindSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FaintFindSettings>;
  const f = Number(r.flashMs);
  const n = Number(r.reversals);
  return {
    stripe: STRIPES.some((s) => s.id === r.stripe) ? (r.stripe as Stripe) : DEFAULT_SETTINGS.stripe,
    flashMs: (FLASH_MS as readonly number[]).includes(f) ? f : DEFAULT_SETTINGS.flashMs,
    reversals: LENGTHS.some((l) => l.reversals === n) ? n : DEFAULT_SETTINGS.reversals,
  };
}

export function describeSettings(s: FaintFindSettings): string {
  return `${s.stripe} stripes · ${s.flashMs} ms · ${s.reversals} reversals`;
}
