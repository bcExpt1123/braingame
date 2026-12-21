import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, rotationName, type RotationMode } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TurnedMapGame').then((m) => m.TurnedMapGame));

export const turnedmap = defineGame({
  id: 'turnedmap',
  name: 'Turned Map',
  description: 'Learn where a few items sit on a small map. The map turns; put each item back where it belongs. Trains spatial memory with rotation.',
  icon: '🧭',
  category: 'spatial',
  tags: ['spatial-memory', 'rotation', 'map', 'memory', 'spatial', 'orientation'],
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
      { keys: ['Enter', 'Space'], action: 'Done studying: turn the map now' },
      { keys: ['Tab', 'Enter'], action: 'Pick a cell of the turned map' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'game_created':
        return `${d.rounds} rounds · ${d.items} items · ${d.grid}×${d.grid} · ${rotationName(d.rotation as RotationMode)}`;
      case 'round': {
        const head = `#${d.round} turned ${d.angle}° · ${d.correct}/${d.items} right`;
        if (d.correct === d.items) return `✓ ${head} · perfect`;
        return `${Number(d.correct) > 0 ? '◐' : '✗'} ${head} · misses ${d.avgMissCells} cells off on average`;
      }
      case 'round_replayed':
        return `↻ #${d.round} paused while studying: new layout`;
      default:
        return null;
    }
  },
});
