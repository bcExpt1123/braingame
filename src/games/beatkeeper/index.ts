import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./BeatKeeperGame').then((m) => m.BeatKeeperGame));

export const beatkeeper = defineGame({
  id: 'beatkeeper',
  name: 'Beat Keeper',
  description: 'A short rhythm plays on a few pads. Play it back with the same timing. Rhythms get longer and trickier. Trains timing and auditory attention.',
  icon: '🥁',
  category: 'attention',
  tags: ['rhythm', 'timing', 'auditory', 'sound', 'memory'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4'], action: 'Tap a pad' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'rhythm_played':
        return `Rhythm ${d.round} · ${d.length} notes · pad@ms ${d.pattern}`;
      case 'rhythm_replayed':
        return `Rhythm ${d.round} played again after a pause`;
      case 'playback':
        return `${d.hits === d.length ? '✓' : '·'} Rhythm ${d.round}: ${d.hits} / ${d.length} hit · ±${d.medianErrMs} ms · +${d.points} · off by ${d.errors}`;
      case 'game_over':
        return `Done · ${d.hits} of ${d.notes} notes · ${d.perfect} perfect`;
      default:
        return null;
    }
  },
});
