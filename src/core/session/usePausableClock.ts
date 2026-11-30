import { useCallback, useEffect, useRef } from 'react';
import type { GameStatus } from '../games/types';

/**
 * A monotonic clock (ms) that stops while the game is paused.
 * Use it to measure reaction times inside a game.
 */
export function usePausableClock(status: GameStatus): () => number {
  const ref = useRef<{ offset: number; pausedAt: number | null }>({ offset: 0, pausedAt: null });
  useEffect(() => {
    const r = ref.current;
    if (status === 'paused' && r.pausedAt == null) {
      r.pausedAt = performance.now();
    } else if (status === 'running' && r.pausedAt != null) {
      r.offset += performance.now() - r.pausedAt;
      r.pausedAt = null;
    }
  }, [status]);
  return useCallback(() => (ref.current.pausedAt ?? performance.now()) - ref.current.offset, []);
}
