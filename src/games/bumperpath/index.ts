import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const bounces = (n: unknown) => `${n} bounce${Number(n) === 1 ? '' : 's'}`;

const Game = lazyWithPreload(() => import('./BumperPathGame').then((m) => m.BumperPathGame));

export const bumperpath = defineGame({
  id: 'bumperpath',
  name: 'Bumper Path',
  description: 'A board of diagonal bumpers shows briefly, then hides. A ball is launched from the edge: tap where it will leave after bouncing off the hidden bumpers. Trains spatial memory and mental simulation.',
  icon: '🎱',
  category: 'spatial',
  tags: ['spatial-memory', 'mental-simulation', 'grid', 'visualization', 'planning'],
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
      { keys: ['Tab', 'Enter'], action: 'Move to a gate and pick it' },
      { keys: ['Enter', 'Space'], action: 'Next board' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'game_started':
        return `${d.size}×${d.size} · ${d.bumpers} bumpers · ${Number(d.previewMs) / 1000} s look · ${d.rounds} rounds`;
      case 'board':
        return `Board ${d.round}: ${d.bumpers} · ball from ${d.entry}`;
      case 'answer':
        return d.correct
          ? `✓ #${d.round} from ${d.entry} → ${d.answer} · ${bounces(d.bounces)} · ${d.rtMs} ms · +${d.points}`
          : `✗ #${d.round} from ${d.entry} → said ${d.answer}, it left at ${d.exit} · ${bounces(d.bounces)} · ${d.rtMs} ms`;
      case 'results':
        return `${d.correct} of ${d.rounds} right · by bounces ${d.byBounces}`;
      default:
        return null;
    }
  },
});
