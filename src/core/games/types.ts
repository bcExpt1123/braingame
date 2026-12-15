import type { ComponentType, FC } from 'react';
import type { GameCategory } from './categories';
import type { LogEvent } from '../logging/types';
import type { ScoreBreakdown } from '../scoring/types';

export type GameStatus = 'idle' | 'running' | 'paused' | 'finished' | 'stopped';

export type StatValue = number | string;

/** A live number shown in the control bar (moves, mines left, …). */
export interface Stat {
  key: string;
  label: string;
  value: StatValue;
}

export interface FinishResult {
  result?: 'won' | 'lost';
  /** Raw numbers for the score function and the session summary. */
  stats?: Record<string, StatValue>;
}

/** What a game's score function receives when a game ends. */
export interface GameOutcome {
  result?: 'won' | 'lost';
  durationMs: number;
  stats: Record<string, StatValue>;
}

/** What the shell hands to every game. */
export interface GameProps<S> {
  settings: S;
  status: GameStatus;
  /** Append an event to the current session log. No-op when no session is running. */
  log: (type: string, data?: Record<string, unknown>) => void;
  setStats: (stats: Stat[]) => void;
  /** Call once when the game is over (won or lost). */
  finish: (result: FinishResult) => void;
}

export interface SettingsFormProps<S> {
  value: S;
  onChange: (next: S) => void;
  disabled: boolean;
}

export interface GameDefinition<S> {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: GameCategory;
  tags: string[];
  defaultSettings: S;
  /** Turns stored/unknown data into valid settings (clamps, fills defaults). */
  normalizeSettings: (raw: unknown) => S;
  /** Short text such as "6×6 · numbers", used in log lists. */
  describeSettings: (settings: S) => string;
  /** Pure score calculation, called by the shell when a game finishes. */
  score: (settings: S, outcome: GameOutcome) => ScoreBreakdown;
  /** Plain-language scoring rules shown on the game page. */
  scoringRules: (settings: S) => string[];
  SettingsForm: FC<SettingsFormProps<S>>;
  /** The board. Usually lazily loaded (see lazyWithPreload) so it is only downloaded when played. */
  Game: ComponentType<GameProps<S>>;
  /** Starts downloading the game's code early, e.g. when its card is hovered. */
  preload?: () => Promise<unknown>;
  /** Optional readable text for a log event; return null to use the default. */
  formatEvent?: (event: LogEvent) => string | null;
  /**
   * Opt in to the shell's keyboard shortcuts (New, Pause, Stop, Settings, …) and list the
   * game's own keys in the shortcuts panel. Leave out for games that bind those keys themselves.
   */
  keyboard?: { keys: KeyHint[] };
  /**
   * Optional multiplayer modes. When set, the game page shows a Solo / Local / Online picker.
   * Multiplayer rounds are not scored or logged; Solo is unchanged.
   */
  multiplayer?: MultiplayerModes<S>;
}

/** What the shell hands to a multiplayer mode. */
export interface MultiplayerProps<S> {
  /** The settings chosen in the panel above (online: the host's are used for everyone). */
  settings: S;
  /** Tell the shell a round is on, so it locks the settings panel. */
  onBusyChange: (busy: boolean) => void;
}

export interface MultiplayerModes<S> {
  /** Several players on one computer. */
  local?: ComponentType<MultiplayerProps<S>>;
  /** Players on different devices (see core/multiplayer). */
  online?: ComponentType<MultiplayerProps<S>>;
  /** Starts downloading the multiplayer code early. */
  preload?: () => Promise<unknown>;
}

/** One line of the keyboard shortcuts panel, e.g. { keys: ['Enter', 'Space'], action: 'Pick cell' }. */
export interface KeyHint {
  keys: string[];
  action: string;
}

export type AnyGameDefinition = GameDefinition<any>;

export function defineGame<S>(definition: GameDefinition<S>): GameDefinition<S> {
  return definition;
}
