import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { conversationsFor, type Conversation, type Level } from './conversations';
import type { ConvQuizSettings } from './settings';

/** Points for a right answer, by the conversation's level. */
export const LEVEL_POINTS: Record<Level, number> = { easy: 40, medium: 60, hard: 80 };

export interface DealtQuestion {
  q: string;
  /** Shuffled options. */
  options: string[];
  /** Index of the right option in `options`. */
  answer: number;
  why: string;
}

export interface DealtConversation extends Omit<Conversation, 'questions'> {
  questions: DealtQuestion[];
}

export interface Answer {
  conversation: number;
  question: number;
  picked: number;
  correct: boolean;
  level: Level;
  rtMs: number;
}

export interface ConvQuizState {
  conversations: DealtConversation[];
  answers: Answer[];
  over: boolean;
}

export function deal(conv: Conversation, rng: Rng = Math.random): DealtConversation {
  return {
    ...conv,
    questions: conv.questions.map((q) => {
      const order = shuffle(q.options.map((_, i) => i), rng);
      return { q: q.q, why: q.why, options: order.map((i) => q.options[i]), answer: order.indexOf(0) };
    }),
  };
}

/** Picks distinct conversations; mixed games go from easy to hard. */
export function createGame(settings: ConvQuizSettings, rng: Rng = Math.random): ConvQuizState {
  const pool = conversationsFor(settings.level);
  let picked = shuffle(pool, rng).slice(0, Math.min(settings.conversations, pool.length));
  if (settings.level === 'mixed') {
    const rank: Record<Level, number> = { easy: 0, medium: 1, hard: 2 };
    picked = [...picked].sort((a, b) => rank[a.level] - rank[b.level]);
  }
  return { conversations: picked.map((c) => deal(c, rng)), answers: [], over: picked.length === 0 };
}

export interface Position {
  conversation: number;
  question: number;
}

/** Where the n-th answer goes (n = answers given so far), or null past the end. */
export function positionAt(state: Pick<ConvQuizState, 'conversations'>, n: number): Position | null {
  let left = n;
  for (let c = 0; c < state.conversations.length; c++) {
    const count = state.conversations[c].questions.length;
    if (left < count) return { conversation: c, question: left };
    left -= count;
  }
  return null;
}

export const currentPosition = (state: ConvQuizState) => positionAt(state, state.answers.length);

export const totalQuestions = (state: Pick<ConvQuizState, 'conversations'>) =>
  state.conversations.reduce((s, c) => s + c.questions.length, 0);

export function answer(state: ConvQuizState, option: number, rtMs: number): { state: ConvQuizState; answer?: Answer } {
  const pos = currentPosition(state);
  if (state.over || !pos) return { state };
  const conv = state.conversations[pos.conversation];
  const q = conv.questions[pos.question];
  if (!Number.isInteger(option) || option < 0 || option >= q.options.length) return { state };
  const a: Answer = {
    conversation: pos.conversation,
    question: pos.question,
    picked: option,
    correct: option === q.answer,
    level: conv.level,
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  const answers = [...state.answers, a];
  return { state: { ...state, answers, over: answers.length >= totalQuestions(state) }, answer: a };
}

export interface ConvQuizSummary {
  questions: number;
  correct: number;
  accuracy: number;
  /** Σ level points over right answers. */
  points: number;
  /** Conversations with every question right. */
  perfect: number;
  medianRtMs: number;
}

export function summarize(state: ConvQuizState): ConvQuizSummary {
  const { answers } = state;
  const correct = answers.filter((a) => a.correct);
  let perfect = 0;
  state.conversations.forEach((conv, ci) => {
    const of = answers.filter((a) => a.conversation === ci);
    if (of.length === conv.questions.length && of.every((a) => a.correct)) perfect++;
  });
  return {
    questions: answers.length,
    correct: correct.length,
    accuracy: answers.length ? Math.round((correct.length / answers.length) * 100) : 0,
    points: correct.reduce((s, a) => s + LEVEL_POINTS[a.level], 0),
    perfect,
    medianRtMs: Math.round(median(correct.map((a) => a.rtMs))),
  };
}
