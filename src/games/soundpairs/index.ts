import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SoundPairsGame').then((m) => m.SoundPairsGame));

export const soundpairs = defineGame({
  id: 'soundpairs',
  name: 'Sound Pairs',
  description: 'A grid of face-down cards, each hiding a sound: a tone or a syllable. Flip two at a time to find the matching sounds. Trains auditory memory. Sound on.',
  icon: '🔉',
  category: 'memory',
  tags: ['auditory', 'memory', 'pairs', 'sound', 'matching'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab', 'Enter'], action: 'Move to a card and flip it' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'board_dealt':
        return `${String(d.grid).replace('x', '×')} · ${d.sounds} · ${d.pairs} pairs · par ${d.par} flips`;
      case 'pair':
        return `✓ Pair ${d.pairs}/${d.of}: ${d.sound} · ${d.flips} flips`;
      case 'miss':
        return `✗ No match${d.forgotten ? ' (heard its partner before)' : ''} · ${d.flips} flips`;
      case 'finished':
        return `Done in ${d.flips} flips (par ${d.par}) · ${d.misses} misses`;
      default:
        return null;
    }
  },
});
