import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./SyllableChainGame').then((m) => m.SyllableChainGame));

export const syllablechain = defineGame({
  id: 'syllablechain',
  name: 'Syllable Chain',
  description: 'Hear a series of spoken syllables, then tap them in the same order on cards. Series get longer. Trains auditory working memory.',
  icon: '🗣️',
  category: 'memory',
  tags: ['auditory-memory', 'working-memory', 'sequence', 'speech', 'span'],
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
      { keys: ['1–8'], action: 'Tap a syllable card' },
      { keys: ['Backspace'], action: 'Undo the last one' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'series_started':
        return `Series ${d.round} · ${d.length} syllables`;
      case 'answer':
        return `${d.right === d.length ? '✓' : '✗'} Series ${d.round}: ${d.right} / ${d.length} in place · heard ${d.series} · tapped ${d.given}`;
      case 'no_voice':
        return 'No speech voice: syllables shown on screen';
      case 'game_over':
        return `Done · ${d.right} of ${d.items} syllables · ${d.perfect} full series · longest ${d.span || '—'}`;
      default:
        return null;
    }
  },
});
