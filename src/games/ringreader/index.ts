import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./RingReaderGame').then((m) => m.RingReaderGame));

export const ringreader = defineGame({
  id: 'ringreader',
  name: 'Ring Reader',
  description: 'Eyes on the dot: letters flash in a ring around it, then a marker points to one spot. Which letter was there? The ring widens as you improve. Trains reading further from where you look.',
  icon: '⭕',
  category: 'attention',
  tags: ['peripheral', 'vision', 'reading', 'letters', 'staircase'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [{ keys: ['A–Z'], action: 'Type the letter at the marker' }],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.letters} letters · ${d.directions === 'lr' ? 'left and right' : 'all around'} · start ${d.start}${d.degrees ? '' : ' (W = screen width)'}`;
      case 'trial':
        return d.correct
          ? `✓ #${d.trial} ring ${d.ring} · ${d.direction} · ${d.target} · ${d.rtMs} ms → ${d.next}`
          : `✗ #${d.trial} ring ${d.ring} · ${d.direction} · said ${d.answer}, was ${d.target} → ${d.next}`;
      case 'results':
        return `Widest ring read reliably: ${d.reliable}`;
      default:
        return null;
    }
  },
});
