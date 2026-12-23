import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TwoRulesOverdriveGame').then((m) => m.TwoRulesOverdriveGame));

const yesNo = (v: unknown) => (v ? 'yes' : 'no');

export const tworulesod = defineGame({
  id: 'tworulesod',
  name: 'Two Rules Overdrive',
  description: 'A harder Two Rules: the card lands in one of four corners, each with its own question (even? vowel? greater than 5? capital letter?). Trains task switching under a heavier load.',
  icon: '🔀',
  category: 'attention',
  tags: ['task-switching', 'flexibility', 'executive-function', 'reaction-time', 'letters', 'numbers'],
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
      { keys: ['←'], action: 'No' },
      { keys: ['→'], action: 'Yes' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · rules ${d.showRules ? 'shown' : 'hidden'} · ${d.rules}`;
      case 'trial': {
        const what = `#${d.trial} ${d.card} (${d.rule})${d.switched ? ' · moved' : ''}`;
        if (d.result === 'correct') return `✓ ${what} → ${yesNo(d.said)} · ${d.rtMs} ms`;
        if (d.result === 'wrong') return `✗ ${what} → said ${yesNo(d.said)}, it was ${yesNo(d.answer)} · ${d.rtMs} ms`;
        return `✗ ${what} → no answer (it was ${yesNo(d.answer)})`;
      }
      case 'time_up':
        return `Time up · ${d.correct} right of ${d.answered}`;
      default:
        return null;
    }
  },
});
