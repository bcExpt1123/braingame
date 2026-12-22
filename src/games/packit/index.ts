import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./PackItGame').then((m) => m.PackItGame));

export const packit = defineGame({
  id: 'packit',
  name: 'Pack It',
  description: 'A suitcase has one empty gap. Pick the piece that fills it exactly; pieces may be shown turned. Trains spatial visualization under time pressure.',
  icon: '🧳',
  category: 'spatial',
  tags: ['spatial', 'mental-rotation', 'polyomino', 'visualization', 'timed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4'], action: 'Pick a piece' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.size}-square pieces${d.flips ? ' · flips on' : ''} · ${d.rounds} rounds · ${d.puzzleSec} s each`;
      case 'puzzle_shown':
        return `Puzzle ${d.n}`;
      case 'pick':
        if (d.given == null) return `⏱ Puzzle ${d.n}: time ran out`;
        return d.correct ? `✓ Puzzle ${d.n}: piece ${d.given} fits · ${d.rtMs} ms · +${d.points}` : `✗ Puzzle ${d.n}: piece ${d.given} doesn't fit · ${d.points}`;
      case 'finished':
        return `Done · ${d.correct} right · ${d.wrong} wrong · ${d.timeouts} timed out`;
      default:
        return null;
    }
  },
});
