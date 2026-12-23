import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SumsLettersGame').then((m) => m.SumsLettersGame));

const said = (v: unknown) => (v == null ? 'no answer' : v ? 'right' : 'wrong');

export const sumsletters = defineGame({
  id: 'sumsletters',
  name: 'Sums & Letters',
  description: 'Check a quick sum, then remember the letter that follows. After a few, recall all the letters in order. Sets get longer as you improve. Trains holding information while you work on something else.',
  icon: '🧮',
  category: 'memory',
  tags: ['working-memory', 'operation-span', 'complex-span', 'letters', 'mental-math', 'adaptive'],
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
      { keys: ['←', '→'], action: 'Sum is wrong / right' },
      { keys: ['Letters'], action: 'Recall a letter' },
      { keys: ['Space'], action: 'A letter you don’t know' },
      { keys: ['Backspace'], action: 'Take the last letter back' },
      { keys: ['Enter'], action: 'Done / next set' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'game_started':
        return `Start at ${d.startSize} · ${d.sums} sums · ${Number(d.sumMs) / 1000} s each · ${d.sets} sets`;
      case 'set_started':
        return `Set ${d.set}: ${d.size} letters (${d.letters})`;
      case 'sum':
        return `${d.said === d.correct ? '✓' : '✗'} ${d.sum}: ${said(d.said)}${d.said == null ? '' : ` · ${d.rtMs} ms`}`;
      case 'recall':
        return `Set ${d.set}: ${d.letters} → ${d.recalled} · ${d.right}/${d.size} in place · sums ${d.sumsRight}/${d.size}${Number(d.factor) < 1 ? ` (×${d.factor})` : ''} · +${d.points} · next ${d.next}`;
      default:
        return null;
    }
  },
});
