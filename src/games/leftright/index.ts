import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, angleModeName, describeSettings, describeShapes, normalizeSettings, type AngleMode, type ShapeKind } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./LeftRightGame').then((m) => m.LeftRightGame));

export const leftright = defineGame({
  id: 'leftright',
  name: 'Left or Right',
  description: 'A hand, a foot, a figure or a car is shown turned at an angle. Is it a left one or a right one? Trains mental rotation of familiar shapes.',
  icon: '🤚',
  category: 'spatial',
  tags: ['mental-rotation', 'spatial', 'laterality', 'left-right', 'reaction-time'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '→'], action: 'Left one or right one' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${angleModeName(d.angles as AngleMode)} · ${describeShapes((d.shapes as ShapeKind[]) ?? [])} · ${d.left} left`;
      case 'answer':
        return d.correct
          ? `✓ #${d.trial} ${d.side} ${d.shape}, turned ${d.angle}° · ${d.rtMs} ms`
          : `✗ #${d.trial} said ${d.choice}, was a ${d.side} ${d.shape}, turned ${d.angle}° · ${d.rtMs} ms`;
      default:
        return null;
    }
  },
});
