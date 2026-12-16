import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { px } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./LineUpGame').then((m) => m.LineUpGame));

const ARROW: Record<string, string> = { left: '←', right: '→' };

export const lineup = defineGame({
  id: 'lineup',
  name: 'Line Up',
  description: 'Two short lines, one above the other. Is the lower one shifted left or right? The shift shrinks to a fraction of a pixel. Trains fine visual acuity.',
  icon: '📏',
  category: 'attention',
  tags: ['vernier', 'acuity', 'vision', 'perception', 'attention', 'staircase'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '→'], action: 'Which way the lower line is shifted' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.displayMs ? `${d.displayMs} ms` : 'unlimited'} · screen ${d.dpr}× pixels`;
      case 'trial': {
        const head = `#${d.trial} ${px(Number(d.offset))} · gap ${d.gap}`;
        switch (d.result) {
          case 'correct':
            return `✓ ${head} · ${ARROW[String(d.side)]} · ${d.rtMs} ms → next ${px(Number(d.nextOffset))}`;
          case 'wrong':
            return `✗ ${head} · was ${ARROW[String(d.side)]} → next ${px(Number(d.nextOffset))}`;
          case 'timeout':
            return `✗ ${head} · no answer (was ${ARROW[String(d.side)]}) → next ${px(Number(d.nextOffset))}`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
