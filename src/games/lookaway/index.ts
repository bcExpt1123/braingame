import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./LookAwayGame').then((m) => m.LookAwayGame));

const ARROW: Record<string, string> = { up: '↑', down: '↓', left: '←', right: '→' };

export const lookaway = defineGame({
  id: 'lookaway',
  name: 'Look Away',
  description: 'A flash on one side, then a tiny arrow on the same side or the other. Catch which way it points before it is covered. Trains fast eye movements and resisting a sudden flash.',
  icon: '👀',
  category: 'attention',
  tags: ['antisaccade', 'eye-movements', 'inhibition', 'attention', 'speed', 'focus'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '↑', '→', '↓'], action: 'Which way the arrow pointed' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.mode} · from ${d.startDisplayMs} ms`;
      case 'trial': {
        const head = `#${d.trial} ${d.rule} · ${d.displayMs} ms`;
        switch (d.result) {
          case 'correct':
            return `✓ ${head} · ${ARROW[String(d.dir)]} · ${d.rtMs} ms → next ${d.nextDisplayMs} ms`;
          case 'wrong':
            return `✗ ${head} · was ${ARROW[String(d.dir)]}, said ${ARROW[String(d.answer)]} → next ${d.nextDisplayMs} ms`;
          case 'timeout':
            return `✗ ${head} · no answer (was ${ARROW[String(d.dir)]}) → next ${d.nextDisplayMs} ms`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
