import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { answerTrial, createTrial, startStair, stepStair, summarize, VEHICLES, type Answer, type Stair, type Trial, type VehicleId } from './engine';
import { trialPoints } from './score';
import type { CenterEdgeSettings } from './settings';
import './centeredge.css';

const FIX_MS = 700;
const MASK_MS = 250;
const FEEDBACK_MS = 1000;

/** Short random strokes over the whole field, right after the flash, so it can't linger as an afterimage. */
function makeMask(): string {
  let d = '';
  for (let i = 0; i < 320; i++) {
    const x = (Math.random() - 0.5) * 114;
    const y = (Math.random() - 0.5) * 84;
    const b = Math.random() * Math.PI;
    const l = 2 + Math.random() * 4;
    d += `M${(x - l * Math.cos(b)).toFixed(1)} ${(y - l * Math.sin(b)).toFixed(1)}L${(x + l * Math.cos(b)).toFixed(1)} ${(y + l * Math.sin(b)).toFixed(1)}`;
  }
  return d;
}

export function CenterEdgeGame({ settings, status, log, setStats, finish }: GameProps<CenterEdgeSettings>) {
  const [stair, setStair] = useState<Stair>(() => startStair(settings.startMs));
  const [trial, setTrial] = useState<Trial>(() => createTrial(stair.level, settings.distractors, null));
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [n, setN] = useState(1);
  const [mask, setMask] = useState(makeMask);
  const [saidVehicle, setSaidVehicle] = useState<VehicleId | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const r = useRef({ phase: 'idle' as Phase, trial, stair, n: 1, answers: [] as Answer[], points: 0, redo: false, saidVehicle: null as VehicleId | null });
  const timer = useRef(0);

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };

  const runTrial = useCallback(() => {
    window.clearTimeout(timer.current);
    setMask(makeMask());
    setSaidVehicle(null);
    r.current.saidVehicle = null;
    setPhase('fix');
    timer.current = window.setTimeout(() => setPhase('flash'), FIX_MS);
  }, []);

  const logTrial = useCallback((t: Trial, num: number) => log('trial_started', { n: num, flashMs: t.flashMs, distractors: t.distractors.length }), [log]);

  // The flash is timed by animation frames from the first frame it is on screen.
  useEffect(() => {
    if (phase !== 'flash' || status !== 'running') return;
    let start = 0;
    let frame = requestAnimationFrame(function loop(t) {
      if (!start) start = t;
      if (t - start >= r.current.trial.flashMs - 4) {
        setPhase('mask');
        timer.current = window.setTimeout(() => setPhase('vehicle'), MASK_MS);
        return;
      }
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, status]);

  const next = useCallback(() => {
    const cur = r.current;
    if (cur.n >= settings.trials) {
      const s = summarize(cur.answers, cur.stair);
      setPhase('done');
      log('game_over', { correct: s.correct, trials: s.trials, finalMs: s.finalMs, thresholdMs: s.thresholdMs });
      finish({
        result: 'won',
        stats: {
          points: cur.points,
          correct: s.correct,
          vehicleRight: s.vehicleRight,
          spotRight: s.spotRight,
          accuracy: `${s.accuracy}%`,
          finalMs: s.finalMs,
          thresholdMs: s.thresholdMs,
          bestMs: s.bestMs || '—',
        },
      });
      return;
    }
    cur.n += 1;
    cur.trial = createTrial(cur.stair.level, settings.distractors, cur.trial);
    setN(cur.n);
    setTrial(cur.trial);
    logTrial(cur.trial, cur.n);
    runTrial();
  }, [settings, log, finish, runTrial, logTrial]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      logTrial(cur.trial, 1);
      runTrial();
    } else if (status === 'paused' && (cur.phase === 'fix' || cur.phase === 'flash' || cur.phase === 'mask' || cur.phase === 'feedback')) {
      window.clearTimeout(timer.current);
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') next();
      else {
        // A fresh vehicle and spot at the same level: the same trial again would be a second look.
        cur.trial = createTrial(cur.stair.level, settings.distractors, cur.trial);
        setTrial(cur.trial);
        runTrial();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onVehicle = useCallback(
    (v: VehicleId) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'vehicle') return;
      cur.saidVehicle = v;
      setSaidVehicle(v);
      setPhase('spot');
    },
    [status],
  );

  const onSpot = useCallback(
    (spot: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'spot') return;
      const a = answerTrial(cur.trial, cur.n, cur.saidVehicle, spot);
      if (a.correct) cur.points += trialPoints(a.flashMs);
      cur.answers = [...cur.answers, a];
      cur.stair = stepStair(cur.stair, a.correct);
      setAnswers(cur.answers);
      setStair(cur.stair);
      log('answer', {
        n: a.n,
        flashMs: a.flashMs,
        vehicle: VEHICLES[a.vehicle],
        saidVehicle: a.saidVehicle == null ? null : VEHICLES[a.saidVehicle],
        spot: a.spot + 1,
        saidSpot: spot + 1,
        correct: a.correct,
      });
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
      const ph = r.current.phase;
      if (ph === 'vehicle') {
        const v = e.key === '1' || e.key === 'ArrowLeft' ? 0 : e.key === '2' || e.key === 'ArrowRight' ? 1 : null;
        if (v == null) return;
        e.preventDefault();
        onVehicle(v);
      } else if (ph === 'spot') {
        const k = Number(e.key);
        if (!Number.isInteger(k) || k < 1 || k > 8) return;
        e.preventDefault();
        onSpot(k - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onVehicle, onSpot]);

  useEffect(() => {
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(n, settings.trials)} / ${settings.trials}` },
      { key: 'flash', label: 'Flash', value: `${trial.flashMs} ms` },
      { key: 'correct', label: 'Both right', value: answers.filter((a) => a.correct).length },
    ]);
  }, [answers, n, trial.flashMs, setStats, settings.trials]);

  const done = phase === 'done';
  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      trial={trial}
      n={n}
      trials={settings.trials}
      mask={mask}
      saidVehicle={saidVehicle}
      last={answers[answers.length - 1] ?? null}
      answers={answers}
      summary={done ? summarize(answers, stair) : null}
      onVehicle={onVehicle}
      onSpot={onSpot}
    />
  );
}
