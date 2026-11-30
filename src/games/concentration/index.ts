import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ConcentrationGame').then((m) => m.ConcentrationGame));

export const concentration = defineGame({
  id: 'concentration',
  name: 'Concentration',
  description: 'Uncover two squares at a time. Identical pairs stay face up. Find every pair in as few moves as you can.',
  icon: '🃏',
  category: 'memory',
  tags: ['pairs', 'matching', 'cards', 'short-term-memory', 'visual', 'grid'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'board_created':
        return `Board ${d.size}×${d.size} with ${d.pairs} pairs`;
      case 'flip':
        return `Click #${d.click}: r${d.row} c${d.col} → ${d.value}`;
      case 'match':
        return `✓ Match "${d.value}" (move ${d.moves})`;
      case 'mismatch':
        return `✗ Miss ${(d.values as string[]).join(' ≠ ')} (move ${d.moves})`;
      default:
        return null;
    }
  },
});
