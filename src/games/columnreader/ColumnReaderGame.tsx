import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { breakLines, createGame, currentPassage, finishPassage, isOver, lineAt, pick, summarize, wpmFor, type ColumnState, type Line } from './engine';
import { paceOf, type ColumnReaderSettings } from './settings';
import './columnreader.css';

/** Time the first dot shows on its own before the first line, so the eyes can settle on it. */
export const LEAD_MS = 1000;

export function ColumnReaderGame({ settings, status, log, setStats, finish }: GameProps<ColumnReaderSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('ready');
  const [lines, setLines] = useState<Line[]>([]);
  /** The current line; -1 during the lead-in. */
  const [index, setIndex] = useState(-1);
  const [last, setLast] = useState<{ picked: number; correct: boolean } | null>(null);
  const [change, setChange] = useState<{ from: number; to: number; right: number; of: number } | null>(null);
  const stateRef = useRef<ColumnState>(state);
  const phaseRef = useRef<Phase>('ready');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const linesRef = useRef<Line[]>([]);
  const readStart = useRef(0);
  const qStart = useRef(0);
  const lineMs = paceOf(settings.pace).lineMs;

  const goTo = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    const s = summarize(state.results);
    const p = currentPassage(state);
    const n = Math.min(state.results.length + 1, state.passages.length);
    setStats([
      { key: 'passage', label: 'Passage', value: `${n}/${state.passages.length}` },
      { key: 'width', label: 'Width', value: isOver(state) ? `${s.width} avg` : `${state.width} words` },
      { key: 'right', label: 'Right', value: s.right + state.picks.filter((pk, i) => p?.questions[i]?.answer === pk).length },
    ]);
  }, [state, setStats]);

  const startReading = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'ready') return;
    const s = stateRef.current;
    const p = currentPassage(s);
    if (!p) return;
    const laid = breakLines(p.text, s.width);
    linesRef.current = laid;
    setLines(laid);
    setIndex(-1);
    setChange(null);
    readStart.current = now() + LEAD_MS;
    log('passage_started', {
      n: s.results.length + 1,
      of: s.passages.length,
      title: p.title,
      words: laid.reduce((t, l) => t + l.words.length, 0),
      lines: laid.length,
      width: s.width,
      lineMs,
      wpm: wpmFor(s.width, lineMs),
    });
    goTo('read');
  }, [goTo, lineMs, log, now]);

  // Lines appear one at a time at the set pace, following the pausable clock.
  useEffect(() => {
    if (phase !== 'read' || status !== 'running') return;
    let raf = 0;
    let shown = Number.NaN;
    const tick = () => {
      const n = linesRef.current.length;
      const i = lineAt(n, lineMs, now() - readStart.current);
      if (i >= n) {
        log('passage_read', { n: stateRef.current.results.length + 1, ms: n * lineMs });
        qStart.current = now();
        goTo('question');
        return;
      }
      if (i !== shown) {
        shown = i;
        setIndex(i);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, status, now, log, goTo, lineMs]);

  const onAnswer = useCallback(
    (option: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'question') return;
      const prev = stateRef.current;
      const p = currentPassage(prev);
      if (!p) return;
      const qi = prev.picks.length;
      const r = pick(prev, option);
      if (r.correct === undefined) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast({ picked: option, correct: r.correct });
      const q = p.questions[qi];
      log('answer', {
        n: prev.results.length + 1,
        q: qi + 1,
        question: q.q,
        picked: q.options[option],
        right: q.options[q.answer],
        correct: r.correct,
        rtMs: Math.round(now() - qStart.current),
      });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const onNext = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'feedback') return;
    const s = stateRef.current;
    const p = currentPassage(s);
    setLast(null);
    if (p && s.picks.length < p.questions.length) {
      qStart.current = now();
      goTo('question');
      return;
    }
    const r = finishPassage(s, settings.adaptive);
    if (!r.result) return;
    stateRef.current = r.state;
    setState(r.state);
    const over = isOver(r.state);
    if (settings.adaptive && r.state.width !== s.width && !over) log('width_change', { from: s.width, to: r.state.width, right: r.result.right, of: r.result.questions });
    if (over) {
      const sum = summarize(r.state.results);
      goTo('done');
      log('game_over', { width: sum.width, right: sum.right, questions: sum.questions, topGoodWidth: sum.topGoodWidth });
      finish({
        result: 'won',
        stats: { width: sum.width, right: sum.right, questions: sum.questions, accuracy: Math.round(sum.share * 100), topGoodWidth: sum.topGoodWidth, pace: settings.pace },
      });
      return;
    }
    setChange({ from: s.width, to: r.state.width, right: r.result.right, of: r.result.questions });
    goTo('ready');
  }, [finish, goTo, log, now, settings.adaptive, settings.pace]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, select, textarea')) return;
      const p = phaseRef.current;
      if (/^[1-4]$/.test(e.key) && p === 'question') {
        e.preventDefault();
        onAnswer(Number(e.key) - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (target?.closest('.cr-board button')) return;
        if (p === 'ready') {
          e.preventDefault();
          startReading();
        } else if (p === 'feedback') {
          e.preventDefault();
          onNext();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer, startReading, onNext]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={won ? 'done' : phase}
      lines={lines}
      index={index}
      lineMs={lineMs}
      last={last}
      change={change}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={won}
      onStart={startReading}
      onAnswer={onAnswer}
      onNext={onNext}
    />
  );
}
