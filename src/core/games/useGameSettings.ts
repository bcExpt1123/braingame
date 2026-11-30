import { useCallback, useState } from 'react';
import { readJSON, writeJSON } from '../storage/localStore';
import type { GameDefinition } from './types';

/** Last-used settings for a game, persisted in localStorage. */
export function useGameSettings<S>(game: GameDefinition<S>) {
  const key = `settings:${game.id}`;
  const [settings, setSettings] = useState<S>(() => game.normalizeSettings(readJSON<unknown>(key, game.defaultSettings)));
  const update = useCallback(
    (next: S) => {
      const valid = game.normalizeSettings(next);
      setSettings(valid);
      writeJSON(key, valid);
    },
    [game, key],
  );
  const reset = useCallback(() => update(game.defaultSettings), [game, update]);
  return [settings, update, reset] as const;
}
