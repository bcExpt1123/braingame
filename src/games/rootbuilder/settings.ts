import { AFFIX_SETS, type AffixSet } from './affixes';

export const TIMES = [45, 60, 90] as const;
export const ROOT_COUNTS = [3, 5, 8] as const;

export interface RootBuilderSettings {
  secondsPerRoot: number;
  roots: number;
  affixes: AffixSet;
}

export const DEFAULT_SETTINGS: RootBuilderSettings = { secondsPerRoot: 60, roots: 5, affixes: 'extended' };

function pick(list: readonly number[], raw: unknown, fallback: number): number {
  const n = Number(raw);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): RootBuilderSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof RootBuilderSettings, unknown>>;
  return {
    secondsPerRoot: pick(TIMES, r.secondsPerRoot, DEFAULT_SETTINGS.secondsPerRoot),
    roots: pick(ROOT_COUNTS, r.roots, DEFAULT_SETTINGS.roots),
    affixes: AFFIX_SETS.find((a) => a === r.affixes) ?? DEFAULT_SETTINGS.affixes,
  };
}

export function describeSettings(s: RootBuilderSettings): string {
  return `${s.roots} roots · ${s.secondsPerRoot} s each · ${s.affixes} affixes`;
}
