import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board and the word list are code-split: they are only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TwinWordsGame').then((m) => m.TwinWordsGame));

const kind = (v: unknown) => (v ? 'same' : 'different');

export const twinwords = defineGame({
  id: 'twinwords',
  name: 'Twin Words',
  description: 'Two columns of look-alike words or numbers. Mark each row as same or different, as fast as you can. Trains quick, accurate word recognition.',
  icon: '👯',
  category: 'speed',
  tags: ['words', 'numbers', 'proofreading', 'processing-speed', 'comparison', 'timed'],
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
      { keys: ['←'], action: 'Different' },
      { keys: ['→'], action: 'Same' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.content} · ${d.length} characters`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} #${d.n} ${d.left} / ${d.right}: ${
          d.correct ? kind(d.said) : `said ${kind(d.said)}, it was ${kind(d.same)}`
        }${d.change ? ` (${d.change})` : ''} · ${d.rtMs} ms`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered} · ${d.missed} differences missed, ${d.falseAlarms} same rows marked different`;
      default:
        return null;
    }
  },
});
