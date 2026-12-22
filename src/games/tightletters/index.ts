import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TightLettersGame').then((m) => m.TightLettersGame));

export const tightletters = defineGame({
  id: 'tightletters',
  name: 'Tight Letters',
  description: 'Eyes on the dot: three letters flash off to one side. Name the middle one. The letters squeeze closer together as you improve. Trains picking letters out of a crowd in side vision.',
  icon: '🔡',
  category: 'attention',
  tags: ['peripheral', 'vision', 'reading', 'letters', 'crowding', 'staircase'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [{ keys: ['A–Z'], action: 'Type the middle letter' }],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · side ${d.side} · ${d.distance} from the dot · start ${d.start} letter widths`;
      case 'trial':
        return d.correct
          ? `✓ #${d.trial} ${d.side} · ${d.spacing} · ${d.letters} · ${d.rtMs} ms → ${d.next}`
          : `✗ #${d.trial} ${d.side} · ${d.spacing} · ${d.letters}, said ${d.answer}${d.flanker ? ' (outer letter)' : ''} → ${d.next}`;
      case 'results':
        return `Tightest spacing read reliably: ${d.tightest}${d.flankerErrors ? ` · ${d.flankerErrors} outer-letter mix-ups` : ''}`;
      default:
        return null;
    }
  },
});
