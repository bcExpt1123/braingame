export const LINEUP_SIZES = [4, 6, 9] as const;
/** Blank wait between the face going away and the lineup, ms. */
export const DELAYS = [1000, 3000, 6000] as const;
export const SIMILARITIES = [
  { id: 'low', label: 'Low', changed: 3 },
  { id: 'medium', label: 'Medium', changed: 2 },
  { id: 'high', label: 'High', changed: 1 },
] as const;
export type SimilarityId = (typeof SIMILARITIES)[number]['id'];
export const ROUND_COUNTS = [10, 15, 20] as const;

/** How long the face to remember is shown. */
export const STUDY_MS = 2500;

export interface FaceRecallSettings {
  lineup: number;
  delayMs: number;
  similarity: SimilarityId;
  rounds: number;
}

export const DEFAULT_SETTINGS: FaceRecallSettings = {
  lineup: 6,
  delayMs: 3000,
  similarity: 'medium',
  rounds: 15,
};

const oneOf = <T>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);

export function normalizeSettings(raw: unknown): FaceRecallSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    lineup: oneOf<number>(LINEUP_SIZES, Number(r.lineup), DEFAULT_SETTINGS.lineup),
    delayMs: oneOf<number>(DELAYS, Number(r.delayMs), DEFAULT_SETTINGS.delayMs),
    similarity: oneOf<SimilarityId>(SIMILARITIES.map((s) => s.id), r.similarity, DEFAULT_SETTINGS.similarity),
    rounds: oneOf<number>(ROUND_COUNTS, Number(r.rounds), DEFAULT_SETTINGS.rounds),
  };
}

export function similarityOf(id: SimilarityId) {
  return SIMILARITIES.find((s) => s.id === id) ?? SIMILARITIES[1];
}

export function describeSettings(s: FaceRecallSettings): string {
  return `${s.lineup} faces · ${s.delayMs / 1000} s wait · ${similarityOf(s.similarity).label.toLowerCase()} similarity · ${s.rounds} rounds`;
}
