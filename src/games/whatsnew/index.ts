import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WhatsNewGame').then((m) => m.WhatsNewGame));

export const whatsnew = defineGame({
  id: 'whatsnew',
  name: "What's New",
  description: 'Study a scene of objects. It hides for a moment and comes back with one new object. Tap the new one. The scene keeps growing each round. Trains visual memory.',
  icon: '🆕',
  category: 'memory',
  tags: ['visual-memory', 'change-detection', 'objects', 'growing'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab', 'Enter'], action: 'Move to an object and pick it' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Start with ${d.start} objects · ${d.study} study · ${d.rounds} rounds`;
      case 'pick':
        if (d.timedOut) return `⏱ Round ${d.n} (${d.size} objects): time ran out, the new one was the ${d.added}`;
        return d.correct ? `✓ Round ${d.n} (${d.size} objects): the ${d.added} · ${d.rtMs} ms · +${d.points}` : `✗ Round ${d.n} (${d.size} objects): missed the ${d.added}`;
      case 'finished':
        return `Done · ${d.correct} of ${d.rounds} right · biggest scene ${d.bestSize}`;
      default:
        return null;
    }
  },
});
