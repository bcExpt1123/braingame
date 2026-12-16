import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { DIR_GLYPH, type Dir } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./DriftDotsGame').then((m) => m.DriftDotsGame));

const glyph = (d: unknown) => DIR_GLYPH[d as Dir] ?? '?';
const pct = (c: unknown) => `${Math.round(Number(c) * 1000) / 10}%`;

export const driftdots = defineGame({
  id: 'driftdots',
  name: 'Drift Dots',
  description: 'A cloud of dots: some drift together, the rest wander at random. Say which way the group is going as fewer and fewer move together. Trains motion sensitivity.',
  icon: '🫧',
  category: 'speed',
  tags: ['motion', 'perception', 'coherence', 'speed', 'vision', 'staircase'],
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
      { keys: ['←', '↑', '→', '↓'], action: 'Which way the dots drifted' },
      { keys: ['two arrows', '1–9 (number pad)'], action: 'Diagonals (8 directions)' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.directions} directions · ${d.viewMs} ms${d.slowDots ? ' · slow dots (reduced motion)' : ''}`;
      case 'trial': {
        const head = `#${d.trial} ${pct(d.coherence)} · ${d.viewMs} ms`;
        switch (d.result) {
          case 'correct':
            return `✓ ${head} · ${glyph(d.dir)} · ${d.rtMs} ms → next ${pct(d.nextCoherence)}`;
          case 'wrong':
            return `✗ ${head} · was ${glyph(d.dir)}, said ${glyph(d.answer)} → next ${pct(d.nextCoherence)}`;
          case 'timeout':
            return `✗ ${head} · no answer (was ${glyph(d.dir)}) → next ${pct(d.nextCoherence)}`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
