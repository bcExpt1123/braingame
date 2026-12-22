import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import {
  allItems,
  answer,
  cueOf,
  isDone,
  itemKey,
  makePairs,
  MAX_TRIES,
  matchTyped,
  needsReview,
  nextRound,
  optionsFor,
  startProgress,
  summarize,
  targetOf,
  type Item,
  type Match,
  type Pair,
  type Progress,
} from './engine';
import type { WordPairsSettings } from './settings';
import './wordpairs.css';

const REVIEW_MS = 2000;
const FEEDBACK_OK_MS = 900;
const FEEDBACK_BAD_MS = 2000;

export interface Feedback {
  item: Item;
  given: string;
  match: Match;
  /** True when this was the last try and the pair is now given up. */
  gaveUp: boolean;
}

export function WordPairsGame({ settings, status, log, setStats, finish }: GameProps<WordPairsSettings>) {
  const [pairs] = useState<Pair[]>(() => makePairs(settings.pairs));
  const [items] = useState<Item[]>(() => allItems(settings.pairs, settings.direction));
  const [progress, setProgress] = useState<Progress>(() => startProgress(items));
  const [phase, setPhaseRaw] = useState<Phase>('study');
  /** Index into the pairs being shown (study) or the missed pairs being reviewed. */
  const [showIdx, setShowIdx] = useState(0);
  const [review, setReview] = useState<number[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const now = usePausableClock(status);
  const r = useRef({ phase: 'study' as Phase, progress, showIdx: 0, review: [] as number[], deadline: 0, onDeadline: null as null | (() => void), started: false });

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };
  const setDeadline = useCallback(
    (ms: number, fn: (() => void) | null) => {
      r.current.deadline = now() + ms;
      r.current.onDeadline = fn;
    },
    [now],
  );

  useEffect(() => {
    const s = summarize(progress, items);
    setStats([
      { key: 'round', label: 'Round', value: progress.round },
      { key: 'left', label: 'To go', value: items.length - s.firstTry - s.later - s.never },
      { key: 'first', label: 'First try', value: s.firstTry },
    ]);
  }, [progress, items, setStats]);

  const ask = useCallback(
    (p: Progress) => {
      const it = p.queue[0];
      if (!it) return;
      setOptions(settings.answer === 'pick' ? optionsFor(pairs, it) : []);
      setFeedback(null);
      setDeadline(0, null);
      log('question', { round: p.round, cue: cueOf(pairs, it), back: it.back });
      setPhase('test');
    },
    [log, pairs, setDeadline, settings.answer],
  );

  const showStudy = useCallback(
    (i: number) => {
      r.current.showIdx = i;
      setShowIdx(i);
      log('study', { n: i + 1, of: pairs.length, a: pairs[i].a, b: pairs[i].b });
      setDeadline(settings.studyS * 1000, () => {
        if (i + 1 < pairs.length) showStudy(i + 1);
        else ask(r.current.progress);
      });
    },
    [ask, log, pairs, setDeadline, settings.studyS],
  );

  const showReview = useCallback(
    (i: number) => {
      const list = r.current.review;
      r.current.showIdx = i;
      setShowIdx(i);
      setDeadline(REVIEW_MS, () => {
        if (i + 1 < list.length) showReview(i + 1);
        else ask(r.current.progress);
      });
    },
    [ask, setDeadline],
  );

  const afterFeedback = useCallback(() => {
    let p = r.current.progress;
    if (isDone(p)) {
      const s = summarize(p, items);
      setPhase('done');
      log('game_over', { firstTry: s.firstTry, later: s.later, never: s.never, questions: s.questions, rounds: s.rounds });
      finish({
        result: 'won',
        stats: { firstTry: s.firstTry, later: s.later, never: s.never, questions: s.questions, rounds: s.rounds, laterPoints: s.points - s.firstTry * 20 },
      });
      return;
    }
    if (needsReview(p)) {
      const list = [...new Set(p.missed.map((it) => it.pair))];
      p = nextRound(p);
      r.current.progress = p;
      setProgress(p);
      r.current.review = list;
      setReview(list);
      log('review', { round: p.round, pairs: list.length });
      setPhase('review');
      showReview(0);
      return;
    }
    ask(p);
  }, [ask, finish, items, log, showReview]);

  const submit = useCallback(
    (given: string) => {
      if (status !== 'running' || r.current.phase !== 'test') return;
      const p = r.current.progress;
      const it = p.queue[0];
      if (!it) return;
      const target = targetOf(pairs, it);
      const match: Match = settings.answer === 'pick' ? (given === target ? 'exact' : 'wrong') : matchTyped(given, target);
      const correct = match !== 'wrong';
      const tries = (p.tries[itemKey(it)] ?? 0) + 1;
      const np = answer(p, correct);
      r.current.progress = np;
      setProgress(np);
      const gaveUp = !correct && tries >= MAX_TRIES;
      setFeedback({ item: it, given: given.trim(), match, gaveUp });
      log('answer', { round: p.round, cue: cueOf(pairs, it), target, given: given.trim(), match, correct, try: tries, gaveUp });
      setPhase('feedback');
      setDeadline(correct ? FEEDBACK_OK_MS : FEEDBACK_BAD_MS, afterFeedback);
    },
    [afterFeedback, log, pairs, setDeadline, settings.answer, status],
  );

  // Start studying when the game starts.
  useEffect(() => {
    if (status === 'running' && !r.current.started) {
      r.current.started = true;
      showStudy(0);
    }
  }, [status, showStudy]);

  // One ticker drives every timed step, on the pausable clock.
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const fn = r.current.onDeadline;
      if (fn && now() >= r.current.deadline) {
        r.current.onDeadline = null;
        fn();
      }
    }, 30);
    return () => window.clearInterval(id);
  }, [status, now]);

  /** Enter while studying or reviewing: move on now. */
  const skip = useCallback(() => {
    if (status !== 'running') return;
    const ph = r.current.phase;
    if ((ph === 'study' || ph === 'review' || ph === 'feedback') && r.current.onDeadline) {
      const fn = r.current.onDeadline;
      r.current.onDeadline = null;
      fn();
    }
  }, [status]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key === 'Enter') {
        if (e.target instanceof Element && e.target.closest('.wp-board button')) return;
        e.preventDefault();
        skip();
        return;
      }
      if (r.current.phase === 'test' && settings.answer === 'pick') {
        const k = Number(e.key);
        if (Number.isInteger(k) && k >= 1 && k <= options.length) {
          e.preventDefault();
          submit(options[k - 1]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, skip, submit, options, settings.answer]);

  const it = progress.queue[0];
  return (
    <Board
      phase={phase}
      pairs={pairs}
      items={items}
      progress={progress}
      showPair={phase === 'study' ? showIdx : phase === 'review' ? review[showIdx] : -1}
      showN={showIdx + 1}
      showOf={phase === 'review' ? review.length : pairs.length}
      cue={phase === 'test' && it ? cueOf(pairs, it) : ''}
      back={!!it?.back}
      answer={settings.answer}
      options={options}
      feedback={feedback}
      paused={status === 'paused'}
      started={status !== 'idle'}
      onPick={submit}
      onSkip={skip}
    />
  );
}
