import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ClueLineupGame').then((m) => m.ClueLineupGame));

export const cluelineup = defineGame({
  id: 'cluelineup',
  name: 'Clue Lineup',
  description: 'Put items in a row from clues like “Red is left of Blue” or “Green is not at either end”. Every puzzle has exactly one answer. Trains deductive reasoning.',
  icon: '🕵️',
  category: 'logic',
  tags: ['deduction', 'logic-puzzle', 'ordering', 'reasoning', 'clues'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [
      { keys: ['1–7'], action: 'Place that item in the next spot (or the picked one)' },
      { keys: ['Backspace'], action: 'Take the last item back' },
      { keys: ['Enter'], action: 'Check / next puzzle' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'game_started':
        return `${d.items} items · ${d.clues} clues · ${d.puzzles} puzzles`;
      case 'puzzle':
        return `Puzzle ${d.puzzle}: ${d.clues}`;
      case 'check':
        return d.correct
          ? `✓ #${d.puzzle} ${d.lineup} · ${(Number(d.timeMs) / 1000).toFixed(1)} s${d.wrongChecks ? ` · after ${d.wrongChecks} wrong` : ''}`
          : `✗ ${d.lineup} · ${d.broken} clue${d.broken === 1 ? '' : 's'} broken`;
      case 'shown':
        return `Answer shown for #${d.puzzle}: ${d.answer}`;
      default:
        return null;
    }
  },
});
