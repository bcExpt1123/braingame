import { useEffect, useRef } from 'react';
import type { GameStatus, KeyHint } from '../games/types';

export type ShortcutAction = 'start' | 'pause' | 'resume' | 'stop' | 'settings' | 'help' | 'leaveField';

/** The shell's keys, as listed in the shortcuts panel. */
export const SHELL_KEYS: KeyHint[] = [
  { keys: ['N'], action: 'Start / new game (restarts a running game)' },
  { keys: ['P'], action: 'Pause / resume' },
  { keys: ['Esc'], action: 'Pause; in Settings, back to the game' },
  { keys: ['X'], action: 'Stop' },
  { keys: ['S'], action: 'Open Settings (when no game is in progress)' },
  { keys: ['?'], action: 'Show / hide these shortcuts' },
];

interface KeyLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  repeat: boolean;
}

/**
 * Maps a key press to a shell action for the given game status, or null to let it through.
 * `inField` is true when focus is in a text field, select, checkbox or radio: there only Esc
 * counts (to get back out), so typing and native control keys keep working.
 */
export function shortcutAction(e: KeyLike, status: GameStatus, inField: boolean): ShortcutAction | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return null;
  const active = status === 'running' || status === 'paused';
  if (e.key === 'Escape') {
    if (inField) return 'leaveField';
    return status === 'running' ? 'pause' : null;
  }
  if (inField) return null;
  switch (e.key.toLowerCase()) {
    case 'n':
      return 'start';
    case 'p':
      return status === 'running' ? 'pause' : status === 'paused' ? 'resume' : null;
    case 'x':
      return active ? 'stop' : null;
    case 's':
      return active ? null : 'settings';
    case '?':
      return 'help';
    default:
      return null;
  }
}

function isField(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el?.closest?.('input, select, textarea, [contenteditable="true"]');
}

/** Listens on the window and runs the matching handler. Only active while `enabled`. */
export function useShellShortcuts(
  enabled: boolean,
  status: GameStatus,
  handlers: Record<ShortcutAction, () => void>,
) {
  const ref = useRef({ status, handlers });
  ref.current = { status, handlers };
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const action = shortcutAction(e, ref.current.status, isField(e.target));
      if (!action) return;
      e.preventDefault();
      ref.current.handlers[action]();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
