import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board and the word lists are code-split: they are only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./RealWordGame').then((m) => m.RealWordGame));

const kind = (v: unknown) => (v ? 'real' : 'made up');
const ms = (v: unknown) => (v ? `${v} ms` : '—');

export const realword = defineGame({
  id: 'realword',
  name: 'Real Word?',
  description: 'Is it a real word or a made-up one, like “planet” or “plomet”? Answer as fast as you can. Trains instant word recognition.',
  icon: '📖',
  category: 'language',
  tags: ['words', 'lexical-decision', 'vocabulary', 'reading', 'reaction-time', 'timed'],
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
      { keys: ['←'], action: 'Made up' },
      { keys: ['→'], action: 'Real' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.length === 'mixed' ? '4–8' : d.length} letters · made-up words: ${d.closeness}`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} #${d.n} ${d.text}${d.from ? ` (from ${d.from})` : ''}: ${
          d.correct ? kind(d.said) : `said ${kind(d.said)}, it was ${kind(d.real)}`
        } · ${d.rtMs} ms`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered} · median: real ${ms(d.medianRealMs)}, made-up ${ms(d.medianFakeMs)}`;
      default:
        return null;
    }
  },
});
