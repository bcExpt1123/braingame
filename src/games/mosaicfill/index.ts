import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./MosaicFillGame').then((m) => m.MosaicFillGame));

export const mosaicfill = defineGame({
  id: 'mosaicfill',
  name: 'Mosaic Fill',
  description: 'Fill an outline completely with a set of pieces: drag them into place and rotate or flip them to fit. Every outline is cut from the pieces, so it always fits exactly. Trains spatial reasoning.',
  icon: '🧩',
  category: 'spatial',
  tags: ['spatial', 'puzzle', 'rotation', 'tiling'],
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
      { keys: ['1–8'], action: 'Pick a piece' },
      { keys: ['←', '↑', '→', '↓'], action: 'Move the picked piece' },
      { keys: ['R'], action: 'Rotate (also while dragging)' },
      { keys: ['F'], action: 'Flip (also while dragging)' },
      { keys: ['Backspace'], action: 'Back to the tray' },
      { keys: ['Enter'], action: 'Next puzzle' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'puzzle_started':
        return `Puzzle ${d.puzzle}: ${d.pieces} pieces, ${d.cells} cells · par ${d.par} s`;
      case 'placed':
        return `Piece ${d.piece} → column ${d.x}, row ${d.y}`;
      case 'to_tray':
        return `Piece ${d.piece} back to the tray`;
      case 'rotated':
        return `Piece ${d.piece} rotated`;
      case 'flipped':
        return `Piece ${d.piece} flipped`;
      case 'puzzle_solved':
        return `✓ Puzzle ${d.puzzle} filled in ${d.sec} s (par ${d.par} s, +${d.bonus}) · ${d.moves} moves`;
      case 'all_solved':
        return `All outlines filled · speed bonus ${d.speedPoints}`;
      default:
        return null;
    }
  },
});
