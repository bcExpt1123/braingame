import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./MatchBackOverdriveGame').then((m) => m.MatchBackOverdriveGame));

export const matchbackod = defineGame({
  id: 'matchbackod',
  name: 'Match Back Overdrive',
  description: 'A harder Match Back: each card has a picture and a color. Does it match the card two before on picture, on color, on both, or on neither? Trains working memory.',
  icon: '🃏',
  category: 'memory',
  tags: ['n-back', '2-back', 'working-memory', 'cards', 'dual', 'timed'],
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
      { keys: ['1'], action: 'Same picture' },
      { keys: ['2'], action: 'Same color' },
      { keys: ['3'], action: 'Both' },
      { keys: ['4'], action: 'Neither' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.pictures} pictures · ${d.colors} colors · first: ${d.first}, ${d.second}`;
      case 'answer':
        return d.correct
          ? `✓ #${d.n} ${d.twoBack} … ${d.card}: ${d.said} · ${d.rtMs} ms · ×${d.multiplier}`
          : `✗ #${d.n} ${d.twoBack} … ${d.card}: said ${d.said}, it was ${d.kind}${d.lure ? ' (lure from the card just before)' : ''} · ${d.rtMs} ms`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered}${d.lureErrors ? ` · ${d.lureErrors} lure mistakes` : ''}`;
      default:
        return null;
    }
  },
});
