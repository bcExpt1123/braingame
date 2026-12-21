/**
 * Listen Back runs on the N-Back engine: the same blocks (20 + N items, 6 matches, no accidental
 * matches), the same press rules and the same adaptive level. Only the items differ: spoken card names.
 */
import { buildBlock, ITEM_COUNT, type NBackState } from '../nback/engine';
import type { Rng } from '../../core/utils/random';
import type { ListenBackSettings } from './settings';

export {
  blockErrors,
  currentTrial,
  endTrial,
  isDone,
  press,
  summarize,
  trialIndex,
  TARGETS_PER_BLOCK,
  UP_MAX_ERRORS,
  DOWN_MIN_ERRORS,
  type LevelChange,
  type NBackState as ListenBackState,
} from '../nback/engine';

/** Card names picked to sound different from each other (no "five / nine", "two / ten" pairs). */
export const WORDS = ['Ace', 'Two', 'Three', 'Four', 'Six', 'Seven', 'Jack', 'Queen'] as const;

if (WORDS.length !== ITEM_COUNT) throw new Error('Listen Back needs one word per N-Back item');

export function wordFor(item: number): string {
  return WORDS[item] ?? '?';
}

export function createGame(settings: ListenBackSettings, rng: Rng = Math.random): NBackState {
  return {
    adaptive: settings.adaptive,
    totalBlocks: settings.blocks,
    n: settings.startN,
    trials: buildBlock(settings.startN, rng),
    records: [],
    pressRtMs: null,
    blocks: [],
  };
}
