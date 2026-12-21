import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./CardBackGame').then((m) => m.CardBackGame));

const SAID: Record<string, string> = { match: 'match', none: 'no', suit: 'suit', rank: 'rank', both: 'both' };

export const cardback = defineGame({
  id: 'cardback',
  name: 'Card Back',
  description: 'Playing cards are dealt one at a time. Does each one match the card N back: by suit, by rank, or both? Trains working memory.',
  icon: '♦️',
  category: 'memory',
  tags: ['n-back', 'working-memory', 'memory', 'cards', 'suit', 'rank'],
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
      { keys: ['←', 'F'], action: 'No (suit or rank rounds)' },
      { keys: ['→', 'J'], action: 'Match (suit or rank rounds)' },
      { keys: ['1', '2', '3', '4'], action: 'Neither / Suit / Rank / Both (suit & rank rounds)' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.n}-back · ${d.dimension} · ${d.trials} cards · first: ${d.first}`;
      case 'card_shown':
        return `Remember ${d.card} (${d.index} of ${d.n})`;
      case 'answer': {
        const cards = `${d.back} … ${d.card}`;
        return d.correct
          ? `✓ #${d.trial} ${cards}: ${SAID[String(d.said)] ?? d.said} · ${d.rtMs} ms`
          : `✗ #${d.trial} ${cards}: said ${SAID[String(d.said)] ?? d.said}, it was ${SAID[String(d.expected)] ?? d.expected} · ${d.rtMs} ms`;
      }
      case 'round_done':
        return `Done · ${d.correct}/${d.answered} right (${d.accuracy}%) · best streak ${d.bestStreak}${d.lureErrors ? ` · lure errors ${d.lureErrors}` : ''}`;
      default:
        return null;
    }
  },
});
