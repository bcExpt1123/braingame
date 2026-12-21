import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { deltaText } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ShadeSpotGame').then((m) => m.ShadeSpotGame));

const d = (v: unknown) => deltaText(Number(v));

export const shadespot = defineGame({
  id: 'shadespot',
  name: 'Shade Spotter',
  description: 'All the tiles share one color except one, a slightly different shade. Tap it before time runs out. The grid grows and the difference shrinks as you improve. Trains color discrimination and fast visual search.',
  icon: '🎨',
  category: 'attention',
  tags: ['color', 'visual-search', 'perception', 'attention', 'speed', 'grid', 'accessibility'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  formatEvent: (e) => {
    const data = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${data.lightnessOnly ? 'Lightness only (color-vision friendly)' : data.types} · ${data.durationSec} s`;
      case 'grid_shown':
        return `Grid ${data.n} · ${data.grid}×${data.grid} · ${data.type} ${d(data.delta)}`;
      case 'found':
        return `✓ ${data.type} ${d(data.delta)} at r${data.row} c${data.col} · ${(Number(data.rtMs) / 1000).toFixed(2)} s${Number(data.wrongTaps) ? ` · ${data.wrongTaps} wrong` : ''} · +${data.points} → next ${d(data.nextDelta)}`;
      case 'wrong':
        return `✗ ${data.type} ${d(data.delta)}: r${data.row} c${data.col} is not it (−2 s)`;
      case 'time_up': {
        const per = (['hue', 'lightness', 'saturation'] as const)
          .filter((t) => data[t])
          .map((t) => {
            const v = data[t] as { finest: number | null; final: number };
            return `${t} smallest ${v.finest != null ? d(v.finest) : '—'}, ended ${d(v.final)}`;
          });
        return `Time! ${data.found} found${per.length ? ` · ${per.join(' · ')}` : ''}${data.hardest ? ` · hardest: ${data.hardest}` : ''}`;
      }
      default:
        return null;
    }
  },
});
