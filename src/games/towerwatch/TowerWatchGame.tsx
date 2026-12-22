import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { createGame, currentTower, isDone, redeal, studyMs, summarize, tap, timeout, windowName, type RoundRecord, type TowerWatchState } from './engine';
import type { TowerWatchSettings } from './settings';
import './towerwatch.css';

const FEEDBACK_MS = 1300;
const FEEDBACK_MISS_MS = 2000;

export function TowerWatchGame({ settings, status, log, setStats, finish }: GameProps<TowerWatchSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [last, setLast] = useState<RoundRecord | null>(null);
  const [miss, setMiss] = useState<{ index: number; key: number } | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<TowerWatchState>(state);
  const phaseRef = useRef<Phase>('hold');
  const lastRef = useRef<RoundRecord | null>(null);
  const phaseAt = useRef(0);
  const phaseLen = useRef(0);
  const logged = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;

  const commit = (next: TowerWatchState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseAt.current = performance.now();
    phaseLen.current = length;
    setPhase(p);
  }, []);

  const startRound = useCallback(() => {
    if (!currentTower(stateRef.current)) return;
    setLast(null);
    setMiss(null);
    setTimeLeft(1);
    goTo('study', studyMs(settings.windows));
  }, [goTo, settings.windows]);

  // Start, and pause: a pause replays the round from the first view with a new tower, since the
  // tower has to be seen again (the same one would give a second look).
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { windows: settings.windows, blankMs: settings.blankMs, rounds: settings.rounds, limitSec: settings.limitSec });
      }
      if (phaseRef.current === 'hold') startRound();
    } else if (status === 'paused' && ['study', 'blank', 'search'].includes(phaseRef.current)) {
      commit(redeal(stateRef.current));
      goTo('hold');
    }
  }, [status, log, settings.windows, settings.blankMs, settings.rounds, settings.limitSec, startRound, goTo]);

  const afterRound = useCallback(
    (r: { state: TowerWatchState; record: RoundRecord }) => {
      commit(r.state);
      lastRef.current = r.record;
      setLast(r.record);
      const t = r.state.towers[r.state.records.length - 1];
      const rec = r.record;
      log('round', { n: r.state.records.length, found: rec.found, window: windowName(t, rec.changed), from: rec.from, to: rec.to, wrongTaps: rec.wrongTaps, rtMs: rec.rtMs, speedBonus: rec.speedBonus });
      if (isDone(r.state)) {
        goTo('done');
        const s = summarize(r.state);
        log('finished', { found: s.found, rounds: s.rounds, wrongTaps: s.wrongTaps });
        finish({ result: 'won', stats: { found: s.found, missed: s.missed, wrongTaps: s.wrongTaps, accuracy: s.accuracy, speedBonus: s.speedBonus, medianRtMs: s.found ? s.medianRtMs : '—' } });
        return;
      }
      goTo('feedback', rec.found ? FEEDBACK_MS : FEEDBACK_MISS_MS);
    },
    [finish, goTo, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const p = phaseRef.current;
      const elapsed = performance.now() - phaseAt.current;
      if (p === 'study' && elapsed >= phaseLen.current) goTo('blank', settings.blankMs);
      else if (p === 'blank' && elapsed >= phaseLen.current) goTo('search', stateRef.current.limitMs);
      else if (p === 'search') {
        setTimeLeft(Math.max(0, 1 - elapsed / stateRef.current.limitMs));
        if (elapsed >= stateRef.current.limitMs) afterRound(timeout(stateRef.current)!);
      } else if (p === 'feedback' && elapsed >= phaseLen.current) startRound();
    };
    const id = window.setInterval(tick, 20);
    return () => window.clearInterval(id);
  }, [status, settings.blankMs, goTo, afterRound, startRound]);

  const onTap = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'search') return;
      const prev = stateRef.current;
      const r = tap(prev, index, performance.now() - phaseAt.current);
      if (r.outcome === 'found') return afterRound(r);
      if (r.outcome === 'ignored') return;
      commit(r.state);
      setMiss({ index, key: performance.now() });
      log('wrong_tap', { n: prev.records.length + 1, window: windowName(currentTower(prev)!, index) });
    },
    [afterRound, log],
  );

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(s.rounds + 1, state.towers.length)}/${state.towers.length}` },
      { key: 'found', label: 'Found', value: s.found },
      { key: 'wrongTaps', label: 'Wrong taps', value: s.wrongTaps },
    ]);
  }, [state, setStats]);

  return <Board state={state} phase={phase} started={status !== 'idle'} won={status === 'finished'} timeLeft={timeLeft} last={last} miss={miss} onTap={onTap} />;
}
