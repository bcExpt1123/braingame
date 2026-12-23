import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./StoryRecallGame').then((m) => m.StoryRecallGame));

export const storyrecall = defineGame({
  id: 'storyrecall',
  name: 'Story Recall',
  description: 'Read a short story once, at your own pace. After a short delay, answer questions about its details: who, where, when, how many and in what order. Trains remembering what you read.',
  icon: '📜',
  category: 'memory',
  tags: ['memory', 'reading', 'comprehension', 'details', 'delayed recall'],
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
      { keys: ['Enter'], action: 'Show the story / done reading / next' },
      { keys: ['1', '2', '3', '4'], action: 'Pick an answer (and the sums during the delay)' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'story_started':
        return `Story ${d.n}/${d.of}: “${d.title}” · ${d.words} words · ${d.questions} questions`;
      case 'story_read':
        return `Read story ${d.n} in ${(Number(d.ms) / 1000).toFixed(1)} s`;
      case 'delay_over':
        return `${d.s} s delay over`;
      case 'answer':
        return d.correct ? `✓ ${d.story}.${d.q} [${d.kind}] ${d.question} · ${d.given}` : `✗ ${d.story}.${d.q} [${d.kind}] ${d.question} · said ${d.given || '—'} · right: ${d.right}`;
      case 'game_over':
        return `Done · ${d.right}/${d.questions} details · reading ${(Number(d.readMs) / 1000).toFixed(0)} s`;
      default:
        return null;
    }
  },
});
