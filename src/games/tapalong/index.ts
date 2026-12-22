import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./TapAlongGame').then((m) => m.TapAlongGame));

export const tapalong = defineGame({
  id: 'tapalong',
  name: 'Tap Along',
  description: 'A short melody plays with a rhythm. Tap it back on one key with the same rhythm. Melodies get longer. Sound on.',
  icon: '🎵',
  category: 'memory',
  tags: ['rhythm', 'auditory-memory', 'timing', 'sound', 'music'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Space', 'J'], action: 'Tap' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'melody_played':
        return `Melody ${d.round} · ${d.length} notes`;
      case 'melody_replaced':
        return `Melody ${d.round} replaced after a pause`;
      case 'playback':
        return `${d.hits === d.length ? '✓' : '✗'} Melody ${d.round}: ${d.hits} / ${d.length} in rhythm · +${d.points} · rhythm in eighths ${d.rhythm} · gap errors ${d.errors}`;
      case 'game_over':
        return `Done · ${d.hits} of ${d.notes} notes · ${d.perfect} perfect · longest ${d.longest || '—'} · ${d.points} points`;
      default:
        return null;
    }
  },
});
