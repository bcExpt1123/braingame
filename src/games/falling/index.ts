import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, opSetName, type OpSet } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FallingGame').then((m) => m.FallingGame));

const lives = (n: unknown) => `${n} ${Number(n) === 1 ? 'life' : 'lives'} left`;

export const falling = defineGame({
  id: 'falling',
  name: 'Falling Sums',
  description: 'Problems fall in drops. Type the answer to clear each one before it lands. They come faster and faster.',
  icon: '💧',
  category: 'math',
  tags: ['arithmetic', 'mental-math', 'speed', 'multitasking', 'prioritizing'],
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
      case 'round_started':
        return `${opSetName(d.ops as OpSet)} · drops fall in ${(Number(d.fallMs) / 1000).toFixed(1)} s · ${d.lives} ${Number(d.lives) === 1 ? 'life' : 'lives'}`;
      case 'cleared':
        return `✓ ${d.text} · level ${d.level} · ${Math.round(Number(d.depth) * 100)}% down · ${d.timeMs} ms`;
      case 'wrong':
        return `✗ ${d.given}: no drop has that answer`;
      case 'landed':
        return `💧 ${d.text} landed · ${lives(d.livesLeft)}`;
      case 'level_up':
        return `Level ${d.level}: drops fall in ${(Number(d.fallMs) / 1000).toFixed(1)} s`;
      case 'game_over':
        return `Out of lives · ${d.cleared} cleared · reached level ${d.maxLevel}`;
      default:
        return null;
    }
  },
});
