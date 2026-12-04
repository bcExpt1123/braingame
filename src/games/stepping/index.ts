import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SteppingGame').then((m) => m.SteppingGame));

export const stepping = defineGame({
  id: 'stepping',
  name: 'Stepping Stones',
  description: 'A hopper jumps across stones scattered in a pond. Retrace its path by tapping the stones in the same order. Trains spatial working memory.',
  icon: '🐸',
  category: 'memory',
  tags: ['spatial-memory', 'working-memory', 'sequence', 'memory-span', 'path', 'adaptive'],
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
      case 'path_started':
        return `Path ${d.path}/${d.paths} · ${d.length} hops`;
      case 'path_done':
        return `✓ Path ${d.path}: ${d.length} hops (${d.stones}) · ${d.timeMs} ms`;
      case 'path_wrong':
        return `✗ Path ${d.path}: ${d.length} hops (${d.stones}), tapped ${d.entered} · wrong at hop ${d.at}`;
      case 'game_over':
        return `${d.completed} of ${d.paths} paths retraced · longest ${d.longest} hops`;
      default:
        return null;
    }
  },
});
