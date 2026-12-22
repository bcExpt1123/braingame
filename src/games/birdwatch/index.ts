import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { FEATURE_TEXT, type Feature } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./BirdWatchGame').then((m) => m.BirdWatchGame));

export const birdwatch = defineGame({
  id: 'birdwatch',
  name: 'Bird Watch',
  description: 'A flock of birds flashes briefly; all but one look the same. Tap where the odd bird was. The flash gets shorter as you improve. Trains visual search speed.',
  icon: '🐦',
  category: 'speed',
  tags: ['visual-search', 'useful-field-of-view', 'flash', 'adaptive', 'speed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab', 'Enter'], action: 'Move to a spot and pick it' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.birds} birds · first flash ${d.startMs} ms · ${d.trials} trials`;
      case 'spot': {
        const what = `#${d.n} at ${d.flashMs} ms`;
        if (d.timedOut) return `⏱ ${what}: time ran out (odd bird had ${FEATURE_TEXT[d.feature as Feature]})`;
        return d.correct ? `✓ ${what}: spotted · ${d.rtMs} ms · +${d.points}` : `✗ ${what}: wrong spot (odd bird had ${FEATURE_TEXT[d.feature as Feature]})`;
      }
      case 'finished':
        return `Done · ${d.correct} of ${d.trials} spotted · flash ended at ${d.finalFlashMs} ms${d.bestFlashMs ? ` · best ${d.bestFlashMs} ms` : ''}`;
      default:
        return null;
    }
  },
});
