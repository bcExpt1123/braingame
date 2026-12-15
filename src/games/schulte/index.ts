import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SchulteGame').then((m) => m.SchulteGame));
// Multiplayer is split out the same way, so solo players never download it.
const LocalVersus = lazyWithPreload(() => import('./LocalVersus').then((m) => m.LocalVersus));
const OnlineRace = lazyWithPreload(() => import('./OnlineRace').then((m) => m.OnlineRace));

export const schulte = defineGame({
  id: 'schulte',
  name: 'Schulte Table',
  description: 'Find the numbers or letters in order as fast as you can. Trains focus, visual search and peripheral vision.',
  icon: '🔢',
  category: 'attention',
  tags: ['focus', 'visual-search', 'peripheral-vision', 'speed', 'grid', 'numbers'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  multiplayer: {
    local: LocalVersus,
    online: OnlineRace,
    preload: () => Promise.all([LocalVersus.preload(), OnlineRace.preload()]),
  },
  keyboard: {
    keys: [
      { keys: ['←', '↑', '→', '↓'], action: 'Move the cursor (wraps at the edges)' },
      { keys: ['Home', 'End'], action: 'Jump to the start / end of the row' },
      { keys: ['Enter', 'Space'], action: 'Pick the cell under the cursor' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'board_created':
        return `Board ${d.size}×${d.size}`;
      case 'hit':
        return `✓ ${d.value} at r${d.row} c${d.col} · ${d.rtMs} ms`;
      case 'miss':
        return `✗ Tapped ${d.tapped}, wanted ${d.wanted}`;
      case 'reshuffle':
        return '↻ Grid reshuffled';
      default:
        return null;
    }
  },
});
