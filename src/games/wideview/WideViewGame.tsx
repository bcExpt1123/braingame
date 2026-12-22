import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { answerTrial, createTrial, nextFlash, SYMBOLS, summarize, type Answer, type SymbolId, type Trial } from './engine';
import { trialPoints } from './score';
import type { WideViewSettings } from './settings';
import './wideview.css';

const FIX_MS = 700;
const MASK_MS = 250;
const FEEDBACK_MS = 900;

/** Short random strokes over the whole field, drawn right after the flash so it can't linger as an afterimage. */
function makeMask(): string {
  let d = '';
  for (let i = 0; i < 260; i++) {
    const r = Math.sqrt(Math.random()) * 48;
    const a = Math.random() * Math.PI * 2;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    const b = Math.random() * Math.PI;
    const l = 2 + Math.random() * 4;
    d += `M${(x - l * Math.cos(b)).toFixed(1)} ${(y - l * Math.sin(b)).toFixed(1)}L${(x + l * Math.cos(b)).toFixed(1)} ${(y + l * Math.sin(b)).toFixed(1)}`;
  }
  return d;
}

export function WideViewGame({ settings, status, log, setStats, finish }: GameProps<WideViewSettings>) {
  const [trial, setTrial] = useState<Trial>(() => createTrial(settings.flashMs, null));
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [n, setN] = useState(1);
  const [mask, setMask] = useState(makeMask);
  const [saidSymbol, setSaidSymbol] = useState<SymbolId | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const r = useRef({ phase: 'idle' as Phase, trial, n: 1, answers: [] as Answer[], points: 0, redo: false, saidSymbol: null as SymbolId | null });
  const timer = useRef(0);

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };

  const runTrial = useCallback(() => {
    window.clearTimeout(timer.current);
    setMask(makeMask());
    setSaidSymbol(null);
    r.current.saidSymbol = null;
    setPhase('fix');
    timer.current = window.setTimeout(() => setPhase('flash'), FIX_MS);
  }, []);

  // The flash is timed by animation frames from the first frame it is on screen.
  useEffect(() => {
    if (phase !== 'flash' || status !== 'running') return;
    let start = 0;
    let frame = requestAnimationFrame(function loop(t) {
      if (!start) start = t;
      if (t - start >= r.current.trial.flashMs - 4) {
        setPhase('mask');
        timer.current = window.setTimeout(() => setPhase('symbol'), MASK_MS);
        return;
      }
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, status]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      log('trial_started', { n: 1, flashMs: cur.trial.flashMs });
      runTrial();
    } else if (status === 'paused' && (cur.phase === 'fix' || cur.phase === 'flash' || cur.phase === 'mask' || cur.phase === 'feedback')) {
      window.clearTimeout(timer.current);
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') next();
      else {
        // A new symbol and spot at the same flash time: the same trial again would be a second look.
        cur.trial = createTrial(cur.trial.flashMs, cur.trial);
        setTrial(cur.trial);
        runTrial();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const next = useCallback(() => {
    const cur = r.current;
    const last = cur.answers[cur.answers.length - 1];
    if (cur.n >= settings.trials) {
      const s = summarize(cur.answers, last.flashMs);
      setPhase('done');
      log('game_over', { correct: s.correct, trials: s.trials, finalMs: s.finalMs, thresholdMs: s.thresholdMs });
      finish({
        result: 'won',
        stats: { points: cur.points, correct: s.correct, symbolRight: s.symbolRight, spotRight: s.spotRight, accuracy: `${s.accuracy}%`, finalMs: s.finalMs, bestMs: s.bestMs || '—', thresholdMs: s.thresholdMs },
      });
      return;
    }
    cur.n += 1;
    cur.trial = createTrial(nextFlash(settings, last.flashMs, last.correct), cur.trial);
    setN(cur.n);
    setTrial(cur.trial);
    log('trial_started', { n: cur.n, flashMs: cur.trial.flashMs });
    runTrial();
  }, [settings, log, finish, runTrial]);

  const onSymbol = useCallback(
    (s: SymbolId) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'symbol') return;
      cur.saidSymbol = s;
      setSaidSymbol(s);
      setPhase('spot');
    },
    [status],
  );

  const onSpot = useCallback(
    (spot: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'spot') return;
      const a = answerTrial(cur.trial, cur.n, cur.saidSymbol, spot);
      if (a.correct) cur.points += trialPoints(a.flashMs);
      cur.answers = [...cur.answers, a];
      setAnswers(cur.answers);
      log('answer', { n: a.n, flashMs: a.flashMs, symbol: a.symbol, saidSymbol: a.saidSymbol, spot: a.spot + 1, saidSpot: spot + 1, correct: a.correct });
      setPhase('feedback');
      timer.current = window.setTimeout(next, FEEDBACK_MS);
    },
    [status, log, next],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const k = Number(e.key);
      if (!Number.isInteger(k) || k < 1) return;
      if (r.current.phase === 'symbol' && k <= SYMBOLS.length) {
        e.preventDefault();
        onSymbol(SYMBOLS[k - 1]);
      } else if (r.current.phase === 'spot' && k <= 8) {
        e.preventDefault();
        onSpot(k - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onSymbol, onSpot]);

  useEffect(() => {
    const right = answers.filter((a) => a.correct).length;
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(n, settings.trials)} / ${settings.trials}` },
      { key: 'flash', label: 'Flash', value: `${trial.flashMs} ms` },
      { key: 'correct', label: 'Both right', value: right },
    ]);
  }, [answers, n, trial.flashMs, setStats, settings.trials]);

  const done = phase === 'done';
  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      trial={trial}
      n={n}
      trials={settings.trials}
      distractors={settings.distractors}
      mask={mask}
      saidSymbol={saidSymbol}
      last={answers[answers.length - 1] ?? null}
      answers={answers}
      summary={done ? summarize(answers, trial.flashMs) : null}
      onSymbol={onSymbol}
      onSpot={onSpot}
    />
  );
}
