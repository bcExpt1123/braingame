import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { audioNowMs, audioSupported, getAudio, playSweep, stopAll } from './audio';
import { Board, type Phase } from './Board';
import { ANSWER_LIMIT_MS, answer, createGame, dirs, gapMs, playMs, redeal, summarize, type Pattern, type PitchSweepsState, type TrialRecord } from './engine';
import { bandOf, type PitchSweepsSettings } from './settings';
import './pitchsweeps.css';

const READY_MS = 700;
const FEEDBACK_MS = 900;
const FEEDBACK_MISS_MS = 1500;
const KEYS: Record<string, Pattern> = { '1': 'up-up', '2': 'up-down', '3': 'down-up', '4': 'down-down' };

export function PitchSweepsGame({ settings, status, log, setStats, finish }: GameProps<PitchSweepsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [last, setLast] = useState<TrialRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<PitchSweepsState>(state);
  const phaseRef = useRef<Phase>('idle');
  const lastRef = useRef<TrialRecord | null>(null);
  const phaseAt = useRef(0);
  /** End of the second sweep on the audio clock, ms. */
  const playEnd = useRef(0);
  const logged = useRef(false);
  const band = bandOf(settings.band);

  const goTo = useCallback((p: Phase) => {
    phaseRef.current = p;
    phaseAt.current = performance.now();
    setPhase(p);
  }, []);

  /** Schedules both sweeps on the audio clock. */
  const play = useCallback(() => {
    const t = stateRef.current.trial;
    const start = audioNowMs() + 60;
    const [a, b] = dirs(t.pattern);
    const sweep = (d: 'up' | 'down', atMs: number) => playSweep(d === 'up' ? band.lowHz : band.highHz, d === 'up' ? band.highHz : band.lowHz, atMs / 1000, t.sweepMs);
    if (getAudio()) {
      sweep(a, start);
      sweep(b, start + t.sweepMs + gapMs(t.sweepMs));
    }
    playEnd.current = start + playMs(t.sweepMs);
    goTo('play');
  }, [band.lowHz, band.highHz, goTo]);

  // A pause stops the sound and replays the trial with a new pattern.
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { startMs: settings.startMs, band: settings.band, trials: settings.trials, sound: audioSupported() });
      }
      if (phaseRef.current === 'idle' || phaseRef.current === 'hold') goTo('ready');
    } else if (status === 'paused' && ['ready', 'play', 'answer'].includes(phaseRef.current)) {
      // Replay with a new pattern: the same one would be heard twice.
      stopAll();
      const next = redeal(stateRef.current);
      stateRef.current = next;
      setState(next);
      goTo('hold');
    }
  }, [status, log, goTo, settings.startMs, settings.band, settings.trials]);

  useEffect(() => () => stopAll(), []);

  const submit = useCallback(
    (given: Pattern | null) => {
      if (phaseRef.current !== 'answer') return;
      const r = answer(stateRef.current, given, Math.min(ANSWER_LIMIT_MS, performance.now() - phaseAt.current));
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      lastRef.current = r.record;
      log('answer', { n: r.state.records.length, sweepMs: r.record.sweepMs, pattern: r.record.pattern, given, correct: r.record.correct, rtMs: r.record.rtMs, points: r.record.points });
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

  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const p = phaseRef.current;
      const elapsed = performance.now() - phaseAt.current;
      if (p === 'ready' && elapsed >= READY_MS) play();
      else if (p === 'play' && audioNowMs() >= playEnd.current + 80) {
        setTimeLeft(1);
        goTo('answer');
      } else if (p === 'answer') {
        setTimeLeft(Math.max(0, 1 - elapsed / ANSWER_LIMIT_MS));
        if (elapsed >= ANSWER_LIMIT_MS) submit(null);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
        setLast(null);
        goTo('ready');
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, goTo, play, submit]);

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
      { key: 'sweep', label: 'Sweep', value: `${state.sweepMs} ms` },
      { key: 'best', label: 'Best', value: s.bestMs ? `${s.bestMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.trials]);

  const onTest = useCallback(() => {
    const a = getAudio();
    if (!a) return;
    const t = a.currentTime + 0.05;
    playSweep(band.lowHz, band.highHz, t, 250);
    playSweep(band.highHz, band.lowHz, t + 0.45, 250);
  }, [band.lowHz, band.highHz]);

  return <Board state={state} phase={phase} timeLeft={timeLeft} last={last} soundOk={audioSupported()} onAnswer={onAnswer} onTest={onTest} />;
}
