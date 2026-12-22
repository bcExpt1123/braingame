import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { audioNowMs, audioSupported, getAudio, playTone, stopAll } from './audio';
import { Board, type Phase } from './Board';
import { createGame, finishTrial, redeal, SLOT_MS, sequenceStartMs, slotAt, summarize, TARGET_MS, TONE_MS, trialLengthMs, type ToneHuntState, type Trial, type TrialResult } from './engine';
import type { ToneHuntSettings } from './settings';
import './tonehunt.css';

const FEEDBACK_MS = 1800;

export function ToneHuntGame({ settings, status, log, setStats, finish }: GameProps<ToneHuntSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [cursor, setCursor] = useState<'target' | number | null>(null);
  const [taps, setTaps] = useState<boolean[]>([]);
  const [flash, setFlash] = useState<{ kind: 'hit' | 'false'; key: number } | null>(null);
  const [result, setResult] = useState<TrialResult | null>(null);
  const [shown, setShown] = useState<Trial | null>(null);
  const stateRef = useRef<ToneHuntState>(state);
  const phaseRef = useRef<Phase>('idle');
  const tapsRef = useRef<boolean[]>([]);
  /** Start of the current trial on the audio clock, ms. */
  const t0 = useRef(0);
  const feedbackAt = useRef(0);
  const logged = useRef(false);

  const goTo = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  /** Schedules the whole trial on the audio clock: target, pause, then the sequence. */
  const startTrial = useCallback(() => {
    const a = getAudio();
    const trial = stateRef.current.trial;
    const start = audioNowMs() + 120;
    t0.current = start;
    if (a) {
      const s = start / 1000;
      playTone(trial.target, s, TARGET_MS - 100, 0.2);
      trial.tones.forEach((f, i) => playTone(f, s + (sequenceStartMs + i * SLOT_MS) / 1000, TONE_MS));
    }
    tapsRef.current = [];
    setTaps([]);
    setResult(null);
    setShown(null);
    goTo('trial');
  }, [goTo]);

  // A pause stops the sound and replays the trial from the target tone, with a new sequence
  // (the same one would be heard twice).
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { length: settings.length, gap: settings.gap, trials: settings.trials, sound: audioSupported() });
      }
      if (phaseRef.current === 'idle' || phaseRef.current === 'hold') startTrial();
    } else if (status === 'paused' && phaseRef.current === 'trial') {
      stopAll();
      const next = redeal(stateRef.current);
      stateRef.current = next;
      setState(next);
      goTo('hold');
    }
  }, [status, log, startTrial, goTo, settings.length, settings.gap, settings.trials]);

  useEffect(() => () => stopAll(), []);

  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const p = phaseRef.current;
      if (p === 'trial') {
        const trial = stateRef.current.trial;
        const ms = audioNowMs() - t0.current;
        const slot = slotAt(trial, ms);
        setCursor(ms >= 0 && ms < TARGET_MS ? 'target' : slot >= 0 ? slot : null);
        if (ms >= trialLengthMs(trial)) {
          const prev = stateRef.current;
          const r = finishTrial(prev, tapsRef.current);
          stateRef.current = r.state;
          setState(r.state);
          setResult(r.result);
          setShown(prev.trial);
          setCursor(null);
          log('trial', { n: r.state.results.length, gapCents: Math.round(r.result.gap * 100), targets: r.result.targets, hits: r.result.hits, misses: r.result.misses, falseTaps: r.result.falseTaps });
          if (r.done) {
            goTo('done');
            const s = summarize(r.state);
            log('finished', { hits: s.hits, targets: s.targets, falseTaps: s.falseTaps, finalGapCents: s.finalGapCents });
            finish({ result: 'won', stats: { hits: s.hits, misses: s.misses, falseTaps: s.falseTaps, hitRate: s.hitRate, bestGapCents: s.bestGapCents || '—', finalGapCents: s.finalGapCents } });
          } else {
            feedbackAt.current = performance.now();
            goTo('feedback');
          }
        }
      } else if (p === 'feedback' && performance.now() - feedbackAt.current >= FEEDBACK_MS) {
        startTrial();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, goTo, log, finish, startTrial]);

  const onTap = useCallback(() => {
    if (status !== 'running' || phaseRef.current !== 'trial') return;
    const trial = stateRef.current.trial;
    const slot = slotAt(trial, audioNowMs() - t0.current);
    if (slot < 0 || tapsRef.current[slot]) return;
    const next = [...tapsRef.current];
    next[slot] = true;
    tapsRef.current = next;
    setTaps(next);
    setFlash({ kind: trial.isTarget[slot] ? 'hit' : 'false', key: performance.now() });
  }, [status]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'j') return;
      e.preventDefault();
      onTap();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onTap]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.results.length + 1, state.settings.trials)}/${state.settings.trials}` },
      { key: 'hits', label: 'Hits', value: `${s.hits}/${s.targets}` },
      { key: 'falseTaps', label: 'False taps', value: s.falseTaps },
      { key: 'gap', label: 'Gap', value: `${s.finalGapCents}¢` },
    ]);
  }, [state, setStats]);

  const onTest = useCallback(() => {
    const a = getAudio();
    if (a) playTone(523.25, a.currentTime + 0.05, 350);
  }, []);

  return (
    <Board
      state={state}
      phase={phase}
      trial={shown ?? state.trial}
      cursor={cursor}
      taps={taps}
      flash={flash}
      result={result ?? (phase === 'done' ? (state.results.at(-1) ?? null) : null)}
      soundOk={audioSupported()}
      onTap={onTap}
      onTest={onTest}
    />
  );
}
