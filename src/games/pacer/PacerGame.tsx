import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import {
  buildTimeline,
  createGame,
  currentPassage,
  cursorAt,
  finishPassage,
  isOver,
  layoutLines,
  pick,
  summarize,
  wordsPerMinute,
  type Cursor,
  type Line,
  type PacerState,
  type Timeline,
} from './engine';
import type { PacerSettings } from './settings';
import './pacer.css';

/** Time before the pacer starts moving, with the first word already marked. */
export const LEAD_MS = 800;

/** How many characters of the page's font fit on one line of `el`. */
function charsPerLine(el: HTMLElement | null, sample: string): number {
  if (!el) return 48;
  const css = getComputedStyle(el);
  // Leave room for the card's padding, the text's own padding and a scrollbar.
  const width = el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 28;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx || width <= 0) return 48;
  ctx.font = css.font;
  const avg = ctx.measureText(sample).width / Math.max(1, sample.length);
  if (!avg) return 48;
  return Math.max(20, Math.min(72, Math.floor(width / avg)));
}

export function PacerGame({ settings, status, log, setStats, finish }: GameProps<PacerSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('ready');
  const [lines, setLines] = useState<Line[]>([]);
  const [cursor, setCursor] = useState<Cursor>({ line: 0, word: 0, done: false });
  const [last, setLast] = useState<{ picked: number; correct: boolean } | null>(null);
  /** Shown on the next passage's ready card: how the speed changed. */
  const [change, setChange] = useState<{ from: number; to: number; right: number; of: number } | null>(null);
  const stateRef = useRef<PacerState>(state);
  const phaseRef = useRef<Phase>('ready');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const pageRef = useRef<HTMLDivElement>(null);
  const timeline = useRef<Timeline | null>(null);
  const readStart = useRef(0);
  const readMs = useRef(0);
  const readWpm = useRef(0);
  const qStart = useRef(0);
  const guided = settings.guide !== 'free';

  const goTo = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    const s = summarize(state.results);
    const n = Math.min(state.results.length + 1, state.passages.length);
    setStats([
      { key: 'passage', label: 'Passage', value: `${n}/${state.passages.length}` },
      { key: 'speed', label: 'Speed', value: guided ? `${state.wpm} wpm` : s.passages ? `${s.wpm} wpm` : '—' },
      { key: 'right', label: 'Right', value: s.right + state.picks.filter((p, i) => currentPassage(state)?.questions[i]?.answer === p).length },
    ]);
  }, [state, guided, setStats]);

  const toQuestions = useCallback(() => {
    const p = currentPassage(stateRef.current);
    if (!p) return;
    log('passage_read', { n: stateRef.current.results.length + 1, ms: Math.round(readMs.current), wpm: readWpm.current, guide: settings.guide });
    qStart.current = now();
    goTo('question');
  }, [goTo, log, now, settings.guide]);

  const startReading = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'ready') return;
    const s = stateRef.current;
    const p = currentPassage(s);
    if (!p) return;
    const laid = layoutLines(p.text, charsPerLine(pageRef.current, p.text.slice(0, 400)));
    const tl = buildTimeline(laid, s.wpm);
    timeline.current = tl;
    setLines(laid);
    setCursor({ line: 0, word: 0, done: false });
    setChange(null);
    readStart.current = now() + (guided ? LEAD_MS : 0);
    log('passage_started', {
      n: s.results.length + 1,
      of: s.passages.length,
      title: p.title,
      words: tl.words,
      lines: laid.length,
      wpm: guided ? s.wpm : null,
      guide: settings.guide,
    });
    goTo('read');
  }, [goTo, guided, log, now, settings.guide]);

  // The pacer: follow the pausable clock frame by frame.
  useEffect(() => {
    if (phase !== 'read' || !guided || status !== 'running') return;
    let raf = 0;
    let shown = '';
    const tick = () => {
      const tl = timeline.current;
      if (!tl) return;
      const c = cursorAt(tl, now() - readStart.current);
      const key = `${c.line}:${c.word}:${c.done}`;
      if (key !== shown) {
        shown = key;
        setCursor(c);
      }
      if (c.done) {
        readMs.current = tl.totalMs;
        readWpm.current = stateRef.current.wpm;
        toQuestions();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, guided, status, now, toQuestions]);

  const doneReading = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'read' || guided) return;
    const ms = now() - readStart.current;
    readMs.current = ms;
    readWpm.current = wordsPerMinute(timeline.current?.words ?? 0, ms);
    toQuestions();
  }, [guided, now, toQuestions]);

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
    const r = finishPassage(s, readWpm.current, readMs.current, settings.adaptive && guided);
    if (!r.result) return;
    stateRef.current = r.state;
    setState(r.state);
    if (guided && settings.adaptive && r.state.wpm !== s.wpm) log('speed_change', { from: s.wpm, to: r.state.wpm, right: r.result.right, of: r.result.questions });
    if (isOver(r.state)) {
      const sum = summarize(r.state.results);
      goTo('done');
      log('game_over', { wpm: sum.wpm, right: sum.right, questions: sum.questions });
      finish({
        result: 'won',
        stats: { wpm: sum.wpm, right: sum.right, questions: sum.questions, accuracy: Math.round(sum.share * 100), topWpm: sum.topWpm, guide: settings.guide },
      });
      return;
    }
    setChange(guided ? { from: s.wpm, to: r.state.wpm, right: r.result.right, of: r.result.questions } : null);
    goTo('ready');
  }, [finish, goTo, guided, log, now, settings.adaptive, settings.guide]);

  // Enter / Space go on; 1–4 answer.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const p = phaseRef.current;
      if (/^[1-4]$/.test(e.key) && p === 'question') {
        e.preventDefault();
        onAnswer(Number(e.key) - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (target?.closest('.rp-board button')) return;
        if (p === 'ready') {
          e.preventDefault();
          startReading();
        } else if (p === 'read' && !guided) {
          e.preventDefault();
          doneReading();
        } else if (p === 'feedback') {
          e.preventDefault();
          onNext();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer, startReading, doneReading, onNext, guided]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={won ? 'done' : phase}
      guide={settings.guide}
      lines={lines}
      cursor={cursor}
      last={last}
      change={change}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={won}
      pageRef={pageRef}
      onStart={startReading}
      onDone={doneReading}
      onAnswer={onAnswer}
      onNext={onNext}
    />
  );
}
