import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { createGame, currentRound, isOver, passageById, passageTokens, summarize, tap, timeout, type RoundResult, type TextHunterState } from './engine';
import type { TextHunterSettings } from './settings';
import './texthunter.css';

/** How long the answer stays marked before the next target. */
const RESULT_MS = 1400;

export function TextHunterGame({ settings, status, log, setStats, finish }: GameProps<TextHunterSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('brief');
  const [elapsed, setElapsed] = useState(0);
  const [last, setLast] = useState<RoundResult | null>(null);
  /** Bumped on each wrong tap so the word shakes again. */
  const [miss, setMiss] = useState<{ i: number; key: number } | null>(null);
  const stateRef = useRef<TextHunterState>(state);
  const phaseRef = useRef<Phase>('brief');
  const phaseStart = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const limitMs = settings.timeLimitSec * 1000;

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseStart.current = now();
      setPhase(p);
    },
    [now],
  );

  useEffect(() => {
    const s = summarize(state.results);
    setStats([
      // While an answer is shown, its round is the one on screen.
      { key: 'round', label: 'Round', value: `${Math.min(state.results.length + (phase === 'result' ? 0 : 1), state.rounds.length)}/${state.rounds.length}` },
      { key: 'finds', label: 'Found', value: s.finds },
      { key: 'wrong', label: 'Wrong taps', value: s.wrongTaps + state.wrong.length },
    ]);
  }, [state, phase, setStats]);

  const go = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'brief') return;
    const r = currentRound(stateRef.current);
    if (!r) return;
    const p = passageById(r.passageId);
    log('round_started', {
      n: stateRef.current.results.length + 1,
      of: stateRef.current.rounds.length,
      passage: p?.title,
      kind: r.kind,
      prompt: r.prompt,
      words: r.words,
      parMs: r.parMs,
    });
    setElapsed(0);
    setMiss(null);
    goTo('hunt');
  }, [goTo, log]);

  const endRound = useCallback(
    (next: TextHunterState, result: RoundResult) => {
      stateRef.current = next;
      setState(next);
      setLast(result);
      goTo('result');
    },
    [goTo],
  );

  const onTap = useCallback(
    (i: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'hunt') return;
      const prev = stateRef.current;
      const r = currentRound(prev);
      if (!r) return;
      const ms = now() - phaseStart.current;
      const res = tap(prev, i, ms);
      if (res.hit === undefined) return;
      const word = passageTokens(passageById(r.passageId)!)[i]?.text;
      if (res.hit && res.result) {
        log('found', { n: prev.results.length + 1, word, ms: res.result.ms, parMs: r.parMs, bonus: res.result.bonus, wrongTaps: res.result.wrongTaps });
        endRound(res.state, res.result);
      } else {
        log('wrong_tap', { n: prev.results.length + 1, word, ms: Math.round(ms) });
        stateRef.current = res.state;
        setState(res.state);
        setMiss((m) => ({ i, key: (m?.key ?? 0) + 1 }));
      }
    },
    [endRound, log, now],
  );

  const finishGame = useCallback(() => {
    const s = summarize(stateRef.current.results);
    goTo('done');
    log('game_over', { finds: s.finds, rounds: s.rounds, bonus: s.bonus, wrongTaps: s.wrongTaps });
    finish({
      result: 'won',
      stats: { finds: s.finds, rounds: s.rounds, bonus: s.bonus, wrongTaps: s.wrongTaps, underPar: s.underPar, medianMs: s.finds ? s.medianMs : '—' },
    });
  }, [finish, goTo, log]);

  // Round clock: elapsed time, the time limit and the pause after each answer.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    let shown = -1;
    const loop = () => {
      const p = phaseRef.current;
      const t = now() - phaseStart.current;
      if (p === 'hunt') {
        const tenth = Math.floor(t / 100);
        if (tenth !== shown) {
          shown = tenth;
          setElapsed(t);
        }
        if (limitMs && t >= limitMs) {
          const r = currentRound(stateRef.current);
          const res = timeout(stateRef.current, t);
          if (res.result && r) {
            log('timeout', { n: stateRef.current.results.length + 1, answer: r.answer, wrongTaps: res.result.wrongTaps });
            endRound(res.state, res.result);
          }
        }
      } else if (p === 'result' && t >= RESULT_MS) {
        if (isOver(stateRef.current)) finishGame();
        else {
          setLast(null);
          goTo('brief');
        }
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, limitMs, log, endRound, finishGame, goTo]);

  // Enter / Space show the page.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea, .th-board button')) return;
      if ((e.key === 'Enter' || e.key === ' ') && phaseRef.current === 'brief') {
        e.preventDefault();
        go();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, go]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={won ? 'done' : phase}
      elapsed={elapsed}
      limitMs={limitMs}
      last={last}
      miss={miss}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={won}
      onGo={go}
      onTap={onTap}
    />
  );
}
