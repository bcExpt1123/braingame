import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./FaceProfilesGame').then((m) => m.FaceProfilesGame));

const KIND_TEXT: Record<string, string> = {
  'name-from-face': 'name from face',
  'face-from-name': 'face from name',
  'fact-from-face': 'fact from face',
  'fact-from-name': 'fact from name',
  'face-from-fact': 'face from fact',
  'fact-from-fact': 'fact from fact',
};

export const faceprofiles = defineGame({
  id: 'faceprofiles',
  name: 'Face Profiles',
  description: 'Meet people, each with a face, a name and a few facts. Then answer questions about them, asked in different ways.',
  icon: '🪪',
  category: 'memory',
  tags: ['faces', 'names', 'associative-memory', 'people'],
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
      { keys: ['Enter'], action: 'Next person while studying' },
      { keys: ['1–4'], action: 'Pick an answer' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'person_met':
        return `Met ${d.name}${d.job ? ` · ${d.job}` : ''}${d.town ? ` · from ${d.town}` : ''}${d.hobby ? ` · ${d.hobby}` : ''}`;
      case 'quiz_started':
        return `Questions start · ${d.questions} in all`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} Q${d.n} (${KIND_TEXT[String(d.kind)] ?? d.kind}) about ${d.person}: ${d.right}`;
      case 'game_over':
        return `Done · ${d.correct} of ${d.questions} right · names ${d.names} · facts ${d.facts}`;
      default:
        return null;
    }
  },
});
