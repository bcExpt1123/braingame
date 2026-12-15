import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ReactionGame').then((m) => m.ReactionGame));

export const reaction = defineGame({
  id: 'reaction',
  name: 'Reaction Lights',
  description: 'Press the moment a light comes on, or pick the right one of up to four. Trains simple and choice reaction time.',
  icon: '💡',
  category: 'speed',
  tags: ['reaction-time', 'choice-reaction', 'speed', 'reflexes', 'hand-eye', 'focus'],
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
      { keys: ['Space', 'J'], action: 'One light: press when it comes on' },
      { keys: ['F', 'J'], action: '2 lights: left / right' },
      { keys: ['F', 'J', 'K'], action: '3 lights: left to right' },
      { keys: ['D', 'F', 'J', 'K'], action: '4 lights: left to right' },
      { keys: ['1', '2', '3', '4'], action: 'Several lights: light 1–4 from the left' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.lights === 1 ? 'one light' : `${d.lights} lights`}`;
      case 'trial': {
        const light = Number(d.lights) > 1 ? ` light ${d.light}` : '';
        switch (d.result) {
          case 'hit':
            return `✓ #${d.trial}${light} · ${d.rtMs} ms`;
          case 'wrong':
            return `✗ #${d.trial}${light}, pressed ${d.pressed} · ${d.rtMs} ms`;
          case 'miss':
            return `✗ #${d.trial}${light} missed`;
          default:
            return null;
        }
      }
      case 'false_start':
        return d.early ? `False start before #${d.trial}` : `False start on #${d.trial} (${d.rtMs} ms: too fast to be a reaction)`;
      default:
        return null;
    }
  },
});
