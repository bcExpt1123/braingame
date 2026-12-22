import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WordPairsGame').then((m) => m.WordPairsGame));

const MATCH = { exact: '', close: ' (close enough)', wrong: '' } as const;

export const wordpairs = defineGame({
  id: 'wordpairs',
  name: 'Word Pairs',
  description: 'Study pairs of unrelated words, like “lamp – river”. Then see one word of each pair in a new order and pick or type its partner. Missed pairs come back until you know them all. Trains associative memory.',
  icon: '🔗',
  category: 'memory',
  tags: ['memory', 'words', 'associative memory', 'paired associates'],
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
      { keys: ['Enter'], action: 'Next pair while studying / go on / submit a typed answer' },
      { keys: ['1', '2', '3', '4'], action: 'Pick an answer' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'study':
        return `Study ${d.n}/${d.of}: ${d.a} – ${d.b}`;
      case 'question':
        return `Round ${d.round}: ${d.back ? `? – ${d.cue}` : `${d.cue} – ?`}`;
      case 'answer':
        return d.correct
          ? `✓ ${d.cue} → ${d.given}${MATCH[d.match as keyof typeof MATCH] ?? ''} · try ${d.try}`
          : `✗ ${d.cue} → ${d.given || '—'} · right: ${d.target} · try ${d.try}${d.gaveUp ? ' · given up' : ''}`;
      case 'review':
        return `Review before round ${d.round}: ${d.pairs} missed ${Number(d.pairs) === 1 ? 'pair' : 'pairs'}`;
      case 'game_over':
        return `Done in ${d.rounds} ${Number(d.rounds) === 1 ? 'round' : 'rounds'} · ${d.firstTry}/${d.questions} right the first time · ${d.later} later${Number(d.never) ? ` · ${d.never} not learned` : ''}`;
      default:
        return null;
    }
  },
});
