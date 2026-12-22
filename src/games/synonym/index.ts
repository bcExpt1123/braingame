import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SynonymGame').then((m) => m.SynonymGame));

const TRAP: Record<string, string> = { antonym: 'the opposite', lookalike: 'a look-alike', related: 'a related word' };

export const synonym = defineGame({
  id: 'synonym',
  name: 'Synonym Pick',
  description: 'A target word and several options, some of them look-alikes, opposites or related words. Pick the true synonym. Trains vocabulary.',
  icon: '🔁',
  category: 'language',
  tags: ['vocabulary', 'synonyms', 'words', 'meaning', 'speed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4', '5'], action: 'Pick an option' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.questions} words · ${d.options} options · ${d.questionSec} s each`;
      case 'question_shown':
        return `#${d.n} ${d.word}: ${d.options}`;
      case 'answer':
        if (d.given == null) return `⏱ #${d.n} ${d.word}: time ran out (${d.synonym})`;
        return d.correct
          ? `✓ #${d.n} ${d.word} = ${d.synonym} · ${d.rtMs} ms · +${d.speedBonus} speed`
          : `✗ #${d.n} ${d.word} → “${d.given}” (${TRAP[String(d.trap)] ?? 'wrong'}), it was ${d.synonym} · ${d.rtMs} ms`;
      case 'finished':
        return `Done · ${d.correct} right, ${d.wrong} wrong (${d.antonym} opposite, ${d.lookalike} look-alike, ${d.related} related), ${d.timeouts} timed out`;
      default:
        return null;
    }
  },
});
