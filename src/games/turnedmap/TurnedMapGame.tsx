import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board } from './Board';
import { createGame, currentRound, nextRound, place, rerollRound, studyMs, summarize, type Cell, type PlaceResult, type TurnedMapState } from './engine';
import type { TurnedMapSettings } from './settings';
import './turnedmap.css';

/** How long the map takes to turn (the CSS transition is a little shorter). */
export const TURN_MS = 1100;
/** How long the answers stay up before the next round. */
const FEEDBACK_MS = 2200;

/**
 * hold: not started or paused (a pause while studying or turning replays the round with a new layout) ·
 * study: the upright map with its items · turn: items hidden, the map turns · place: put the items back ·
 * feedback: right and wrong shown on the turned map · done: all rounds played.
 */
export type Phase = 'hold' | 'study' | 'turn' | 'place' | 'feedback' | 'done';

export function TurnedMapGame({ settings, status, log, setStats, finish }: GameProps<TurnedMapSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [studyLeftMs, setStudyLeftMs] = useState(0);
  const stateRef = useRef<TurnedMapState>(state);
  const phaseRef = useRef<Phase>('hold');
  /** The phase to go back to on resume. */
  const resumeTo = useRef<Phase>('study');
  const logged = useRef(false);
  const items = state.rounds[0]?.items.length ?? settings.items;

  const commit = (next: TurnedMapState) => {
    stateRef.current = next;
    setState(next);
  };
  const goTo = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('game_created', { rounds: settings.rounds, items, grid: settings.grid, rotation: settings.rotation });
      }
      if (phaseRef.current === 'hold') goTo(resumeTo.current);
    } else if (status === 'paused') {
      const p = phaseRef.current;
      if (p === 'hold' || p === 'done') return;
      if (p === 'study' || p === 'turn') {
        // The layout was on screen (or just hidden): replay the round with a new one.
        commit(rerollRound(stateRef.current));
        log('round_replayed', { round: stateRef.current.index + 1 });
        resumeTo.current = 'study';
      } else {
        resumeTo.current = p;
      }
      goTo('hold');
    }
  }, [status, log, settings.rounds, settings.grid, settings.rotation, items, goTo]);

  // Timed phases. Each restarts in full after a pause.
  useEffect(() => {
    if (status !== 'running') return;
    if (phase === 'study') {
      const total = studyMs(items);
      const start = performance.now();
      setStudyLeftMs(total);
      const tick = window.setInterval(() => setStudyLeftMs(Math.max(0, total - (performance.now() - start))), 100);
      const end = window.setTimeout(() => goTo('turn'), total);
      return () => {
        window.clearInterval(tick);
        window.clearTimeout(end);
      };
    }
    if (phase === 'turn') {
      const t = window.setTimeout(() => goTo('place'), TURN_MS);
      return () => window.clearTimeout(t);
    }
    if (phase === 'feedback') {
      const t = window.setTimeout(() => {
        commit(nextRound(stateRef.current));
        goTo('study');
      }, FEEDBACK_MS);
      return () => window.clearTimeout(t);
    }
  }, [status, phase, items, goTo, state.index]);

  const afterPlace = useCallback(
    (r: PlaceResult) => {
      commit(r.state);
      if (!r.record) return;
      const rec = r.record;
      const misses = rec.placements.filter((p) => !p.correct);
      log('round', {
        round: r.state.records.length,
        angle: rec.angle,
        items: rec.placements.length,
        correct: rec.correct,
        avgMissCells: misses.length ? Math.round((misses.reduce((s, p) => s + p.missCells, 0) / misses.length) * 10) / 10 : 0,
        placements: rec.placements.map((p) => ({ kind: p.kind, cell: [p.cell.row, p.cell.col], answer: [p.answer.row, p.answer.col] })),
      });
      if (!r.done) {
        goTo('feedback');
        return;
      }
      goTo('done');
      const s = summarize(r.state);
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          items: s.items,
          accuracy: s.accuracy,
          perfectRounds: s.perfectRounds,
          rounds: s.rounds,
          avgMissCells: s.avgMissCells,
        },
      });
    },
    [finish, goTo, log],
  );

  const onCell = useCallback(
    (cell: Cell) => {
      if (status !== 'running' || phaseRef.current !== 'place') return;
      afterPlace(place(stateRef.current, cell));
    },
    [status, afterPlace],
  );

  const turnNow = useCallback(() => {
    if (status === 'running' && phaseRef.current === 'study') goTo('turn');
  }, [status, goTo]);

  // Enter or Space ends the study time early.
  useEffect(() => {
    if (status !== 'running' || phase !== 'study') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea, button')) return;
      e.preventDefault();
      turnNow();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, phase, turnNow]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(state.index + 1, state.rounds.length)}/${state.rounds.length}` },
      { key: 'right', label: 'Right', value: s.items ? `${s.correct}/${s.items}` : '—' },
      { key: 'perfect', label: 'Perfect', value: s.perfectRounds },
    ]);
  }, [state, setStats]);

  return (
    <Board
      state={state}
      round={currentRound(state)}
      phase={phase}
      studyLeftMs={studyLeftMs}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      onCell={onCell}
      onReady={turnNow}
    />
  );
}
