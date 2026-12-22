import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./SoundSightGame').then((m) => m.SoundSightGame));

export const soundsight = defineGame({
  id: 'soundsight',
  name: 'Sound & Sight',
  description: 'Hear "color" or "shape", see a card, and pick the tile that matches it on what you heard, even when the printed word says otherwise.',
  icon: '👂',
  category: 'attention',
  tags: ['audiovisual', 'cross-modal', 'conflict', 'speech', 'reaction-time'],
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
      { keys: ['1–4'], action: 'Pick a tile' },
      { keys: ['R'], action: 'Say the cue again' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'card_shown':
        return `Card ${d.n}: heard "${d.cue}", printed ${String(d.printed).toUpperCase()} · ${d.card}`;
      case 'answer':
        if (d.result === 'timeout') return `✗ Card ${d.n}: too slow (${d.right})`;
        return `${d.result === 'right' ? '✓' : '✗'} Card ${d.n}: ${d.picked}${d.result === 'right' ? '' : ` (right: ${d.right})`}${d.lure ? ` · matched the other dimension` : ''}${d.conflict ? ' · conflict card' : ''} · ${d.rtMs} ms`;
      case 'repeat':
        return `Cue repeated on card ${d.n}`;
      case 'no_voice':
        return 'No speech voice: cues shown as text';
      case 'game_over':
        return `Done · ${d.right} of ${d.answered} right · same-word cards ${d.sameAccuracy ?? '—'}%, conflict cards ${d.conflictAccuracy ?? '—'}%`;
      default:
        return null;
    }
  },
});
