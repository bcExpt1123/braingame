import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, showLabel, type ShowMode } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ConvQuizGame').then((m) => m.ConvQuizGame));

export const convquiz = defineGame({
  id: 'convquiz',
  name: 'Conversation Quiz',
  description: 'Read or listen to a short conversation between two people, then answer questions about what was said and what was meant. Trains comprehension and social reasoning.',
  icon: '💬',
  category: 'language',
  tags: ['reading', 'listening', 'comprehension', 'social', 'conversation', 'speech'],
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
      { keys: ['1', '2', '3', '4'], action: 'Pick an answer' },
      { keys: ['Enter', 'Space'], action: 'Go to the questions / next question' },
      { keys: ['R'], action: 'Play the conversation again (audio modes)' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'conversation_started':
        return `Conversation ${d.n}/${d.of}: “${d.title}” · ${d.level} · ${d.lines} lines · ${showLabel(d.mode as ShowMode).toLowerCase()}`;
      case 'to_questions':
        return `Questions for conversation ${d.n} after ${(Number(d.listenMs) / 1000).toFixed(1)} s${Number(d.replays) ? ` · ${d.replays} replay${d.replays === 1 ? '' : 's'}` : ''}`;
      case 'replay':
        return `↻ Played conversation ${d.n} again`;
      case 'answer':
        return d.correct
          ? `✓ ${d.n}.${d.q} ${d.question} · ${d.picked} · ${d.rtMs} ms`
          : `✗ ${d.n}.${d.q} ${d.question} · picked “${d.picked}”, right: “${d.right}” · ${d.rtMs} ms`;
      case 'no_speech':
        return 'This browser can’t read aloud: showing the conversations as text';
      case 'game_over':
        return `Done · ${d.correct}/${d.questions} right · ${d.perfect} perfect conversations`;
      default:
        return null;
    }
  },
});
