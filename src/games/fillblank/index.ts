import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FillBlankGame').then((m) => m.FillBlankGame));

export const fillblank = defineGame({
  id: 'fillblank',
  name: 'Fill the Blank',
  description: 'A sentence with a missing word and four choices. Pick the word that fits the context best. Trains reading comprehension.',
  icon: '✏️',
  category: 'language',
  tags: ['reading', 'comprehension', 'vocabulary', 'context', 'sentences'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4'], action: 'Pick a word' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.level} · ${d.questions} questions · ${d.questionSec} s each`;
      case 'question_shown':
        return `Q${d.n} (${d.level}): ${d.sentence} · ${d.options}`;
      case 'answer':
        if (d.given == null) return `⏱ Q${d.n}: time ran out (it was “${d.word}”)`;
        return d.correct ? `✓ Q${d.n} “${d.word}” · ${d.rtMs} ms · +${d.speedBonus} speed` : `✗ Q${d.n} “${d.given}”, it was “${d.word}” · ${d.rtMs} ms`;
      case 'finished':
        return `Done · ${d.correct} right, ${d.wrong} wrong, ${d.timeouts} timed out`;
      default:
        return null;
    }
  },
});
