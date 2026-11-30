import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./MinesweeperGame').then((m) => m.MinesweeperGame));

export const minesweeper = defineGame({
  id: 'minesweeper',
  name: 'Minesweeper',
  description: 'Clear the field without hitting a mine. Each number tells how many mines touch that square.',
  icon: '💣',
  category: 'logic',
  tags: ['mines', 'deduction', 'grid', 'classic', 'puzzle'],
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
    const at = `r${d.row} c${d.col}`;
    switch (e.type) {
      case 'mines_placed':
        return `Mines placed (${(d.mines as unknown[]).length}), 3BV ${d.bv}`;
      case 'reveal':
        return `Reveal ${at} → ${d.value}${Number(d.opened) > 1 ? ` (opened ${d.opened})` : ''}`;
      case 'chord':
        return `Chord ${at} (opened ${d.opened})`;
      case 'flag':
        return `⚑ Flag ${at}`;
      case 'unflag':
        return `Unflag ${at}`;
      case 'explode':
        return `💥 Mine at ${at}`;
      default:
        return null;
    }
  },
});
