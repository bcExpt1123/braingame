import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { formatDistanceShort } from '../../core/viewing/viewingSetup';
import { useViewingSetup } from '../../core/viewing/useViewingSetup';
import { FLASH_MS, MASK_MS } from '../ringreader/engine';
import { isGameLetter } from '../ringreader/letters';
import { dpr, screenWidth } from '../ringreader/RingReaderGame';
import { Board } from './Board';
import { createState, currentSide, dealTrial, recordAnswer, spacingLabel, summarize, type TightState, type Trial, type TrialRecord } from './engine';
import type { TightLettersSettings } from './settings';
import './tightletters.css';

/** fix: eyes on the dot · flash · mask · ask · feedback · hold: paused or not started (a pause deals the trial again). */
export type Phase = 'hold' | 'fix' | 'flash' | 'mask' | 'ask' | 'feedback' | 'done';

const FEEDBACK_MS = 900;

export function TightLettersGame({ settings, status, log, setStats, finish }: GameProps<TightLettersSettings>) {
  const setup = useViewingSetup();
  const [state, setState] = useState<TightState>(() => createState(settings));
  const [trial, setTrial] = useState<Trial>(() => dealTrial(currentSide(state) ?? 'right'));
  const [phase, setPhase] = useState<Phase>('hold');
  const [last, setLast] = useState<TrialRecord | null>(null);
  const [half, setHalf] = useState(300);
  const r = useRef({ state, trial, phase: 'hold' as Phase, phaseStart: 0, phaseLen: 0, askedAt: 0, half: 300, logged: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const distanceText = useCallback((h: number) => formatDistanceShort(settings.distance * h, setup, screenWidth(), dpr()), [settings.distance, setup]);

  const goTo = useCallback((p: Phase, len = 0) => {
    const cur = r.current;
    cur.phase = p;
    cur.phaseStart = performance.now();
    cur.phaseLen = len;
    setPhase(p);
  }, []);

  const newTrial = useCallback(() => {
    const cur = r.current;
    const side = currentSide(cur.state);
    if (!side) return;
    cur.trial = dealTrial(side);
    setTrial(cur.trial);
    setLast(null);
    goTo('fix', cur.trial.fixationMs);
  }, [goTo]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running') {
      if (!cur.logged) {
        cur.logged = true;
        log('trials_created', { trials: settings.trials, side: settings.side, distance: distanceText(cur.half), start: spacingLabel(settings.startSpacing) });
      }
      if (cur.phase === 'hold') newTrial();
    } else if (status === 'paused' && cur.phase !== 'hold' && cur.phase !== 'done') {
      goTo('hold');
    }
  }, [status, log, settings.trials, settings.side, settings.startSpacing, newTrial, goTo, distanceText]);

  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const cur = r.current;
      const t = performance.now() - cur.phaseStart;
      if (cur.phase === 'fix' && t >= cur.phaseLen) goTo('flash', FLASH_MS);
      // Switch a little early so the flash is never longer than FLASH_MS on a 60 Hz screen.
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
        side: rec.side,
        spacing: spacingLabel(rec.level),
        letters: cur.trial.letters.join(''),
        answer: rec.answer,
        correct: rec.correct,
        flanker: rec.flanker,
        rtMs: rec.rtMs,
        next: spacingLabel(res.state.stairs[rec.side].level),
      });
      if (!res.done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(res.state);
      const sides = settings.side === 'both' ? (['left', 'right'] as const) : [settings.side];
      const tightest = sides.map((sd) => `${sd} ${s.tightest[sd] == null ? '—' : spacingLabel(s.tightest[sd]!)}`).join(', ');
      log('results', { tightest, flankerErrors: s.flankerErrors });
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          wrong: s.wrong,
          flankerErrors: s.flankerErrors,
          accuracy: s.accuracy,
          correctPoints: s.correctPoints,
          tightest,
          medianRtMs: s.correct ? s.medianRtMs : '—',
        },
      });
    },
    [finish, goTo, log, settings.side],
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
    const both = settings.side === 'both';
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.sides.length)}/${state.sides.length}` },
      ...(both || settings.side === 'left' ? [{ key: 'left', label: both ? 'Left' : 'Spacing', value: spacingLabel(state.stairs.left.level) }] : []),
      ...(both || settings.side === 'right' ? [{ key: 'right', label: both ? 'Right' : 'Spacing', value: spacingLabel(state.stairs.right.level) }] : []),
      { key: 'acc', label: 'Correct', value: state.records.length ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, settings.side, setStats]);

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
      distance={settings.distance}
      sideMode={settings.side}
      distanceText={distanceText(half)}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={phase === 'done'}
      onHalf={onHalf}
      onAnswer={onAnswer}
    />
  );
}
