import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./NumberPyramidGame').then((m) => m.NumberPyramidGame));

export const numberpyramid = defineGame({
  id: 'numberpyramid',
  name: 'Number Pyramid',
  description: 'Rows form a pyramid, each wider than the one above. Look only down the middle; each row flashes once, then type the items at its left and right ends. Trains taking in a whole line at once, as in fast reading.',
  icon: '🔺',
  category: 'attention',
  tags: ['reading', 'visual span', 'peripheral vision', 'speed reading', 'numbers'],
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
      { keys: ['0–9', 'A–Z'], action: 'Type the left end, then the right end' },
      { keys: ['Enter'], action: 'Submit the row / next pyramid' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'pyramid_started':
        return `Pyramid ${d.n}/${d.of} · ${d.rows} rows · widest gap ${d.widest}`;
      case 'row': {
        const mark = d.leftOk && d.rightOk ? '✓' : d.leftOk || d.rightOk ? '½' : '✗';
        return `${mark} ${d.pyramid}.${d.row} gap ${d.gap}: ${d.left} … ${d.right} · said ${d.saidLeft || '—'} … ${d.saidRight || '—'} · +${d.points}`;
      }
      case 'pyramid_done':
        return `Pyramid ${d.n} done · ${d.ends}/${Number(d.rows) * 2} ends · widest with both ${d.widestBoth || '—'}`;
      case 'game_over':
        return `Done · ${d.ends}/${Number(d.rows) * 2} ends · ${d.bothRows} rows with both · widest with both ${d.widestBoth || '—'}`;
      default:
        return null;
    }
  },
});
