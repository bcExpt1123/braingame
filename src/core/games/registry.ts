import { concentration } from '../../games/concentration';
import { minesweeper } from '../../games/minesweeper';
import type { AnyGameDefinition } from './types';

/** Add new games here. Order = order on the home page. */
export const GAMES: AnyGameDefinition[] = [concentration, minesweeper];

export function getGame(id: string | undefined): AnyGameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}
