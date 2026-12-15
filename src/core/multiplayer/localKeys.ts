import { useEffect, useRef } from 'react';
import type { KeyHint } from '../games/types';

/**
 * Several players on one computer, each with their own keys.
 *
 * Browsers don't say which keyboard a key came from, so players are told apart by key, not by
 * device: plug in two keyboards and each player uses their own block of keys, or share one.
 * Keys are matched by KeyboardEvent.code (the physical key), so WASD stays in the same place
 * on AZERTY and other layouts.
 */

export type PadAction = 'up' | 'down' | 'left' | 'right' | 'select';

export interface KeyMap {
  /** e.g. "W A S D + Space" */
  label: string;
  /** KeyboardEvent.code → action */
  keys: Record<string, PadAction>;
  hints: KeyHint[];
}

export const KEYMAP_WASD: KeyMap = {
  label: 'W A S D, Space',
  keys: { KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right', Space: 'select', KeyF: 'select' },
  hints: [
    { keys: ['W', 'A', 'S', 'D'], action: 'Move' },
    { keys: ['Space', 'F'], action: 'Pick' },
  ],
};

export const KEYMAP_ARROWS: KeyMap = {
  label: 'Arrows, Enter',
  keys: {
    ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right', Enter: 'select', KeyL: 'select',
    // A second keyboard's number pad works too.
    Numpad8: 'up', Numpad4: 'left', Numpad2: 'down', Numpad6: 'right', Numpad5: 'select', NumpadEnter: 'select',
  },
  hints: [
    { keys: ['←', '↑', '→', '↓'], action: 'Move (or numpad 8 4 2 6)' },
    { keys: ['Enter', 'L'], action: 'Pick (or numpad 5 / Enter)' },
  ],
};

/** For up to two players: player 1 on WASD, player 2 on the arrows. */
export const TWO_PLAYER_KEYMAPS: readonly KeyMap[] = [KEYMAP_WASD, KEYMAP_ARROWS];

export interface KeyLike {
  code: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

/** Which player and action a key press is, or null. A held "select" key doesn't repeat. */
export function resolvePlayerKey(maps: readonly KeyMap[], e: KeyLike): { player: number; action: PadAction } | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  for (let player = 0; player < maps.length; player++) {
    const action = maps[player].keys[e.code];
    if (action) return action === 'select' && e.repeat ? null : { player, action };
  }
  return null;
}

/** Listens on the window while `enabled`, and calls `onKey(player, action)` for mapped keys. */
export function usePlayerKeys(
  maps: readonly KeyMap[],
  enabled: boolean,
  onKey: (player: number, action: PadAction) => void,
): void {
  const ref = useRef({ maps, onKey });
  ref.current = { maps, onKey };
  useEffect(() => {
    if (!enabled) return;
    const handle = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, select, textarea, [contenteditable="true"]')) return;
      const hit = resolvePlayerKey(ref.current.maps, e);
      if (!hit) {
        // Swallow held select keys too, so they don't click a focused button.
        if (e.repeat && ref.current.maps.some((m) => m.keys[e.code])) e.preventDefault();
        return;
      }
      e.preventDefault(); // no page scrolling, no button clicks
      ref.current.onKey(hit.player, hit.action);
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [enabled]);
}
