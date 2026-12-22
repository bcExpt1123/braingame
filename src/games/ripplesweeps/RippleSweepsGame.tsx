import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { drawBlank, drawRipple } from './draw';
import { ANSWER_LIMIT_MS, answer, createGame, dirs, gapMs, redeal, summarize, type Pattern, type RippleSweepsState, type TrialRecord } from './engine';
import type { RippleSweepsSettings } from './settings';
import './ripplesweeps.css';

const READY_MS = 700;
const FEEDBACK_MS = 900;
const FEEDBACK_MISS_MS = 1500;
const KEYS: Record<string, Pattern> = { '1': 'out-out', '2': 'out-in', '3': 'in-out', '4': 'in-in' };

export function RippleSweepsGame({ settings, status, log, setStats, finish }: GameProps<RippleSweepsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [last, setLast] = useState<TrialRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<RippleSweepsState>(state);
  const phaseRef = useRef<Phase>('idle');
  const lastRef = useRef<TrialRecord | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseAt = useRef(0);
  const logged = useRef(false);

  const goTo = useCallback((p: Phase, at = performance.now()) => {
    phaseRef.current = p;
    phaseAt.current = at;
    setPhase(p);
  }, []);

  // A pause replays the trial from the start with a new pattern (the same one would be seen twice).
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { startMs: settings.startMs, contrast: settings.contrast, trials: settings.trials });
      }
      if (phaseRef.current === 'idle' || phaseRef.current === 'hold') goTo('ready');
    } else if (status === 'paused' && ['ready', 'stim1', 'gap', 'stim2', 'answer'].includes(phaseRef.current)) {
      const next = redeal(stateRef.current);
      stateRef.current = next;
      setState(next);
      goTo('hold');
    }
  }, [status, log, goTo, settings.startMs, settings.contrast, settings.trials]);

  const submit = useCallback(
    (given: Pattern | null) => {
      if (phaseRef.current !== 'answer') return;
      const r = answer(stateRef.current, given, Math.min(ANSWER_LIMIT_MS, performance.now() - phaseAt.current));
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      lastRef.current = r.record;
      log('answer', { n: r.state.records.length, durationMs: r.record.durationMs, pattern: r.record.pattern, given, correct: r.record.correct, rtMs: r.record.rtMs, points: r.record.points });
      if (r.done) {
        goTo('done');
        const s = summarize(r.state);
        log('finished', { correct: s.correct, trials: r.state.records.length, finalMs: s.finalMs, bestMs: s.bestMs });
        finish({ result: 'won', stats: { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, accuracy: s.accuracy, points: s.points, bestMs: s.bestMs || '—', finalMs: s.finalMs, medianRtMs: s.correct ? s.medianRtMs : '—' } });
        return;
      }
      goTo('feedback');
    },
    [finish, goTo, log],
  );

  // Frame loop: advances the phases and draws the canvas.
  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const now = performance.now();
      const p = phaseRef.current;
      const elapsed = now - phaseAt.current;
      const t = stateRef.current.trial;
      const d = t.durationMs;
      const [a, b] = dirs(t.pattern);
      const c = canvasRef.current;
      if (p === 'ready' && elapsed >= READY_MS) goTo('stim1', phaseAt.current + READY_MS);
      else if (p === 'stim1' && elapsed >= d) goTo('gap', phaseAt.current + d);
      else if (p === 'gap' && elapsed >= gapMs(d)) goTo('stim2', phaseAt.current + gapMs(d));
      else if (p === 'stim2' && elapsed >= d) {
        setTimeLeft(1);
        goTo('answer', phaseAt.current + d);
      } else if (p === 'answer') {
        setTimeLeft(Math.max(0, 1 - elapsed / ANSWER_LIMIT_MS));
        if (elapsed >= ANSWER_LIMIT_MS) submit(null);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
        setLast(null);
        goTo('ready');
      }
      if (c) {
        const q = phaseRef.current;
        const e = performance.now() - phaseAt.current;
        if (q === 'stim1') drawRipple(c, stateRef.current.settings.contrast, a, e);
        else if (q === 'stim2') drawRipple(c, stateRef.current.settings.contrast, b, e);
        else drawBlank(c, stateRef.current.settings.contrast);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, goTo, submit]);

  // Keep the blank disc drawn while not running (paused or finished).
  useEffect(() => {
    if (status !== 'running' && canvasRef.current) drawBlank(canvasRef.current, settings.contrast);
  }, [status, phase, settings.contrast]);

  const onAnswer = useCallback((p: Pattern) => status === 'running' && submit(p), [status, submit]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const p = KEYS[e.key];
      if (!p) return;
      e.preventDefault();
      onAnswer(p);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, settings.trials)}/${settings.trials}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'duration', label: 'Duration', value: `${state.durationMs} ms` },
      { key: 'best', label: 'Best', value: s.bestMs ? `${s.bestMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.trials]);

  return <Board state={state} phase={phase} timeLeft={timeLeft} last={last} canvasRef={canvasRef} onAnswer={onAnswer} />;
}
