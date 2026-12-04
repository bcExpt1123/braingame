import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { median } from '../../core/trials/stats';
import { Board, type LastResult } from './Board';
import { answer, createGame, currentPuzzle, ruleText, summarize, tileText, type ShapeSeqState } from './engine';
import { speedBonus } from './score';
import type { ShapeSeqSettings } from './settings';
import './shapeseq.css';

/** The answer and its rules stay up this long before the next puzzle; longer after a miss. */
const FEEDBACK_OK_MS = 1100;
const FEEDBACK_MISS_MS = 2600;

export function ShapeSeqGame({ settings, status, log, setStats, finish }: GameProps<ShapeSeqSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [last, setLast] = useState<LastResult | null>(null);
  /** Share of the time limit left for the current puzzle, 1 → 0. */
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<ShapeSeqState>(state);
  const lastRef = useRef<LastResult | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current puzzle appeared (pausable clock); null before Start. */
  const shownAt = useRef<number | null>(null);
  /** When the feedback started, while it is up. */
  const feedbackAt = useRef<number | null>(null);
  const speedPoints = useRef(0);
  const over = useRef(false);
  const limitMs = settings.timeLimit * 1000;

  // Before Start the board is a preview: deal new puzzles when the settings change.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const s = createGame(settings);
    stateRef.current = s;
    setState(s);
  }, [idle, settings.rules, settings.puzzles]);

  const logShown = useCallback(
    (s: ShapeSeqState) => {
      const p = currentPuzzle(s);
      // Shown tiles only: the answer and the rules would give it away in the on-screen log.
      if (p) log('puzzle_shown', { n: s.answers.length + 1, terms: p.terms.map(tileText).join(', ') });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && shownAt.current == null) {
      shownAt.current = now();
      logShown(stateRef.current);
    }
  }, [status, now, logShown]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'puzzle', label: 'Puzzle', value: `${Math.min(s.answered + (last ? 0 : 1), state.puzzles.length)}/${state.puzzles.length}` },
      { key: 'correct', label: 'Correct', value: s.correct },
      { key: 'misses', label: 'Misses', value: s.wrong + s.timeouts },
      { key: 'median', label: 'Median', value: s.correct ? `${(median(s.correctRts) / 1000).toFixed(1)} s` : '—' },
    ]);
  }, [state, last, setStats]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        timeouts: s.timeouts,
        accuracy: s.answered ? Math.round((100 * s.correct) / s.answered) : 0,
        medianRtMs: s.correct ? Math.round(median(s.correctRts)) : '—',
        speedPoints: speedPoints.current,
      },
    });
  }, [finish]);

  const respond = useCallback(
    (choice: number | null) => {
      if (statusRef.current !== 'running' || shownAt.current == null || feedbackAt.current != null || over.current) return;
      const t = now();
      const r = answer(stateRef.current, choice, t - shownAt.current);
      if (r.outcome === 'ignored' || !r.puzzle || !r.answer) return;
      stateRef.current = r.state;
      setState(r.state);
      if (r.answer.correct) speedPoints.current += speedBonus(stateRef.current.ruleCount, r.answer.rtMs);
      const res: LastResult = { puzzle: r.puzzle, choice, correct: r.answer.correct, key: performance.now() };
      lastRef.current = res;
      setLast(res);
      feedbackAt.current = t;
      log('answer', {
        n: r.state.answers.length,
        expected: tileText(r.puzzle.answer),
        given: choice === null ? null : tileText(r.puzzle.options[choice]),
        correct: r.answer.correct,
        timedOut: choice === null,
        rtMs: r.answer.rtMs,
        rules: ruleText(r.puzzle),
      });
    },
    [log, now],
  );

  // Clock: time limit while a puzzle is up, then the feedback → next puzzle (or the end).
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      if (over.current || shownAt.current == null) return;
      const t = now();
      if (feedbackAt.current != null) {
        const wait = lastRef.current?.correct ? FEEDBACK_OK_MS : FEEDBACK_MISS_MS;
        if (t - feedbackAt.current < wait) return;
        feedbackAt.current = null;
        if (!currentPuzzle(stateRef.current)) return end();
        lastRef.current = null;
        setLast(null);
        setTimeLeft(1);
        shownAt.current = t;
        logShown(stateRef.current);
        return;
      }
      if (!limitMs) return;
      const left = 1 - (t - shownAt.current) / limitMs;
      setTimeLeft(Math.max(0, left));
      if (left <= 0) respond(null);
    }, 50);
    return () => window.clearInterval(id);
  }, [status, now, limitMs, end, logShown, respond]);

  // Keys 1–4 pick an option.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      if (!/^[1-4]$/.test(e.key)) return;
      e.preventDefault();
      respond(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, respond]);

  return (
    <Board
      state={state}
      last={last}
      started={status !== 'idle'}
      won={status === 'finished'}
      timeLeft={limitMs ? timeLeft : null}
      onPick={respond}
    />
  );
}
