import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { BLANK_MS, createGame, currentAdded, isDone, itemName, pick, PICK_LIMIT_MS, redeal, sceneBefore, studyMs, summarize, type RoundRecord, type WhatsNewState } from './engine';
import type { WhatsNewSettings } from './settings';
import './whatsnew.css';

const FEEDBACK_MS = 1200;
const FEEDBACK_MISS_MS = 2000;

export function WhatsNewGame({ settings, status, log, setStats, finish }: GameProps<WhatsNewSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [last, setLast] = useState<RoundRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<WhatsNewState>(state);
  const phaseRef = useRef<Phase>('hold');
  const phaseAt = useRef(0);
  const phaseLen = useRef(0);
  const logged = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseAt.current = performance.now();
    phaseLen.current = length;
    setPhase(p);
  }, []);

  const startRound = useCallback(() => {
    const s = stateRef.current;
    if (!currentAdded(s)) return;
    setLast(null);
    setTimeLeft(1);
    goTo('study', studyMs(s.study, sceneBefore(s).length));
  }, [goTo]);

  // A pause replays the round from the study view, with a different new object (the same one could
  // be found by comparing the replayed study view with the pick view already seen).
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { start: settings.start, study: settings.study, rounds: settings.rounds });
      }
      if (phaseRef.current === 'hold') startRound();
    } else if (status === 'paused' && ['study', 'blank', 'pick'].includes(phaseRef.current)) {
      const next = redeal(stateRef.current);
      stateRef.current = next;
      setState(next);
      goTo('hold');
    }
  }, [status, log, settings.start, settings.study, settings.rounds, startRound, goTo]);

  const afterPick = useCallback(
    (r: { state: WhatsNewState; record: RoundRecord }) => {
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      const rec = r.record;
      log('pick', { n: r.state.records.length, size: rec.size, added: itemName(rec.added), correct: rec.correct, timedOut: rec.given == null, rtMs: rec.rtMs, points: rec.points });
      if (isDone(r.state)) {
        goTo('done');
        const s = summarize(r.state);
        log('finished', { correct: s.correct, rounds: s.rounds, bestSize: s.bestSize });
        finish({ result: 'won', stats: { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, accuracy: s.accuracy, points: s.points, bestSize: s.bestSize, medianRtMs: s.correct ? s.medianRtMs : '—' } });
        return;
      }
      goTo('feedback', rec.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS);
    },
    [finish, goTo, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const p = phaseRef.current;
      const elapsed = performance.now() - phaseAt.current;
      if (p === 'study' && elapsed >= phaseLen.current) goTo('blank', BLANK_MS);
      else if (p === 'blank' && elapsed >= phaseLen.current) goTo('pick', PICK_LIMIT_MS);
      else if (p === 'pick') {
        setTimeLeft(Math.max(0, 1 - elapsed / PICK_LIMIT_MS));
        if (elapsed >= PICK_LIMIT_MS) afterPick(pick(stateRef.current, null, PICK_LIMIT_MS)!);
      } else if (p === 'feedback' && elapsed >= phaseLen.current) startRound();
    };
    const id = window.setInterval(tick, 20);
    return () => window.clearInterval(id);
  }, [status, goTo, afterPick, startRound]);

  const onPick = useCallback(
    (slot: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'pick') return;
      const r = pick(stateRef.current, slot, performance.now() - phaseAt.current);
      if (r) afterPick(r);
    },
    [afterPick],
  );

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(s.rounds + 1, state.added.length)}/${state.added.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'points', label: 'Points', value: s.points },
    ]);
  }, [state, setStats]);

  return <Board state={state} phase={phase} started={status !== 'idle'} won={status === 'finished'} timeLeft={timeLeft} last={last} onPick={onPick} />;
}
