import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./QuickSpotGame').then((m) => m.QuickSpotGame));

export const quickspot = defineGame({
  id: 'quickspot',
  name: 'Quick Spot',
  description: 'A busy strip of objects scrolls past quickly. Afterwards, answer a question: did a given object go by, or how many of them went by? Trains fast visual processing and attention.',
  icon: '🎞️',
  category: 'speed',
  tags: ['visual-processing', 'scrolling', 'counting', 'recognition', 'speed'],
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
      { keys: ['Y', '←'], action: 'Yes, it went by' },
      { keys: ['N', '→'], action: 'No, it did not' },
      { keys: ['1', '2', '3', '4'], action: 'Pick a count' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.speed} scroll · ${d.length} strip · ${d.questions} · ${d.rounds} rounds`;
      case 'answer': {
        const q = d.kind === 'seen' ? `${d.about}?` : `how many ${d.by === 'shape' ? `${d.about}s` : `${d.about} things`}?`;
        const exp = d.kind === 'seen' ? (d.expected ? 'yes' : 'no') : String(d.expected);
        const giv = d.given == null ? null : d.kind === 'seen' ? (d.given ? 'yes' : 'no') : String(d.given);
        if (giv == null) return `⏱ #${d.n} ${q} time ran out (${exp})`;
        return d.correct ? `✓ #${d.n} ${q} ${giv} · ${d.rtMs} ms` : `✗ #${d.n} ${q} said ${giv}, it was ${exp}`;
      }
      case 'finished':
        return `Done · ${d.correct} of ${d.rounds} right`;
      default:
        return null;
    }
  },
});
