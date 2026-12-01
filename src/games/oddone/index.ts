import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { diffText, type Kind } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./OddOneGame').then((m) => m.OddOneGame));

export const oddone = defineGame({
  id: 'oddone',
  name: 'Odd One Out',
  description: 'One tile in the grid is slightly different. Find it fast. The difference gets smaller every round.',
  icon: '🔍',
  category: 'attention',
  tags: ['visual-search', 'attention', 'perception', 'detail', 'grid', 'speed'],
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
      case 'round_shown':
        return `Round ${d.round} · ${d.kind}, ${diffText(d.kind as Kind, Number(d.diff))} off`;
      case 'found':
        return `✓ Round ${d.round} at r${d.row} c${d.col} · ${(Number(d.rtMs) / 1000).toFixed(2)} s${Number(d.wrongTaps) ? ` · ${d.wrongTaps} wrong` : ''}`;
      case 'wrong':
        return `✗ Round ${d.round}: r${d.row} c${d.col} is not it`;
      default:
        return null;
    }
  },
});
