import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./HarborRouteGame').then((m) => m.HarborRouteGame));

export const harborroute = defineGame({
  id: 'harborroute',
  name: 'Harbor Route',
  description: 'Plan a boat’s whole route to the dock, turn by turn, past patrol boats sailing fixed patterns. Draw the path, press Go and watch it play out. Trains planning.',
  icon: '⛵',
  category: 'logic',
  tags: ['planning', 'timing', 'puzzle', 'routing'],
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
      { keys: ['←', '↑', '→', '↓'], action: 'Add a move to the plan' },
      { keys: ['Space', 'W'], action: 'Add a wait' },
      { keys: ['Backspace', 'U'], action: 'Undo the last step' },
      { keys: ['Enter'], action: 'Go / next harbor' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'harbor_started':
        return `Harbor ${d.harbor}: ${d.size}×${d.size}, ${d.patrols} patrol${d.patrols === 1 ? '' : 's'} · ${d.budget} moves allowed (fewest ${d.optimal})`;
      case 'run':
        return `Go: ${d.moves} moves, ${d.waits} wait${d.waits === 1 ? '' : 's'}`;
      case 'caught':
        return `✗ Caught by patrol ${d.patrol} on turn ${d.turn}${d.headOn ? ' head-on' : ''} (row ${d.row}, column ${d.col})`;
      case 'docked':
        return `✓ Harbor ${d.harbor} docked in ${d.moves}/${d.budget} moves (fewest ${d.optimal}) · ${d.spare} spare`;
      case 'all_docked':
        return `Every harbor crossed · ${d.spareMoves} spare moves · caught ${d.caught}×`;
      default:
        return null;
    }
  },
});
