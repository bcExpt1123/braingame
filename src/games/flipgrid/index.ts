import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FlipGridGame').then((m) => m.FlipGridGame));

export const flipgrid = defineGame({
  id: 'flipgrid',
  name: 'Flip Grid',
  description: 'Each tap flips a tile and its neighbours. Turn every tile dark in as few moves as you can.',
  icon: '🔆',
  category: 'logic',
  tags: ['toggle', 'puzzle', 'grid', 'planning', 'logic'],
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
      case 'puzzle_created':
        return `${d.size}×${d.size} ${d.pattern} · ${d.lit} lit · fewest moves ${d.par} · ${d.board}`;
      case 'press':
        return `Move ${d.move}: r${d.row} c${d.col} → ${d.lit} lit`;
      case 'hint':
        return `💡 Hint: r${d.row} c${d.col} (${d.remaining} ${d.remaining === 1 ? 'move' : 'moves'} left at best)`;
      case 'reset':
        return `↺ Board reset (${d.lit} lit)`;
      case 'solved':
        return `All dark in ${d.moves} moves (fewest ${d.par})${Number(d.hints) ? ` · ${d.hints} hints` : ''}`;
      default:
        return null;
    }
  },
});
