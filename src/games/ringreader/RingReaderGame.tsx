import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { formatDistanceShort } from '../../core/viewing/viewingSetup';
import { useViewingSetup } from '../../core/viewing/useViewingSetup';
import { Board } from './Board';
import { isGameLetter } from './letters';
import { createState, dealTrial, directionsFor, FLASH_MS, MASK_MS, radiusPx, recordAnswer, summarize, type RingState, type Trial, type TrialRecord } from './engine';
import type { RingReaderSettings } from './settings';
import './ringreader.css';

/** fix: eyes on the dot · flash: letters up · mask: covered · ask: marker shown · feedback · hold: paused or not started. */
export type Phase = 'hold' | 'fix' | 'flash' | 'mask' | 'ask' | 'feedback' | 'done';

const FEEDBACK_MS = 900;

export const screenWidth = () => (typeof window === 'undefined' ? 1000 : window.screen?.width || window.innerWidth || 1000);
export const dpr = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);

export function RingReaderGame({ settings, status, log, setStats, finish }: GameProps<RingReaderSettings>) {
  const setup = useViewingSetup();
  const [state, setState] = useState<RingState>(() => createState(settings));
  const [trial, setTrial] = useState<Trial>(() => dealTrial(settings.letters, settings.directions, {}));
  const [phase, setPhase] = useState<Phase>('hold');
  const [last, setLast] = useState<TrialRecord | null>(null);
  const [half, setHalf] = useState(250);
  const r = useRef({ state, trial, phase: 'hold' as Phase, phaseStart: 0, phaseLen: 0, askedAt: 0, half: 250, logged: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const label = useCallback((level: number) => formatDistanceShort(radiusPx(level, r.current.half), setup, screenWidth(), dpr()), [setup]);

  const goTo = useCallback((p: Phase, len = 0) => {
    const cur = r.current;
    cur.phase = p;
    cur.phaseStart = performance.now();
    cur.phaseLen = len;
    setPhase(p);
  }, []);

  const newTrial = useCallback(() => {
    const cur = r.current;
    cur.trial = dealTrial(cur.state.letters, cur.state.mode, cur.state.asked);
    setTrial(cur.trial);
    setLast(null);
    goTo('fix', cur.trial.fixationMs);
  }, [goTo]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running') {
      if (!cur.logged) {
        cur.logged = true;
        log('trials_created', { trials: settings.trials, letters: settings.letters, directions: settings.directions, start: label(cur.state.stair.level), degrees: !!setup });
      }
      if (cur.phase === 'hold') newTrial();
    } else if (status === 'paused' && cur.phase !== 'hold' && cur.phase !== 'done') {
      // A pause during a trial throws it away; it is dealt again on resume.
      goTo('hold');
    }
  }, [status, log, settings.trials, settings.letters, settings.directions, newTrial, goTo, label, setup]);

  // Trial timing, frame by frame.
  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const cur = r.current;
      const t = performance.now() - cur.phaseStart;
      // Switch a little early so the flash is never longer than FLASH_MS on a 60 Hz screen.
      if (cur.phase === 'fix' && t >= cur.phaseLen) goTo('flash', FLASH_MS);
      else if (cur.phase === 'flash' && t >= cur.phaseLen - 8) goTo('mask', MASK_MS);
      else if (cur.phase === 'mask' && t >= cur.phaseLen) {
        goTo('ask');
        cur.askedAt = cur.phaseStart;
      } else if (cur.phase === 'feedback' && t >= cur.phaseLen) newTrial();
      if (cur.phase !== 'done') raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, goTo, newTrial]);

  const onAnswer = useCallback(
    (letter: string) => {
      const cur = r.current;
      if (statusRef.current !== 'running' || cur.phase !== 'ask') return;
      const res = recordAnswer(cur.state, cur.trial, letter, performance.now() - cur.askedAt);
      cur.state = res.state;
      setState(res.state);
      setLast(res.record);
      const rec = res.record;
      log('trial', {
        trial: res.state.records.length,
        ring: label(rec.level),
        direction: rec.direction,
        target: rec.target,
        answer: rec.answer,
        correct: rec.correct,
        rtMs: rec.rtMs,
        next: label(res.state.stair.level),
      });
      if (!res.done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(res.state);
      const reliable = directionsFor(res.state.mode)
        .map((d) => `${d} ${s.reliable[d] == null ? '—' : label(s.reliable[d]!)}`)
        .join(', ');
      log('results', { reliable });
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          wrong: s.wrong,
          accuracy: s.accuracy,
          correctPoints: s.correctPoints,
          widestRing: s.widestLevel >= 0 ? label(s.widestLevel) : '—',
          reliable,
          medianRtMs: s.correct ? s.medianRtMs : '—',
        },
      });
    },
    [finish, goTo, label, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (!isGameLetter(e.key)) return;
      e.preventDefault();
      onAnswer(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.total)}/${state.total}` },
      { key: 'ring', label: 'Ring', value: formatDistanceShort(radiusPx(state.stair.level, half), setup, screenWidth(), dpr()) },
      { key: 'right', label: 'Right', value: state.records.length ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, half, setup, setStats]);

  const onHalf = useCallback((h: number) => {
    r.current.half = h;
    setHalf(h);
  }, []);

  return (
    <Board
      state={state}
      trial={trial}
      phase={phase}
      last={last}
      half={half}
      setup={setup}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={phase === 'done'}
      onHalf={onHalf}
      onAnswer={onAnswer}
    />
  );
}
