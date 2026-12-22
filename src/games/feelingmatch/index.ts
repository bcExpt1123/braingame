import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FeelingMatchGame').then((m) => m.FeelingMatchGame));

export const feelingmatch = defineGame({
  id: 'feelingmatch',
  name: 'Feeling Match',
  description: 'A face shows a feeling for a moment. Pick the face with the same expression from a set of different people. Trains reading emotions.',
  icon: '🎭',
  category: 'memory',
  tags: ['faces', 'emotions', 'expressions', 'matching', 'visual-memory'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '…', '6'], action: 'Pick a face' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'pick':
        return d.correct
          ? `✓ Round ${d.round}: ${d.expected} · ${d.rtMs} ms${d.bonus ? ` · +${d.bonus} speed` : ''}`
          : `✗ Round ${d.round}: was ${d.expected}, picked ${d.said} · ${d.rtMs} ms`;
      case 'game_over':
        return `Done · ${d.correct}/${d.rounds} right · ${d.accuracy}%${d.mixUp ? ` · top mix-up: ${d.mixUp}` : ''}`;
      default:
        return null;
    }
  },
});
