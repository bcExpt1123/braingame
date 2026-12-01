import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { colorLabel, type ColorId } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./StroopGame').then((m) => m.StroopGame));

const name = (v: unknown) => colorLabel(String(v) as ColorId).toLowerCase();

export const stroop = defineGame({
  id: 'stroop',
  name: 'Color–Word Clash',
  description: 'A color word is printed in a different ink. Tap the ink color, not the word. Trains inhibition and processing speed.',
  icon: '🎨',
  category: 'speed',
  tags: ['stroop', 'reaction-time', 'inhibition', 'focus', 'colors', 'speed'],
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
      case 'trials_created':
        return `${Array.isArray(d.trials) ? d.trials.length : '?'} trials · ${Array.isArray(d.colors) ? d.colors.length : '?'} colors`;
      case 'answer': {
        const stim = `#${d.trial} "${String(d.word).toUpperCase()}" in ${name(d.ink)}`;
        const kind = d.congruent ? 'match' : 'mismatch';
        return d.correct
          ? `✓ ${stim} · ${d.rtMs} ms (${kind})`
          : `✗ ${stim}, picked ${name(d.picked)} · ${d.rtMs} ms (${kind})`;
      }
      default:
        return null;
    }
  },
});
