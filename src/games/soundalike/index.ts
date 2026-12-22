import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SoundAlikeGame').then((m) => m.SoundAlikeGame));

export const soundalike = defineGame({
  id: 'soundalike',
  name: 'Sound Alike',
  description: 'Hear one syllable from a pair that sounds nearly the same, like “ba” and “da”, and pick the one you heard. Trains fine listening.',
  icon: '👂',
  category: 'speed',
  tags: ['listening', 'audio', 'syllables', 'phonemes', 'discrimination'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '→'], action: 'Pick the left or right syllable (also 1 / 2)' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.trials} trials · ${d.pairs} pairs · ${d.speed} speech`;
      case 'answer':
        return d.correct ? `✓ #${d.trial} ${d.pair}: heard ${d.heard} · ${d.rtMs} ms` : `✗ #${d.trial} ${d.pair}: said ${d.said}, it was ${d.heard} · ${d.rtMs} ms`;
      case 'no_voice':
        return 'No speech voice available in this browser';
      case 'game_over':
        return `Done · ${d.correct}/${d.trials} right · ${d.accuracy}%${d.hardest ? ` · hardest pair: ${d.hardest}` : ''}`;
      default:
        return null;
    }
  },
});
