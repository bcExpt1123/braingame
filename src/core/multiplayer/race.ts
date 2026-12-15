/** Ranking for race-style rounds: everyone does the same task, fastest finish wins. */

export interface RaceEntry {
  id: string;
  name: string;
  /** How far the player got (e.g. cells found). */
  progress: number;
  errors: number;
  /** Time from the start to the finish, if the player finished. */
  finishedMs?: number;
  /** The player left during the round. */
  left?: boolean;
}

/**
 * Finishers first, fastest first (fewer errors break a tie). Then those still playing, by
 * progress and then errors. Players who left come last.
 */
export function rankRace<E extends RaceEntry>(entries: readonly E[]): E[] {
  const group = (e: RaceEntry) => (e.left ? 2 : e.finishedMs != null ? 0 : 1);
  return [...entries].sort((a, b) => {
    const g = group(a) - group(b);
    if (g) return g;
    if (a.finishedMs != null && b.finishedMs != null && a.finishedMs !== b.finishedMs) return a.finishedMs - b.finishedMs;
    if (a.progress !== b.progress) return b.progress - a.progress;
    return a.errors - b.errors;
  });
}

/** The round is over when everyone still in the room has finished. */
export function raceOver(entries: readonly RaceEntry[]): boolean {
  const active = entries.filter((e) => !e.left);
  return active.length > 0 && active.every((e) => e.finishedMs != null);
}
