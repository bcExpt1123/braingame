import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board and the sentences are code-split: they are only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SenseGame').then((m) => m.SenseGame));

const kind = (v: unknown) => (v ? 'sense' : 'nonsense');

export const sense = defineGame({
  id: 'sense',
  name: 'Sense or Nonsense',
  description: 'Short sentences appear one at a time. Does each one make sense? Answer as fast as you can. Trains reading for meaning at speed.',
  icon: '🙃',
  category: 'language',
  tags: ['reading', 'sentences', 'comprehension', 'processing-speed', 'yes-no', 'timed'],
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
      { keys: ['←'], action: 'Nonsense' },
      { keys: ['→'], action: 'Sense' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.length} sentences`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} #${d.n} “${d.text}” ${
          d.correct ? kind(d.said) : `said ${kind(d.said)}, it was ${kind(d.sense)}`
        } · ${d.rtMs} ms`;
      case 'time_up':
        return `${d.allRead ? 'All sentences read' : 'Time up'} · ${d.correct} right, ${d.wrong} wrong of ${d.answered} · ${d.wordsPerMinute} words read a minute`;
      default:
        return null;
    }
  },
});
