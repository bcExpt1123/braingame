import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TwoRulesGame').then((m) => m.TwoRulesGame));

const yesNo = (v: unknown) => (v ? 'yes' : 'no');

export const tworules = defineGame({
  id: 'tworules',
  name: 'Two Rules',
  description: 'A card with a letter and a number appears. Top half: is the number even? Bottom half: is the letter a vowel? Trains task switching.',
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
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.length} · ${d.switchPct}% switches${d.cards ? ` · ${d.switches} of ${d.cards} cards switch` : ''}`;
      case 'trial': {
        const what = `#${d.trial} ${d.card}${d.switched ? ' (switch)' : ''}`;
        switch (d.result) {
          case 'correct':
            return `✓ ${what} → ${yesNo(d.said)} · ${d.rtMs} ms`;
          case 'wrong':
            return `✗ ${what} → said ${yesNo(d.said)}, it was ${yesNo(d.answer)} · ${d.rtMs} ms`;
          case 'miss':
            return `✗ ${what} → no answer (it was ${yesNo(d.answer)})`;
          default:
            return null;
        }
      }
      case 'time_up':
        return `Time up · ${d.correct} right of ${d.answered}`;
      default:
        return null;
    }
  },
});
