import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./MatchBackGame').then((m) => m.MatchBackGame));

const yesNo = (v: unknown) => (v ? 'same' : 'different');

export const matchback = defineGame({
  id: 'matchback',
  name: 'Match Back',
  description: 'Cards are dealt one at a time. Is each one the same as the card two before it? A quick timed run that trains working memory.',
  icon: '🃏',
  category: 'memory',
  tags: ['2-back', 'working-memory', 'cards', 'symbols', 'reaction-time', 'timed'],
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
        return `${d.durationSec} s · ${d.setSize} cards · first: ${d.first}, ${d.second}`;
      case 'answer': {
        const card = `${d.twoBack} … ${d.card}${d.lure ? ' (repeat of the last card)' : ''}`;
        return d.correct
          ? `✓ #${d.n} ${card}: ${yesNo(d.said)} · ${d.rtMs} ms · ×${d.multiplier}`
          : `✗ #${d.n} ${card}: said ${yesNo(d.said)}, it was ${yesNo(d.match)} · ${d.rtMs} ms`;
      }
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered} · matches caught ${d.hits}/${d.matches} · lure errors ${d.lureErrors}`;
      default:
        return null;
    }
  },
});
