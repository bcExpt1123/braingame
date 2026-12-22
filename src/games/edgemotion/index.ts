import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./EdgeMotionGame').then((m) => m.EdgeMotionGame));

export const edgemotion = defineGame({
  id: 'edgemotion',
  name: 'Edge Motion',
  description: 'Patches of drifting dots ring the middle of the screen. All drift the same way but one: tap the odd patch. They move further out and the odd one gets subtler as you improve. Trains noticing movement in side vision.',
  icon: '🌀',
  category: 'speed',
  tags: ['motion', 'peripheral', 'vision', 'perception', 'speed', 'staircase'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [{ keys: ['1–8'], action: 'Pick a patch by its number' }],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.patches} patches · ${d.viewMs} ms · start ${d.distance} out${d.slowDots ? ' · slow dots (reduced motion)' : ''}`;
      case 'trial': {
        const head = `#${d.trial} ${d.distance} out · ${d.difference}°`;
        const next = `→ next ${d.nextDistance} · ${d.nextDifference}°`;
        switch (d.result) {
          case 'correct':
            return `✓ ${head} · patch ${d.odd} · ${d.rtMs} ms ${next}`;
          case 'wrong':
            return `✗ ${head} · picked ${d.answer}, odd was ${d.odd} ${next}`;
          case 'timeout':
            return `✗ ${head} · no answer (odd was ${d.odd}) ${next}`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
