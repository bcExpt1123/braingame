import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./PantryCountGame').then((m) => m.PantryCountGame));

export const pantrycount = defineGame({
  id: 'pantrycount',
  name: 'Pantry Count',
  description: 'Items go into a closed pantry box and come out again, one at a time. At the end, how many of one item are inside? Trains updating working memory.',
  icon: '🥫',
  category: 'memory',
  tags: ['working-memory', 'updating', 'counting', 'tracking'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['0', '…', '9'], action: 'Answer how many' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round ${d.round} · ${d.items} · ${d.moves} · asks: ${d.asked}`;
      case 'round_redealt':
        return `Paused during round ${d.round}: new moves dealt`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} Round ${d.round}: ${d.item} ${d.correct ? `= ${d.actual}` : `said ${d.said}, it was ${d.actual}`} · ${d.rtMs} ms`;
      case 'game_over':
        return `Done · ${d.correct} of ${d.rounds} right`;
      default:
        return null;
    }
  },
});
