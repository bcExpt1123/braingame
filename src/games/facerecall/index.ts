import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { VARIATION_TEXT, type Variation } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FaceRecallGame').then((m) => m.FaceRecallGame));

export const facerecall = defineGame({
  id: 'facerecall',
  name: 'Face Recall',
  description: 'A face is shown for a moment. After a short wait, pick it out of a lineup of look-alikes, sometimes seen from an angle or with a detail changed. Trains face recognition.',
  icon: '🙂',
  category: 'memory',
  tags: ['faces', 'face-recognition', 'visual-memory', 'lineup', 'recognition'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '…', '9'], action: 'Pick a face in the lineup' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'pick': {
        const v = VARIATION_TEXT[d.variation as Variation] ?? String(d.variation);
        return d.correct
          ? `✓ Round ${d.round}: face ${d.picked} · ${v} · ${d.rtMs} ms`
          : `✗ Round ${d.round}: picked ${d.picked}, was ${d.answer} · ${v} · differed in ${d.missed} · ${d.rtMs} ms`;
      }
      case 'game_over':
        return `Done · ${d.correct}/${d.rounds} right · ${d.accuracy}%`;
      default:
        return null;
    }
  },
});
