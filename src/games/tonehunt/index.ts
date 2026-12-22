import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ToneHuntGame').then((m) => m.ToneHuntGame));

export const tonehunt = defineGame({
  id: 'tonehunt',
  name: 'Tone Hunt',
  description: 'Hear a target tone, then a sequence of tones. Tap each time the target tone plays. The tones get closer in pitch as you improve. Trains auditory memory and discrimination. Sound on.',
  icon: '🎵',
  category: 'memory',
  tags: ['auditory', 'pitch', 'sound', 'discrimination', 'adaptive'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Space', 'J'], action: 'Tap when the target tone plays' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.length} tones · ${d.gap} gap · ${d.trials} trials${d.sound === false ? ' · no sound available' : ''}`;
      case 'trial': {
        const ok = d.misses === 0 && d.falseTaps === 0;
        return `${ok ? '✓' : '✗'} Trial ${d.n} at ${d.gapCents}¢: ${d.hits}/${d.targets} targets${d.falseTaps ? ` · ${d.falseTaps} false tap${Number(d.falseTaps) > 1 ? 's' : ''}` : ''}`;
      }
      case 'finished':
        return `Done · ${d.hits}/${d.targets} targets · ${d.falseTaps} false taps · final gap ${d.finalGapCents}¢`;
      default:
        return null;
    }
  },
});
