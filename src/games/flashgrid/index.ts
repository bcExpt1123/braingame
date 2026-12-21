import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FlashGridGame').then((m) => m.FlashGridGame));

export const flashgrid = defineGame({
  id: 'flashgrid',
  name: 'Flash Grid',
  description: 'Some tiles light up together for a moment. Tap the same tiles once they go dark. Trains spatial memory.',
  icon: '🟦',
  category: 'memory',
  tags: ['spatial-memory', 'visual-memory', 'grid', 'pattern', 'working-memory'],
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
      case 'board_started':
        return `Board ${d.board}/${d.boards} · ${d.tiles} tiles on ${d.grid}×${d.grid}`;
      case 'board_done': {
        const looked = d.studyMs == null ? '' : ` · studied ${(Number(d.studyMs) / 1000).toFixed(1)} s`;
        return d.perfect
          ? `✓ Board ${d.board} perfect: ${d.tiles} tiles${looked} · ${d.timeMs} ms`
          : `✗ Board ${d.board}: ${d.found}/${d.tiles} right · wrong ${d.wrongCells} · missed ${d.missedCells}${looked} · ${d.timeMs} ms`;
      }
      case 'game_over':
        return `Done · ${d.perfectBoards}/${d.boards} perfect · best ${d.bestTiles} tiles · ${d.accuracy}% right`;
      default:
        return null;
    }
  },
});
