import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./ErrandListGame').then((m) => m.ErrandListGame));

export const errandlist = defineGame({
  id: 'errandlist',
  name: 'Errand List',
  description: 'Hear (or read) a list of errands like "pick up the red cup, then the blue box", then tap the items on the shelf in that order.',
  icon: '🧺',
  category: 'memory',
  tags: ['instructions', 'working-memory', 'sequence', 'speech', 'listening'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Backspace'], action: 'Undo the last pick' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'list_started':
        return `List ${d.round} · ${d.length} errands · ${d.shelf} items on the shelf`;
      case 'answer':
        return `${d.right === d.length ? '✓' : '✗'} List ${d.round}: ${d.right} / ${d.length} steps · asked ${d.asked} · picked ${d.picked}`;
      case 'no_voice':
        return 'No speech voice: errands shown as text';
      case 'game_over':
        return `Done · ${d.right} of ${d.steps} steps · ${d.perfect} lists perfect`;
      default:
        return null;
    }
  },
});
